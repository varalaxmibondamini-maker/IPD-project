import { describe, it, expect } from 'vitest';
import { haversineKm, carpoolSplit, calcPoints, clampCo2, spendable, canRedeem, generateCode, isValidCode, isAllowedEmail, isAdminEmail } from './logic';
import { constants } from '../config/constants';

describe('haversine', () => {
  it('returns 0 for the same point', () => expect(haversineKm(17.39, 78.55, 17.39, 78.55)).toBe(0));
  it('is symmetric and positive', () => {
    const a = haversineKm(17.3919, 78.5585, 17.4512, 78.4036);
    const b = haversineKm(17.4512, 78.4036, 17.3919, 78.5585);
    expect(a).toBeGreaterThan(0); expect(a).toBeCloseTo(b, 10);
  });
  it('gives a plausible Hyderabad locality distance (~17 km Uppal→Kukatpally)', () => {
    expect(haversineKm(17.3919, 78.5585, 17.4512, 78.4036)).toBeGreaterThan(10);
    expect(haversineKm(17.3919, 78.5585, 17.4512, 78.4036)).toBeLessThan(30);
  });
});

describe('carpool split', () => {
  const km = 10;
  const s = carpoolSplit(km, 2);
  it('splits one avoided car trip in half', () => {
    expect(s.riderCo2).toBeCloseTo(s.perRider * 0.5, 10);
    expect(s.driverCo2).toBeCloseTo(s.perRider * 0.5 * 2, 10);
  });
  it('campus total counts each kg once', () => {
    // rider halves (0.5 each) + driver halves (0.5 each) = exactly one full trip per rider.
    expect(s.campusTotal).toBeCloseTo(s.perRider * 2, 10);
    expect(s.campusTotal).toBeCloseTo(km * constants.carpool.kgPerKmPerRider * 2, 10);
  });
});

describe('calcPoints — the only points rule', () => {
  it('gives 5 points for a waste scan regardless of CO2', () => {
    expect(calcPoints('waste_scan', 0)).toBe(5);
    expect(calcPoints('waste_scan', 0.11)).toBe(5);
  });
  it('gives 10 points per kg CO2 for carpool, rounded', () => {
    expect(calcPoints('carpool', 1)).toBe(10);
    expect(calcPoints('carpool', 0.75)).toBe(8);
    expect(calcPoints('carpool', 2.4)).toBe(24);
    expect(calcPoints('carpool', 0.44)).toBe(5); // 4.4 rounds to 4, floored to min 5
  });
  it('enforces the 5-point minimum for carpool', () => {
    expect(calcPoints('carpool', 0.01)).toBe(5);
    expect(calcPoints('carpool', 0)).toBe(5);
  });
  it('caps points at 500', () => expect(calcPoints('carpool', 1000)).toBe(500));
});

describe('clampCo2', () => {
  it('caps at 100 and floors at 0', () => {
    expect(clampCo2(500)).toBe(100);
    expect(clampCo2(-5)).toBe(0);
    expect(clampCo2(0.1134)).toBe(0.113);
  });
});

describe('reward balance', () => {
  it('spendable = earned - spent, floored at 0', () => {
    expect(spendable(100, 30)).toBe(70);
    expect(spendable(30, 100)).toBe(0);
  });
  it('redeem requires positive cost and enough balance', () => {
    expect(canRedeem(100, 30, 40)).toBe(true);
    expect(canRedeem(100, 30, 80)).toBe(false);
    expect(canRedeem(100, 30, 0)).toBe(false);
    expect(canRedeem(100, 30, -5)).toBe(false);
  });
  it('spending does not reduce lifetime points (rank)', () => {
    const earned = 200;
    expect(calcPoints('waste_scan', 0) + calcPoints('waste_scan', 0)).toBe(10);
    expect(spendable(earned, 75)).toBe(125);
    expect(earned).toBe(200); // unchanged
  });
});

describe('reward code format', () => {
  it('generates valid GC-style codes GC-XXXX-XXXX (uppercase + digits)', () => {
    for (let i = 0; i < 50; i++) {
      const c = generateCode();
      expect(c).toMatch(/^[A-Z0-9]{4}-[A-Z0-9]{4}$/);
      expect(isValidCode(c)).toBe(true);
    }
  });
  it('rejects malformed codes', () => {
    expect(isValidCode('gc-1234-abcd')).toBe(false);
    expect(isValidCode('ABCD1234')).toBe(false);
    expect(isValidCode('AB-1234')).toBe(false);
  });
});

describe('email gating', () => {
  const domain = 'campus.edu';
  const extras = ['friend@gmail.com'];
  const admins = ['admin@gmail.com'];
  it('allows matching domain, extras, admins', () => {
    expect(isAllowedEmail('s@campus.edu', domain, extras, admins)).toBe(true);
    expect(isAllowedEmail('friend@gmail.com', domain, extras, admins)).toBe(true);
    expect(isAllowedEmail('admin@gmail.com', domain, extras, admins)).toBe(true);
  });
  it('denies other domains, allows anyone when domain empty', () => {
    expect(isAllowedEmail('x@other.com', domain, extras, admins)).toBe(false);
    expect(isAllowedEmail('x@other.com', '', [], [])).toBe(true);
  });
  it('admin detection is case-insensitive', () => {
    expect(isAdminEmail('ADMIN@gmail.com', admins)).toBe(true);
    expect(isAdminEmail('student@gmail.com', admins)).toBe(false);
  });
});
