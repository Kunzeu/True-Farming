export type AnalyticsEventName =
  | 'tool_open'
  | 'search_result'
  | 'price_ready'
  | 'price_error'
  | 'calculation_used'
  | 'waypoint_copy'
  | 'shopping_list_copy'
  | 'routine_save'
  | 'legendary_select'
  | 'project_resume';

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
