import React, { useState } from "react";
import * as Accordion from "@radix-ui/react-accordion";
import { Calendar } from "@/components/ui/calendar";
import { Slider } from "@/components/ui/slider";
import {
  Popover,
  PopoverContent,
  PopoverTrigger,
} from "@/components/ui/popover";
import { Button } from "@/components/ui/button";
import { CalendarIcon, ChevronDown, Image, Watch } from "lucide-react";
import { format } from "date-fns";
import distanceIcon from "../assets/distance.svg";
import durationIcon from "../assets/duration.svg";
import elevationIcon from "../assets/elevation.svg";
import paceIcon from "../assets/pace.svg";
import TermsDialog from "./TermsDialog";
import {
  FIT_DEVICES,
  SPORT_CONFIGS,
  formatDistance,
  formatDuration,
  formatElevation,
  formatPaceOrSpeed,
  paceToSpeedKmh,
  speedKmhToPace,
  type FitDeviceId,
  type PacingStrategy,
  type RealismSettings,
  type SportType,
  type UnitSystem,
} from "../lib/activity";
import type { ActivityDetails } from "../lib/gpx";
import { trackEvent } from "../lib/gtag";

const PACING_STRATEGIES: { id: PacingStrategy; label: string }[] = [
  { id: "even", label: "Even" },
  { id: "negative", label: "Negative" },
  { id: "positive", label: "Fade" },
];

const FIT_DEVICE_OPTIONS = Object.values(FIT_DEVICES);

interface RunDetailsPanelProps {
  sport: SportType;
  units: UnitSystem;
  pointCount: number;
  pace: number;
  setPace: (v: number) => void;
  realism: RealismSettings;
  onRealismChange: (patch: Partial<RealismSettings>) => void;
  details: ActivityDetails;
  onDetailsChange: (next: ActivityDetails) => void;
  distance: number;
  duration: number;
  elevation: number;
  onDownloadGpx: () => void;
  onDownloadFit: () => void;
  onOpenOverlay: () => void;
}

const CYCLING_MIN_SPEED_KMH = 10;
const CYCLING_MAX_SPEED_KMH = 55;

