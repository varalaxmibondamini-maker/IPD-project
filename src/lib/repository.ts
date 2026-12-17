import {
  arrayUnion,
  writeBatch,
  collection,
  deleteDoc,
  doc,
  getDoc,
  getDocs,
  increment,
  limit,
  orderBy,
  query,
  runTransaction,
  serverTimestamp,
  setDoc,
  updateDoc,
  where,
  type Firestore,
} from 'firebase/firestore';
import { constants } from '../config/constants';
import { calcPoints, clampCo2, isValidAmount } from './logic';
import type { ActionDoc, ActionType, RedemptionDoc, RideDoc, UserDoc } from '../types';

export type Repo = { db: Firestore };

const USER = (db: Firestore, uid: string) => doc(db, 'users', uid);
const STATS = (db: Firestore) => doc(db, 'campusStats', 'global');

/** Ensure stats exist, using low-cost get once; called only at app start. */
export async function ensureStats(db: Firestore) {
  const ref = STATS(db);
  const snap = await getDoc(ref);
  if (!snap.exists()) {
    await setDoc(ref, { totalCO2: 0, totalActions: 0, carpoolCO2: 0, wetWastePotentialCO2: 0, updatedAt: serverTimestamp() });
  }
}

export async function ensureUserProfile(db: Firestore, user: { uid: string; displayName: string | null; email: string | null; photoURL: string | null }) {
  const ref = USER(db, user.uid);
  const snap = await getDoc(ref);
  if (!snap.exists()) {
    await setDoc(ref, {
      name: user.displayName || (user.email || '').split('@')[0] || 'Student',
      email: (user.email || '').toLowerCase(),
      photoURL: user.photoURL || '',
      department: '',
      year: '',
      lifetimePoints: 0,
      lifetimeCO2: 0,
      pointsSpent: 0,
      createdAt: serverTimestamp(),
      onboarded: false,
    } as unknown as Partial<UserDoc>);
  }
}

export async function completeOnboarding(db: Firestore, uid: string, department: string, year: string) {
  await updateDoc(USER(db, uid), { department, year, onboarded: true });
}

export async function updateProfile(db: Firestore, uid: string, data: { name?: string; department?: string; year?: string }) {
  await updateDoc(USER(db, uid), data);
}

/**
 * SINGLE write path for earning points. Atomic batch:
 * action + user totals + campus stats + photo claim (fails if hash already claimed).
 */
export type ActionInput = {
  userId: string;
  userName: string;
  actionType: ActionType;
  co2Saved: number;
  points?: number;
  proofPhotoUrl?: string;
  photoHash?: string;
  bin?: string;
  detail?: string;
};

// Structural interface shared by WriteBatch and Transaction (their overloaded
// methods are incompatible as a TS union, so we describe just what we call).
interface ActionWriter {
  set(ref: ReturnType<typeof doc>, data: unknown): unknown;
  update(ref: ReturnType<typeof doc>, data: Record<string, unknown>): unknown;
}
type Writer = ActionWriter;

/**
 * Stage the action write (action + user totals + campus stats + optional photo claim)
 * onto a batch or transaction. This is the ONE place that writes an earning action;
 * both addAction() and confirmTrip() delegate here.
 */
function stageAction(writer: Writer, db: Firestore, input: ActionInput): { id: string; points: number; co2Saved: number } {
  const co2Saved = clampCo2(input.co2Saved);
  const points = input.points ?? calcPoints(input.actionType, co2Saved);
  if (!isValidAmount(points, co2Saved)) throw new Error('Invalid amount');
  const actionRef = doc(collection(db, 'actions'));
  writer.set(actionRef, {
    userId: input.userId,
    userName: input.userName,
    actionType: input.actionType,
    co2Saved,
    points,
    proofPhotoUrl: input.proofPhotoUrl || '',
    status: 'ok',
    createdAt: serverTimestamp(),
    bin: input.bin || null,
    detail: input.detail || null,
  } as unknown as Partial<ActionDoc>);

  writer.update(USER(db, input.userId), { lifetimePoints: increment(points), lifetimeCO2: increment(co2Saved) });

  const statsRef = STATS(db);
  if (input.actionType === 'carpool') {
    writer.update(statsRef, { totalCO2: increment(co2Saved), totalActions: increment(1), carpoolCO2: increment(co2Saved), updatedAt: serverTimestamp() });
  } else if (input.bin === 'wet') {
    writer.update(statsRef, { totalCO2: increment(co2Saved), totalActions: increment(1), wetWastePotentialCO2: increment(co2Saved), updatedAt: serverTimestamp() });
  } else {
    writer.update(statsRef, { totalActions: increment(1), updatedAt: serverTimestamp() });
  }

  if (input.photoHash) {
    // Doc ID is the hash, so a second claim fails the whole batch.
    writer.set(doc(db, 'photoClaims', input.photoHash), { userId: input.userId, createdAt: serverTimestamp() });
  }
  return { id: actionRef.id, points, co2Saved };
}

