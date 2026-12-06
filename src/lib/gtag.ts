export type AnalyticsEventName =
  | "download_gpx"
  | "align_path_to_road"
  | "select_draw_mode"
  | "toggle_markers"
  | "clear_markers"
  | "save_access_token"
  | "reset_access_token"
  | "location_search"
  | "change_units"
  | "change_sport"
  | "undo_waypoint"
  | "close_loop"
  | "out_and_back"
  | "import_gpx"
  | "select_preset"
  | "toggle_realism";

declare global {
  interface Window {
    gtag?: (...args: unknown[]) => void;
  }
}

export function trackEvent(
  action: AnalyticsEventName,
  params?: Record<string, string | number | boolean>
) {
  window.gtag?.("event", action, params);
}
