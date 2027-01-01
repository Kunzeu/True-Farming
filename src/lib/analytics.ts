export type AnalyticsEventName =
  | 'tool_open'
  | 'search_result'
  | 'calculation_used'
  | 'waypoint_copy'
  | 'shopping_list_copy'
  | 'legendary_select';

export function trackEvent(
  eventName: AnalyticsEventName,
  params?: Record<string, string | number | boolean>
) {
  if (typeof window === 'undefined') return;
  const gtag = (window as unknown as { gtag?: (...args: unknown[]) => void }).gtag;
  if (typeof gtag === 'function') {
    gtag('event', eventName, params ?? {});
  }
}
