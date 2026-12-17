/**
 * Page-level animation key. Only the top-level app section changes it, so a
 * multi-step flow (for example /app/scan/capture → /app/scan/review) keeps its
 * component state while still animating when the user switches tabs.
 */
export function pageSectionKey(pathname: string): string {
  return pathname.split('/')[2] || 'home';
}

export type ScanStep = 'capture' | 'review' | 'proof' | 'done';

/**
 * Scan steps must use absolute paths: a relative `navigate('review')` from the
 * splat route /app/scan/* resolves against the current URL and produces
 * /app/scan/capture/review, which matches no screen.
 */
export function scanPath(step: ScanStep): string {
  return `/app/scan/${step}`;
}