export async function addAction(db: Firestore, input: ActionInput): Promise<{ id: string; points: number; co2Saved: number }> {
  const b = writeBatch(db);
  const result = stageAction(b, db, input);
  await b.commit();
  return result;
}

/** Reverses an action exactly once, atomically. */
export async function flagAction(db: Firestore, actionId: string, adminUid: string) {
  // Admin verification is also enforced by Firestore rules.
  const ref = doc(db, 'actions', actionId);
  await runTransaction(db, async (tx) => {
    const snap = await tx.get(ref);
    if (!snap.exists()) throw new Error('Action not found');
    const a = snap.data() as ActionDoc;
    if (a.status === 'flagged') return;
    const userRef = USER(db, a.userId);
    const statsRef = STATS(db);
    tx.update(ref, { status: 'flagged', flaggedAt: serverTimestamp(), flaggedBy: adminUid });
    tx.update(userRef, { lifetimePoints: increment(-a.points), lifetimeCO2: increment(-a.co2Saved) });
    if (a.actionType === 'carpool') {
      tx.update(statsRef, { totalCO2: increment(-a.co2Saved), carpoolCO2: increment(-a.co2Saved), updatedAt: serverTimestamp() });
    } else if (a.bin === 'wet') {
      tx.update(statsRef, { totalCO2: increment(-a.co2Saved), wetWastePotentialCO2: increment(-a.co2Saved), updatedAt: serverTimestamp() });
    }
  });
}

/** Create a redemption atomically: check balance, write code, increment spent. */
export async function redeemReward(db: Firestore, input: { userId: string; userName: string; perkId: string; perkName: string; cost: number; code: string }) {
  await runTransaction(db, async (tx) => {
    const userRef = USER(db, input.userId);
    const snap = await tx.get(userRef);
    if (!snap.exists()) throw new Error('Profile not found');
    const u = snap.data() as UserDoc;
    const balance = (u.lifetimePoints || 0) - (u.pointsSpent || 0);
    if (!(input.cost > 0) || balance < input.cost) throw new Error('Not enough points');
    const ref = doc(collection(db, 'redemptions'));
    tx.set(ref, {
      userId: input.userId,
      userName: input.userName,
      perkId: input.perkId,
      perkName: input.perkName,
      pointsCost: input.cost,
      code: input.code,
      status: 'new',
      hidden: false,
      createdAt: serverTimestamp(),
    } as unknown as Partial<RedemptionDoc>);
    tx.update(userRef, { pointsSpent: increment(input.cost) });
  });
}

export async function markUsed(db: Firestore, redemptionId: string) {
  await updateDoc(doc(db, 'redemptions', redemptionId), { status: 'used' });
}

export async function hideCode(db: Firestore, redemptionId: string) {
  await updateDoc(doc(db, 'redemptions', redemptionId), { hidden: true });
}

/** Carpool: join only if not own, not duplicate, not full. */
export async function joinRide(db: Firestore, rideId: string, uid: string, name: string) {
  await runTransaction(db, async (tx) => {
    const ref = doc(db, 'rides', rideId);
    const snap = await tx.get(ref);
    if (!snap.exists()) throw new Error('Ride not found');
    const r = snap.data() as RideDoc;
    if (r.driverId === uid) throw new Error('You cannot join your own ride');
    if (r.riders.some((x) => x.uid === uid)) throw new Error('You already joined this ride');
    if (r.seatsLeft <= 0) throw new Error('This ride is full');
    tx.update(ref, { riders: arrayUnion({ uid, name }), seatsLeft: increment(-1) });
  });
}

/**
 * Confirm trip. Once BOTH driver and a rider confirm, award that rider once.
 * The awarded[uid] flag inside the same transaction makes double-concurrent confirms safe.
 */
