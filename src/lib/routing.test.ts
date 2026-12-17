import { describe, it, expect } from 'vitest';
import { pageSectionKey, scanPath } from './routing';

describe('pageSectionKey', () => {
  it('keeps every scan step in the same section so state is not lost', () => {
    expect(pageSectionKey('/app/scan/capture')).toBe('scan');
    expect(pageSectionKey('/app/scan/review')).toBe('scan');
    expect(pageSectionKey('/app/scan/proof')).toBe('scan');
    expect(pageSectionKey('/app/scan/done')).toBe('scan');
  });
  it('changes between top-level tabs', () => {
    expect(pageSectionKey('/app/home')).toBe('home');
    expect(pageSectionKey('/app/carpool')).toBe('carpool');
    expect(pageSectionKey('/')).toBe('home');
  });
});

describe('scanPath', () => {
  it('uses absolute paths so nested navigation never resolves against /capture', () => {
    expect(scanPath('capture')).toBe('/app/scan/capture');
    expect(scanPath('review')).toBe('/app/scan/review');
    expect(scanPath('proof')).toBe('/app/scan/proof');
    expect(scanPath('done')).toBe('/app/scan/done');
  });
});
