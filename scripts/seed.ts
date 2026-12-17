/**
 * Loads DEMO data for demonstrations. Never run in a real pilot.
 * Usage: ADMIN_SERVICE_ACCOUNT_JSON='{...}' npm run seed
 * It only ADDS demo rows; it does not clear existing data.
 */
import { connect } from './firebaseAdmin';
import { departments, years } from '../src/config/app';
import { constants } from '../src/config/constants';
import { carpoolSplit, haversineKm } from '../src/lib/logic';

const uid = (n: number) => `demo-student-${n}`;
const now = Date.now();
const day = 86_400_000;

async function main() {
  const { db } = connect();
  console.log('Seeding demo data (this is NOT for a real pilot)...');

  const demoUsers = Array.from({ length: 6 }, (_, i) => ({
    id: uid(i + 1),
    name: ['Aarav Demo', 'Diya Demo', 'Rohan Demo', 'Meera Demo', 'Kabir Demo', 'Isha Demo'][i],
    email: `demo${i + 1}@example.invalid`,
    photoURL: '',
    department: departments[i % 4].name,
    year: years[i % 5],
    lifetimePoints: 0,
    lifetimeCO2: 0,
    pointsSpent: 0,
    createdAt: now - (6 - i) * day,
    onboarded: true,
  }));

  let batch = db.batch();
  for (const u of demoUsers) {
    const { id, ...fields } = u;
    batch.set(db.collection('users').doc(id), fields);
  }
  await batch.commit();

  // Scans: a few wet/dry/recyclable/e-waste with distinct fake hashes.
  const scans = [
    { u: 0, co2: constants.wetWaste.kgPerScan, bin: 'wet', hash: 'demo-hash-wet-1', item: 'Banana peel' },
    { u: 1, co2: constants.wetWaste.kgPerScan, bin: 'wet', hash: 'demo-hash-wet-2', item: 'Leftover rice' },
    { u: 2, co2: 0, bin: 'dry', hash: 'demo-hash-dry-1', item: 'Chips wrapper' },
    { u: 3, co2: 0, bin: 'recyclable', hash: 'demo-hash-rec-1', item: 'Plastic bottle' },
    { u: 4, co2: 0, bin: 'e-waste', hash: 'demo-hash-ew-1', item: 'Old charger' },
    { u: 5, co2: constants.wetWaste.kgPerScan, bin: 'wet', hash: 'demo-hash-wet-3', item: 'Fruit peel' },
  ];
  batch = db.batch();
  for (const [i, s] of scans.entries()) {
    const points = constants.points.wasteScan;
    batch.set(db.collection('actions').doc(`demo-scan-${i}`), {
      userId: uid(s.u + 1), userName: demoUsers[s.u].name, actionType: 'waste_scan',
      co2Saved: s.co2, points, proofPhotoUrl: '', status: 'ok',
      createdAt: now - (6 - i) * 3600_000, bin: s.bin, detail: s.item,
    });
    batch.set(db.collection('photoClaims').doc(s.hash), { userId: uid(s.u + 1), createdAt: now });
    batch.update(db.collection('users').doc(uid(s.u + 1)), { lifetimePoints: points, lifetimeCO2: s.co2 });
  }
  await batch.commit();

  // One carpool ride with two riders, confirmed and awarded.
  const from = { lat: 17.3919, lng: 78.5585 }, to = { lat: 17.4512, lng: 78.4036 };
  const km = haversineKm(from.lat, from.lng, to.lat, to.lng);
  const split = carpoolSplit(km, 2);
  const rideId = 'demo-ride-1';
  await db.collection('rides').doc(rideId).set({
    driverId: uid(1), driverName: demoUsers[0].name, fromId: 'uppal', toId: 'kukatpally',
    departAt: now - 2 * day, seatsTotal: 3, seatsLeft: 1,
    riders: [{ uid: uid(2), name: demoUsers[1].name }, { uid: uid(3), name: demoUsers[2].name }],
    status: 'completed',
    confirmations: { [uid(1)]: true, [uid(2)]: true, [uid(3)]: true },
    awarded: { [uid(2)]: true, [uid(3)]: true },
    distanceKm: Math.round(km * 10) / 10, co2PerRider: Math.round(split.perRider * 1000) / 1000,
    createdAt: now - 3 * day,
  });
  batch = db.batch();
  for (const [i, riderIdx] of [1, 2].entries()) {
    const co2 = split.perRider * constants.carpool.riderShare;
    const pts = Math.max(constants.points.carpoolMin, Math.round(co2 * constants.points.carpoolPerKg));
    batch.set(db.collection('actions').doc(`demo-carpool-rider-${i}`), {
      userId: uid(riderIdx + 1), userName: demoUsers[riderIdx].name, actionType: 'carpool',
      co2Saved: co2, points: pts, proofPhotoUrl: '', status: 'ok', createdAt: now - 2 * day, detail: 'Demo carpool',
    });
    batch.update(db.collection('users').doc(uid(riderIdx + 1)), { lifetimePoints: pts, lifetimeCO2: co2 });
  }
  const driverCo2 = split.perRider * constants.carpool.driverShare * 2;
  const driverPts = Math.max(constants.points.carpoolMin, Math.round(driverCo2 * constants.points.carpoolPerKg));
  batch.set(db.collection('actions').doc('demo-carpool-driver'), {
    userId: uid(1), userName: demoUsers[0].name, actionType: 'carpool',
    co2Saved: driverCo2, points: driverPts, proofPhotoUrl: '', status: 'ok', createdAt: now - 2 * day, detail: 'Demo carpool',
  });
  batch.update(db.collection('users').doc(uid(1)), { lifetimePoints: driverPts, lifetimeCO2: driverCo2 });
  await batch.commit();

  // Recompute campus stats from all actions (demo only, low volume).
  const actions = await db.collection('actions').get();
  let totalCO2 = 0, totalActions = 0, carpoolCO2 = 0, wet = 0;
  for (const a of actions.docs) {
    const d = a.data(); totalActions++; totalCO2 += d.co2Saved || 0;
    if (d.actionType === 'carpool') carpoolCO2 += d.co2Saved || 0;
    if (d.bin === 'wet') wet += d.co2Saved || 0;
  }
  await db.collection('campusStats').doc('global').set({
    totalCO2, totalActions, carpoolCO2, wetWastePotentialCO2: wet, updatedAt: now,
  });

  // One demo redemption so the codes list is visible.
  await db.collection('redemptions').doc('demo-redemption-1').set({
    userId: uid(1), userName: demoUsers[0].name, perkId: 'coffee', perkName: 'Free canteen coffee',
    pointsCost: 30, code: 'DEMO-1234', status: 'new', hidden: false, createdAt: now - day,
  });
  await db.collection('users').doc(uid(1)).update({ pointsSpent: 30 });

  console.log('Demo data seeded. Remember to run `npm run reset` before a real pilot.');
}

main().catch((e) => { console.error(e); process.exit(1); });
