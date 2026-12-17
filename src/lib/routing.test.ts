import { describe, it, expect } from 'vitest';
import { pageSectionKey } from './routing';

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
