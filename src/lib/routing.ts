/**
 * Page-level animation key. Only the top-level app section changes it, so a
 * multi-step flow (for example /app/scan/capture → /app/scan/review) keeps its
 * component state while still animating when the user switches tabs.
 */
export function pageSectionKey(pathname: string): string {
  return pathname.split('/')[2] || 'home';
}
