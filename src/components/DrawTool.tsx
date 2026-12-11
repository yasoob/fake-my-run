import React from "react";
import { Bike, Footprints, Mountain, PersonStanding, Star } from "lucide-react";
import ManualIcon from "../assets/manual.svg?react";
import CircleIcon from "../assets/circle.svg?react";
import HeartIcon from "../assets/heart.svg?react";
import { trackEvent } from "../lib/gtag";
import type { DrawMode, SportType, UnitSystem } from "../lib/activity";

export type { DrawMode };

interface DrawToolProps {
  sport: SportType;
  onSportChange: (sport: SportType) => void;
  units: UnitSystem;
  selectedMode: DrawMode;
  onModeChange: (mode: DrawMode) => void;
  targetDistanceKm: number | null;
  onTargetDistanceChange: (km: number | null) => void;
  showMarkers: boolean;
  onShowMarkersChange: (show: boolean) => void;
  autoSnapToRoads: boolean;
  onAutoSnapToRoadsChange: (enabled: boolean) => void;
}

const SPORTS: {
  id: SportType;
  label: string;
  icon: React.ComponentType<{ className?: string }>;
}[] = [
  { id: "running", label: "Run", icon: Footprints },
  { id: "cycling", label: "Ride", icon: Bike },
  { id: "walking", label: "Walk", icon: PersonStanding },
  { id: "hiking", label: "Hike", icon: Mountain },
];

const METRIC_PRESETS: { label: string; km: number | null }[] = [
  { label: "Auto", km: null },
  { label: "3K", km: 3 },
  { label: "5K", km: 5 },
  { label: "10K", km: 10 },
  { label: "Half", km: 21.1 },
];

const IMPERIAL_PRESETS: { label: string; km: number | null }[] = [
  { label: "Auto", km: null },
  { label: "2 mi", km: 3.219 },
  { label: "3 mi", km: 4.828 },
  { label: "5 mi", km: 8.047 },
  { label: "10 mi", km: 16.093 },
];

