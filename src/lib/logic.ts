import { constants } from '../config/constants';
import type { ActionType } from '../types';

/** Haversine distance in km between two latitude/longitude pairs. */
export function haversineKm(lat1: number, lon1: number, lat2: number, lon2: number): number {
  const R = 6371;
  const toRad = (d: number) => (d * Math.PI) / 180;
  const dLat = toRad(lat2 - lat1);
  const dLon = toRad(lon2 - lon1);
  const a = Math.sin(dLat / 2) ** 2 + Math.cos(toRad(lat1)) * Math.cos(toRad(lat2)) * Math.sin(dLon / 2) ** 2;
  return 2 * R * Math.asin(Math.min(1, Math.sqrt(a)));
}

/**
 * For each rider the avoided trip is split in half: that rider is credited half,
 * and the driver is credited the other halves of all riders. Campus counts each
 * rider's kg exactly once (rider halves + all driver halves = one full trip per rider).
 */
export function carpoolSplit(distanceKm: number, riders: number) {
  const perRider = Math.max(0, distanceKm) * constants.carpool.kgPerKmPerRider;
  const riderCo2 = perRider * constants.carpool.riderShare; // one rider's credit
  const driverCo2 = perRider * constants.carpool.driverShare * riders; // driver across all riders
  const campusTotal = riderCo2 * riders + driverCo2;
  return { perRider, riderCo2, driverCo2, campusTotal, riders };
}

/** The ONLY points rule. */
export function calcPoints(actionType: ActionType, co2Saved: number): number {
  let points: number;
  if (actionType === 'waste_scan') {
    points = constants.points.wasteScan;
  } else {
    points = Math.round(co2Saved * constants.points.carpoolPerKg);
    if (points < constants.points.carpoolMin) points = constants.points.carpoolMin;
  }
  return Math.max(0, Math.min(constants.points.maxPointsPerAction, Math.round(points)));
}

export function clampCo2(co2: number): number {
  if (!Number.isFinite(co2) || co2 < 0) return 0;
  return Math.min(constants.points.maxCo2PerAction, Math.round(co2 * 1000) / 1000);
}

export function isValidAmount(points: number, co2: number): boolean {
  return (
    Number.isFinite(points) && points >= 0 && points <= constants.points.maxPointsPerAction &&
    Number.isFinite(co2) && co2 >= 0 && co2 <= constants.points.maxCo2PerAction
  );
}

export function spendable(lifetimePoints: number, pointsSpent: number): number {
  return Math.max(0, lifetimePoints - pointsSpent);
}

export function canRedeem(lifetimePoints: number, pointsSpent: number, cost: number): boolean {
  return Number.isFinite(cost) && cost > 0 && spendable(lifetimePoints, pointsSpent) >= cost;
}

const CODE_CHARS = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789';
export function generateCode(): string {
  let out = '';
  for (let i = 0; i < 8; i++) out += CODE_CHARS[Math.floor(Math.random() * CODE_CHARS.length)];
  return `${out.slice(0, 4)}-${out.slice(4)}`;
}

export function isValidCode(code: string): boolean {
  return constants.rewards.codePattern.test(code);
}

export function isAllowedEmail(email: string, domain: string, extras: string[], admins: string[]): boolean {
  const e = (email || '').toLowerCase().trim();
  const d = (domain || '').toLowerCase().trim();
  const allow = [...extras, ...admins].map((x) => x.toLowerCase().trim());
  if (allow.includes(e)) return true;
  if (!d) return true;
  return e.endsWith(`@${d}`);
}

export function isAdminEmail(email: string, admins: string[]): boolean {
  return admins.map((x) => x.toLowerCase().trim()).includes((email || '').toLowerCase().trim());
}
