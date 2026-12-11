export type AnalyticsEventName =
  | "download_gpx"
  | "download_fit"
  | "download_overlay_png"
  | "download_overlay_video"
  | "open_overlay_modal"
  | "align_path_to_road"
  | "align_path_error"
  | "select_draw_mode"
  | "select_sport"
  | "apply_distance_preset"
  | "toggle_markers"
  | "toggle_auto_snap"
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
  | "toggle_realism"
  | "select_language"
  | "click_printmaps_promo";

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