const DrawTool: React.FC<DrawToolProps> = ({
  sport,
  onSportChange,
  units,
  selectedMode,
  onModeChange,
  targetDistanceKm,
  onTargetDistanceChange,
  showMarkers,
  onShowMarkersChange,
  autoSnapToRoads,
  onAutoSnapToRoadsChange,
}) => {
  const modes = [
    { id: "manual" as const, label: "Manual", icon: ManualIcon },
    { id: "circle" as const, label: "Circle", icon: CircleIcon },
    { id: "heart" as const, label: "Heart", icon: HeartIcon },
    { id: "star" as const, label: "Star", icon: Star },
  ];

  const presets = units === "imperial" ? IMPERIAL_PRESETS : METRIC_PRESETS;

  return (
    <div className="mb-6 space-y-5">
      <div>
        <h2 className="text-xl font-bold mb-3">Activity Type</h2>
        <div className="grid grid-cols-4 gap-2">
          {SPORTS.map((item) => {
            const IconComponent = item.icon;
            const isSelected = sport === item.id;
            return (
              <button
                key={item.id}
                type="button"
                onClick={() => {
                  trackEvent("select_sport", { sport: item.id });
                  onSportChange(item.id);
                }}
                className={`group flex flex-col items-center justify-center p-2.5 rounded border-2 transition-colors bg-white text-gray-700 hover:cursor-pointer ${
                  isSelected
                    ? "border-red-600"
                    : "border-gray-300 hover:border-red-400"
                }`}
              >
                <IconComponent
                  className={`w-6 h-6 mb-1 ${
                    isSelected
                      ? "text-red-600"
                      : "text-gray-500 group-hover:text-red-600"
                  }`}
                />
                <span
                  className={`text-xs font-medium ${
                    isSelected
                      ? "text-red-600"
                      : "text-gray-600 group-hover:text-red-600"
                  }`}
                >
                  {item.label}
                </span>
              </button>
            );
          })}
        </div>
      </div>

      <div>
        <h2 className="text-xl font-bold mb-3">Draw Tool</h2>
        <div className="grid grid-cols-4 gap-2">
          {modes.map((mode) => {
            const IconComponent = mode.icon;
            const isSelected = selectedMode === mode.id;
            return (
              <button
                key={mode.id}
                type="button"
                onClick={() => {
                  trackEvent("select_draw_mode", { mode: mode.id });
                  onModeChange(mode.id);
                }}
                className={`group flex flex-col items-center justify-center p-2.5 rounded border-2 transition-colors bg-white text-gray-700 hover:cursor-pointer ${
                  isSelected
                    ? "border-red-600"
                    : "border-gray-300 hover:border-red-400"
                }`}
              >
                <IconComponent
                  className={`w-7 h-7 mb-1 ${
                    mode.id === "manual"
                      ? isSelected
                        ? "fill-red-600"
                        : "fill-gray-400 group-hover:fill-red-500"
                      : isSelected
                      ? "stroke-red-600"
                      : "stroke-gray-400 group-hover:stroke-red-500"
                  }`}
                />
                <span
                  className={`text-xs font-medium ${
                    isSelected
                      ? "text-red-600"
                      : "text-gray-600 group-hover:text-red-600"
                  }`}
                >
                  {mode.label}
                </span>
              </button>
            );
          })}
        </div>

        {selectedMode !== "manual" && (
          <div className="mt-3 space-y-2">
            <div className="flex items-center justify-between">
              <span className="text-xs font-medium text-gray-600">
                Target Distance
              </span>
            </div>
            <div className="flex flex-wrap gap-1.5">
              {presets.map((preset) => {
                const isSelected =
                  preset.km === null
                    ? targetDistanceKm === null
                    : targetDistanceKm !== null &&
                      Math.abs(targetDistanceKm - preset.km) < 0.01;
                return (
                  <button
                    key={preset.label}
                    type="button"
                    onClick={() => {
                      trackEvent("apply_distance_preset", {
                        draw_mode: selectedMode,
                        distance_km: preset.km ?? 0,
                      });
                      onTargetDistanceChange(preset.km);
                    }}
                    className={`min-h-7 px-2.5 py-1 rounded-full text-xs font-semibold border transition-colors hover:cursor-pointer ${
                      isSelected
                        ? "border-red-600 bg-red-50 text-red-700"
                        : "border-gray-200 bg-gray-100 text-gray-700 hover:border-red-400"
                    }`}
                  >
                    {preset.label}
                  </button>
                );
              })}
            </div>
            <p className="text-xs text-gray-600">
              Tap anywhere on the map to place a {selectedMode} route
            </p>
          </div>
        )}

        <div className="mt-4 space-y-3">
          <div className="flex items-center justify-between">
            <label
              htmlFor="show-markers"
              className="block font-medium text-gray-700 cursor-pointer"
            >
              Show markers
            </label>
            <label className="relative inline-flex items-center cursor-pointer">
              <input
                id="show-markers"
                type="checkbox"
                className="sr-only peer"
                checked={showMarkers}
                onChange={(e) => {
                  trackEvent("toggle_markers", { visible: e.target.checked });
                  onShowMarkersChange(e.target.checked);
                }}
              />
              <div className="w-11 h-6 bg-gray-300 border border-gray-500 peer-focus-visible:outline-2 peer-focus-visible:outline-transparent forced-colors:peer-focus-visible:outline-[Highlight] peer-focus-visible:outline-offset-2 peer-focus-visible:ring-2 peer-focus-visible:ring-red-500 peer-focus-visible:ring-offset-2 rounded-full peer peer-checked:border-red-600 peer-checked:bg-red-600 peer-checked:after:translate-x-full after:content-[''] after:absolute after:top-[2px] after:left-[2px] after:bg-white after:border after:border-gray-500 peer-checked:after:border-white after:shadow-xs after:rounded-full after:h-5 after:w-5 after:transition-all"></div>
            </label>
          </div>

          <div className="flex items-center justify-between">
            <label
              htmlFor="auto-snap-roads"
              className="block font-medium text-gray-700 cursor-pointer"
            >
              Auto-snap to roads
            </label>
            <label className="relative inline-flex items-center cursor-pointer">
              <input
                id="auto-snap-roads"
                type="checkbox"
                className="sr-only peer"
                checked={autoSnapToRoads}
                onChange={(e) => {
                  trackEvent("toggle_auto_snap", { enabled: e.target.checked });
                  onAutoSnapToRoadsChange(e.target.checked);
                }}
              />
              <div className="w-11 h-6 bg-gray-300 border border-gray-500 peer-focus-visible:outline-2 peer-focus-visible:outline-transparent forced-colors:peer-focus-visible:outline-[Highlight] peer-focus-visible:outline-offset-2 peer-focus-visible:ring-2 peer-focus-visible:ring-red-500 peer-focus-visible:ring-offset-2 rounded-full peer peer-checked:border-red-600 peer-checked:bg-red-600 peer-checked:after:translate-x-full after:content-[''] after:absolute after:top-[2px] after:left-[2px] after:bg-white after:border after:border-gray-500 peer-checked:after:border-white after:shadow-xs after:rounded-full after:h-5 after:w-5 after:transition-all"></div>
            </label>
          </div>
        </div>
      </div>
    </div>
  );
};

export default DrawTool;
