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
                    ? "border-red-500"
                    : "border-gray-300 hover:border-red-300"
                }`}
              >
                <IconComponent
                  className={`w-6 h-6 mb-1 ${
                    isSelected
                      ? "text-red-500"
                      : "text-gray-400 group-hover:text-red-300"
                  }`}
                />
                <span
                  className={`text-xs font-medium ${
                    isSelected
                      ? "text-red-500"
                      : "text-gray-400 group-hover:text-red-300"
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
                    ? "border-red-500"
                    : "border-gray-300 hover:border-red-300"
                }`}
              >
                <IconComponent
                  className={`w-7 h-7 mb-1 ${
                    mode.id === "manual"
                      ? isSelected
                        ? "fill-red-500"
                        : "fill-gray-300 group-hover:fill-red-300"
                      : isSelected
                      ? "stroke-red-500"
                      : "stroke-gray-300 group-hover:stroke-red-300"
                  }`}
                />
                <span
                  className={`text-xs font-medium ${
                    isSelected
                      ? "text-red-500"
                      : "text-gray-400 group-hover:text-red-300"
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
                    className={`px-2.5 py-1 rounded-full text-xs font-semibold border transition-colors hover:cursor-pointer ${
                      isSelected
                        ? "border-red-500 bg-red-50 text-red-600"
                        : "border-gray-200 bg-gray-100 text-gray-700 hover:border-red-300"
                    }`}
                  >
                    {preset.label}
                  </button>
                );
              })}
            </div>
            <p className="text-xs text-gray-500">
              Tap anywhere on the map to place a {selectedMode} route
            </p>
          </div>
        )}

        <div className="mt-4 flex items-center justify-between">
          <label
            htmlFor="show-markers"
            className="block font-medium text-gray-700"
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
            <div className="w-11 h-6 bg-gray-200 peer-focus:outline-none rounded-full peer peer-checked:after:translate-x-full peer-checked:after:border-white after:content-[''] after:absolute after:top-[2px] after:left-[2px] after:bg-white after:rounded-full after:h-5 after:w-5 after:transition-all peer-checked:bg-red-500"></div>
          </label>
        </div>
      </div>
    </div>
  );
};

export default DrawTool;