export async function confirmTrip(db: Firestore, rideId: string, uid: string) {
  const rideRef = doc(db, 'rides', rideId);
  await runTransaction(db, async (tx) => {
    const snap = await tx.get(rideRef);
    if (!snap.exists()) throw new Error('Ride not found');
    const r = snap.data() as RideDoc;
    const isDriver = r.driverId === uid;
    const isRider = r.riders.some((x) => x.uid === uid);
    if (!isDriver && !isRider) throw new Error('Not part of this ride');
    const confirmations = { ...(r.confirmations || {}), [uid]: true };
    const awarded = { ...(r.awarded || {}) };

    const riders = isDriver ? r.riders : [{ uid, name: r.riders.find((x) => x.uid === uid)?.name || 'Rider' }];
    let newlyAwarded = 0;
    for (const rider of riders) {
      if (awarded[rider.uid] || !confirmations[rider.uid] || !confirmations[r.driverId]) continue;
      awarded[rider.uid] = true;
      newlyAwarded++;
      const riderCo2 = r.co2PerRider * constants.carpool.riderShare;
      const driverCo2 = r.co2PerRider * constants.carpool.driverShare;
      stageAction(tx, db, {
        userId: rider.uid, userName: rider.name, actionType: 'carpool', co2Saved: riderCo2,
        detail: `Carpool ride ${rideId}`,
      });
      stageAction(tx, db, {
        userId: r.driverId, userName: r.driverName, actionType: 'carpool', co2Saved: driverCo2,
        detail: `Carpool ride ${rideId}`,
      });
    }
    const allConfirmed = Object.keys(confirmations).length >= r.riders.length + 1;
    tx.update(rideRef, {
      confirmations,
      awarded,
      status: r.status === 'completed' || allConfirmed ? 'completed' : r.status,
      ...(newlyAwarded > 0 ? { awardedAt: serverTimestamp() } : {}),
    });
  });
}

export async function createRide(db: Firestore, data: Omit<RideDoc, 'id' | 'riders' | 'status' | 'confirmations' | 'awarded' | 'createdAt' | 'meetingPlace' | 'vehicleNumber'> & { meetingPlace: string; vehicleNumber: string }) {
  const ref = doc(collection(db, 'rides'));
  await setDoc(ref, { ...data, riders: [], status: 'open', confirmations: {}, awarded: {}, createdAt: serverTimestamp() });
  return ref.id;
}

export async function getRecentActions(db: Firestore, count = 30) {
  const q = query(collection(db, 'actions'), orderBy('createdAt', 'desc'), limit(count));
  const snap = await getDocs(q);
  return snap.docs.map((d) => ({ id: d.id, ...d.data() } as ActionDoc));
}

export async function getRedemptions(db: Firestore, search = '') {
  const q = query(collection(db, 'redemptions'), orderBy('createdAt', 'desc'), limit(500));
  const snap = await getDocs(q);
  let rows = snap.docs.map((d) => ({ id: d.id, ...d.data() } as RedemptionDoc));
  if (search) {
    const s = search.toLowerCase();
    rows = rows.filter((r) => r.code.toLowerCase().includes(s) || r.userName.toLowerCase().includes(s));
  }
  return rows;
}

export async function getLeaderboard(db: Firestore) {
  const q = query(collection(db, 'users'), orderBy('lifetimePoints', 'desc'), limit(100));
  const snap = await getDocs(q);
  return snap.docs.map((d) => ({ id: d.id, ...d.data() } as UserDoc));
}

export async function getAllUsers(db: Firestore) {
  const q = query(collection(db, 'users'), where('onboarded', '==', true), limit(500));
  const snap = await getDocs(q);
  return snap.docs.map((d) => ({ id: d.id, ...d.data() } as UserDoc));
}

export async function getUserActions(db: Firestore, uid: string) {
  const q = query(collection(db, 'actions'), where('userId', '==', uid), orderBy('createdAt', 'desc'), limit(100));
  const snap = await getDocs(q);
  return snap.docs.map((d) => ({ id: d.id, ...d.data() } as ActionDoc));
}

export async function getUserRedemptions(db: Firestore, uid: string) {
  const q = query(collection(db, 'redemptions'), where('userId', '==', uid), orderBy('createdAt', 'desc'), limit(200));
  const snap = await getDocs(q);
  return snap.docs.map((d) => ({ id: d.id, ...d.data() } as RedemptionDoc));
}

export async function getAllRides(db: Firestore) {
  const q = query(collection(db, 'rides'), orderBy('createdAt', 'desc'), limit(200));
  const snap = await getDocs(q);
  return snap.docs.map((d) => ({ id: d.id, ...d.data() } as RideDoc));
}

export async function deleteTestDoc(db: Firestore, path: string) {
  await deleteDoc(doc(db, path));
}