const RunDetailsPanel: React.FC<RunDetailsPanelProps> = ({
  sport,
  units,
  pointCount,
  pace,
  setPace,
  realism,
  onRealismChange,
  details,
  onDetailsChange,
  distance,
  duration,
  elevation,
  onDownloadGpx,
  onDownloadFit,
  onOpenOverlay,
}) => {
  const sportConfig = SPORT_CONFIGS[sport];
  const isSpeedMetric = sportConfig.metricKind === "speed";
  const canDownload = pointCount >= 2;

  const [isCalendarOpen, setIsCalendarOpen] = useState(false);
  const [isTermsOpen, setIsTermsOpen] = useState(false);

  const clampedSpeedKmh = Math.min(
    CYCLING_MAX_SPEED_KMH,
    Math.max(CYCLING_MIN_SPEED_KMH, Number(paceToSpeedKmh(pace).toFixed(1)))
  );
  const clampedPace = Math.min(
    sportConfig.maxPaceMinPerKm,
    Math.max(sportConfig.minPaceMinPerKm, pace)
  );

  const sensorSummaryParts: string[] = [];
  if (realism.includeHeartRate) {
    sensorSummaryParts.push(`HR ${realism.avgHeartRate}`);
  }
  if (realism.includeCadence) {
    sensorSummaryParts.push(`${realism.avgCadence} ${sportConfig.cadenceUnit}`);
  }
  const sensorStatusPill =
    sensorSummaryParts.length > 0
      ? sensorSummaryParts.join(" · ")
      : realism.gpsJitterMeters > 0 || realism.elevationAdjustedPace
        ? "GPS"
        : "Off";

  return (
    <>
      <h2 className="text-xl font-bold">{sportConfig.label} Details</h2>
      <div className="bg-gray-100 p-4 rounded">
        <div className="grid grid-cols-2 gap-4 text-sm">
          <div className="flex items-center gap-4">
            <img src={distanceIcon} alt="Distance" className="w-9 h-9" />
            <div>
              Distance
              <br />
              <p className="font-bold text-lg">
                {formatDistance(distance, units)}
              </p>
            </div>
          </div>
          <div className="flex items-center gap-4">
            <img src={durationIcon} alt="Duration" className="w-9 h-9" />
            <div>
              Duration
              <br />
              <p className="font-bold text-lg">{formatDuration(duration)}</p>
            </div>
          </div>
          <div className="flex items-center gap-4">
            <img src={elevationIcon} alt="Elevation" className="w-9 h-9" />
            <div>
              Elevation Gain
              <br />
              <p className="font-bold text-lg">
                {formatElevation(elevation, units)}
              </p>
            </div>
          </div>
          <div className="flex items-center gap-4">
            <img src={paceIcon} alt="Pace" className="w-9 h-9" />
            <div>
              {isSpeedMetric ? "Avg Speed" : "Avg Pace"}
              <br />
              <p className="font-bold text-lg">
                {formatPaceOrSpeed(pace, sport, units)}
              </p>
            </div>
          </div>
        </div>
      </div>

      <div>
        <div className="flex items-center justify-between mb-2">
          <span className="block mb-1 font-medium">
            {isSpeedMetric ? "Speed" : "Pace"}
          </span>
          <p className="text-sm text-right">
            {formatPaceOrSpeed(pace, sport, units)}
          </p>
        </div>
        {isSpeedMetric ? (
          <Slider
            aria-label="Average Speed"
            value={[clampedSpeedKmh]}
            onValueChange={(values) => setPace(speedKmhToPace(values[0]))}
            min={CYCLING_MIN_SPEED_KMH}
            max={CYCLING_MAX_SPEED_KMH}
            step={0.5}
            className="w-full"
          />
        ) : (
          <Slider
            aria-label="Average Pace"
            value={[clampedPace]}
            onValueChange={(values) => setPace(values[0])}
            min={sportConfig.minPaceMinPerKm}
            max={sportConfig.maxPaceMinPerKm}
            step={0.1}
            className="w-full"
          />
        )}
      </div>

      <div>
        <div className="flex items-center justify-between mb-2">
          <span className="block mb-1 font-medium">Pace Variability</span>
          <p className="text-sm text-right">
            {realism.paceVariability.toFixed(0)}%
          </p>
        </div>
        <Slider
          aria-label="Pace Variability"
          value={[realism.paceVariability]}
          onValueChange={(values) =>
            onRealismChange({ paceVariability: values[0] })
          }
          max={50}
          min={0}
          step={1}
          className="w-full"
        />
      </div>

      <Accordion.Root type="single" collapsible>
        <Accordion.Item
          value="realism-sensors"
          className="rounded border border-gray-200 bg-gray-50 overflow-hidden"
        >
          <Accordion.Header>
            <Accordion.Trigger className="w-full flex items-center justify-between px-3 py-2.5 text-left text-sm font-medium text-gray-800 hover:bg-gray-100 transition-colors cursor-pointer group">
              <span>Realism &amp; Sensors</span>
              <span className="flex items-center gap-2">
                <span className="rounded-full bg-white border border-gray-200 px-2 py-0.5 text-xs font-medium text-gray-600">
                  {sensorStatusPill}
                </span>
                <ChevronDown className="w-4 h-4 text-gray-500 transition-transform duration-200 group-data-[state=open]:rotate-180" />
              </span>
            </Accordion.Trigger>
          </Accordion.Header>
          <Accordion.Content className="border-t border-gray-200 bg-white px-3 py-3 space-y-3.5 text-sm">
            <div className="space-y-1.5">
              <span className="block font-medium text-gray-700">
                Pacing Strategy
              </span>
              <div
                role="group"
                aria-label="Pacing Strategy"
                className="grid grid-cols-3 gap-1.5"
              >
                {PACING_STRATEGIES.map((strategy) => {
                  const active = realism.pacingStrategy === strategy.id;
                  return (
                    <button
                      key={strategy.id}
                      type="button"
                      aria-pressed={active}
                      onClick={() => {
                        trackEvent("toggle_realism", {
                          setting: "pacing_strategy",
                          value: strategy.id,
                        });
                        onRealismChange({ pacingStrategy: strategy.id });
                      }}
                      className={`min-h-7 px-2 py-1 rounded text-xs font-semibold border transition-colors hover:cursor-pointer ${
                        active
                          ? "border-red-600 bg-red-50 text-red-700"
                          : "border-gray-200 bg-gray-100 text-gray-700 hover:border-red-400"
                      }`}
                    >
                      {strategy.label}
                    </button>
                  );
                })}
              </div>
            </div>

            <div className="space-y-1.5">
              <label
                htmlFor="realism-device"
                className="block font-medium text-gray-700"
              >
                FIT Device
              </label>
              <select
                id="realism-device"
                value={realism.fitDevice}
                onChange={(e) => {
                  const deviceId = e.target.value as FitDeviceId;
                  trackEvent("toggle_realism", {
                    setting: "fit_device",
                    value: deviceId,
                  });
                  onRealismChange({ fitDevice: deviceId });
                }}
                className="w-full min-h-8 rounded border border-gray-300 bg-white px-2.5 py-1 text-sm text-gray-800 focus:border-red-500 focus:outline-none"
              >
                {FIT_DEVICE_OPTIONS.map((device) => (
                  <option key={device.id} value={device.id}>
                    {device.label}
                  </option>
                ))}
              </select>
            </div>

            <div className="space-y-2">
              <div className="flex items-center justify-between">
                <label
                  htmlFor="realism-hr"
                  className="font-medium text-gray-700 cursor-pointer"
                >
                  Heart Rate
                </label>
                <div className="flex items-center gap-2">
                  {realism.includeHeartRate && (
                    <span className="text-xs font-medium text-gray-600">
                      {realism.avgHeartRate} bpm
                    </span>
                  )}
                  <input
                    id="realism-hr"
                    type="checkbox"
                    checked={realism.includeHeartRate}
                    onChange={(e) => {
                      trackEvent("toggle_realism", {
                        setting: "heart_rate",
                        enabled: e.target.checked,
                      });
                      onRealismChange({ includeHeartRate: e.target.checked });
                    }}
                    className="accent-red-600 h-4 w-4 cursor-pointer"
                  />
                </div>
              </div>
              {realism.includeHeartRate && (
                <Slider
                  aria-label="Average Heart Rate"
                  value={[
                    Math.min(
                      sportConfig.hrRange[1],
                      Math.max(sportConfig.hrRange[0], realism.avgHeartRate)
                    ),
                  ]}
                  onValueChange={(values) =>
                    onRealismChange({ avgHeartRate: values[0] })
                  }
                  min={sportConfig.hrRange[0]}
                  max={sportConfig.hrRange[1]}
                  step={1}
                  className="w-full"
                />
              )}
            </div>

            <div className="space-y-2">
              <div className="flex items-center justify-between">
                <label
                  htmlFor="realism-cadence"
                  className="font-medium text-gray-700 cursor-pointer"
                >
                  Cadence
                </label>
                <div className="flex items-center gap-2">
                  {realism.includeCadence && (
                    <span className="text-xs font-medium text-gray-600">
                      {realism.avgCadence} {sportConfig.cadenceUnit}
                    </span>
                  )}
                  <input
                    id="realism-cadence"
                    type="checkbox"
                    checked={realism.includeCadence}
                    onChange={(e) => {
                      trackEvent("toggle_realism", {
                        setting: "cadence",
                        enabled: e.target.checked,
                      });
                      onRealismChange({ includeCadence: e.target.checked });
                    }}
                    className="accent-red-600 h-4 w-4 cursor-pointer"
                  />
                </div>
              </div>
              {realism.includeCadence && (
                <Slider
                  aria-label="Average Cadence"
                  value={[
                    Math.min(
                      sportConfig.cadenceRange[1],
                      Math.max(sportConfig.cadenceRange[0], realism.avgCadence)
                    ),
                  ]}
                  onValueChange={(values) =>
                    onRealismChange({ avgCadence: values[0] })
                  }
                  min={sportConfig.cadenceRange[0]}
                  max={sportConfig.cadenceRange[1]}
                  step={1}
                  className="w-full"
                />
              )}
            </div>

            <div className="flex items-center justify-between">
              <label
                htmlFor="realism-gps-drift"
                className="font-medium text-gray-700 cursor-pointer"
              >
                GPS Drift (1.5m)
              </label>
              <input
                id="realism-gps-drift"
                type="checkbox"
                checked={realism.gpsJitterMeters > 0}
                onChange={(e) => {
                  trackEvent("toggle_realism", {
                    setting: "gps_drift",
                    enabled: e.target.checked,
                  });
                  onRealismChange({
                    gpsJitterMeters: e.target.checked ? 1.5 : 0,
                  });
                }}
                className="accent-red-600 h-4 w-4 cursor-pointer"
              />
            </div>

            <div className="flex items-center justify-between">
              <label
                htmlFor="realism-elev-pace"
                className="font-medium text-gray-700 cursor-pointer"
              >
                Elevation-Adjusted Pace
              </label>
              <input
                id="realism-elev-pace"
                type="checkbox"
                checked={realism.elevationAdjustedPace}
                onChange={(e) => {
                  trackEvent("toggle_realism", {
                    setting: "elevation_adjusted_pace",
                    enabled: e.target.checked,
                  });
                  onRealismChange({
                    elevationAdjustedPace: e.target.checked,
                  });
                }}
                className="accent-red-600 h-4 w-4 cursor-pointer"
              />
            </div>
          </Accordion.Content>
        </Accordion.Item>
      </Accordion.Root>

      <div>
        <label htmlFor="activity-name" className="block mb-1 font-medium">
          {sportConfig.label} Name
        </label>
        <input
          id="activity-name"
          type="text"
          placeholder={sportConfig.defaultName}
          value={details.name}
          onChange={(e) =>
            onDetailsChange({ ...details, name: e.target.value })
          }
          className="border px-2 py-1 w-full rounded"
        />
      </div>
      <div>
        <span id="activity-date-label" className="block mb-1 font-medium">
          Date
        </span>
        <Popover open={isCalendarOpen} onOpenChange={setIsCalendarOpen}>
          <PopoverTrigger asChild>
            <Button
              type="button"
              aria-labelledby="activity-date-label activity-date-value"
              variant="outline"
              className="w-full justify-start text-left font-normal border px-2 py-1 rounded"
            >
              <CalendarIcon aria-hidden="true" className="mr-2 h-4 w-4" />
              <span id="activity-date-value">
                {details.date ? format(details.date, "PPP") : "Pick a date"}
              </span>
            </Button>
          </PopoverTrigger>
          <PopoverContent className="w-auto p-0">
            <Calendar
              mode="single"
              selected={details.date}
              onSelect={(selectedDate) => {
                onDetailsChange({
                  ...details,
                  date: selectedDate || new Date(),
                });
                setIsCalendarOpen(false);
              }}
              autoFocus
            />
          </PopoverContent>
        </Popover>
      </div>
      <div>
        <label htmlFor="activity-time" className="block mb-1 font-medium">
          Time
        </label>
        <input
          id="activity-time"
          type="time"
          value={details.time}
          onChange={(e) =>
            onDetailsChange({ ...details, time: e.target.value })
          }
          className="border px-2 py-1 w-full rounded"
        />
      </div>
      <div>
        <label
          htmlFor="activity-description"
          className="block mb-1 font-medium"
        >
          Description
        </label>
        <textarea
          id="activity-description"
          className="border px-2 py-1 w-full rounded"
          rows={3}
          placeholder={`Great morning ${sportConfig.label.toLowerCase()} through the park...`}
          value={details.description}
          onChange={(e) =>
            onDetailsChange({ ...details, description: e.target.value })
          }
        />
      </div>

      <div>
        <button
          type="button"
          disabled={!canDownload}
          className="w-full bg-red-600 text-white font-bold py-2.5 rounded hover:bg-red-700 hover:cursor-pointer disabled:opacity-50 disabled:hover:bg-red-600 disabled:cursor-not-allowed transition-colors"
          onClick={onDownloadGpx}
        >
          Download GPX
        </button>

        <div className="grid grid-cols-2 gap-2 mt-2">
          <button
            type="button"
            disabled={!canDownload}
            onClick={onDownloadFit}
            className="inline-flex items-center justify-center gap-1.5 rounded border border-gray-300 bg-white px-3 py-2 text-sm font-semibold text-gray-900 hover:bg-gray-100 hover:cursor-pointer disabled:opacity-50 disabled:hover:bg-white disabled:cursor-not-allowed transition-colors"
          >
            <Watch className="w-4 h-4 shrink-0" />
            Download FIT
          </button>
          <button
            type="button"
            onClick={onOpenOverlay}
            className="inline-flex items-center justify-center gap-1.5 rounded border border-red-300 bg-red-50 px-3 py-2 text-sm font-semibold text-red-700 hover:bg-red-100 hover:cursor-pointer transition-colors"
          >
            <Image className="w-4 h-4 shrink-0" />
            Stats Overlay PNG
          </button>
        </div>

        {!canDownload && (
          <p className="text-xs text-gray-600 text-center mt-2">
            Tap at least 2 points on the map to export GPX or FIT
          </p>
        )}
        <p className="text-xs text-gray-600 text-center mt-2">
          By clicking download you accept our{" "}
          <button
            type="button"
            onClick={() => setIsTermsOpen(true)}
            className="text-red-600 underline hover:text-red-700 hover:cursor-pointer py-0.5"
          >
            T&C
          </button>
        </p>

        {canDownload && (
          <p className="text-xs text-gray-600 text-center mt-2">
            Turn your GPX into a printable wall poster on{" "}
            <a
              href="https://printmapstudio.com/gpx-map-maker/?utm_source=fakemyrun&utm_medium=referral&utm_campaign=export_panel"
              target="_blank"
              rel="noopener noreferrer"
              onClick={() =>
                trackEvent("click_printmaps_promo", {
                  placement: "export_panel",
                })
              }
              className="text-gray-700 underline hover:text-red-600 transition-colors"
            >
              Print Map Studio →
            </a>
          </p>
        )}

        <TermsDialog open={isTermsOpen} onOpenChange={setIsTermsOpen} />
      </div>
    </>
  );
};

export default RunDetailsPanel;
