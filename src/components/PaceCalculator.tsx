import React, { useEffect, useMemo, useRef, useState } from "react";
import { Calculator } from "lucide-react";
import {
  KM_PER_MILE,
  SPORT_CONFIGS,
  formatDuration,
  formatPaceMinPerKm,
  type UnitSystem,
} from "../lib/activity";
import {
  PACE_DISTANCE_PRESETS,
  calculateFromDistanceAndPace,
  calculateFromDistanceAndTime,
  parseTimeToSeconds,
} from "../lib/paceCalculator";

export interface PaceCalculatorProps {
  units: UnitSystem;
  initialPaceMinPerKm: number;
  onApplyToGenerator: (paceMinPerKm: number, distanceKm: number) => void;
}

type CalculationMode = "time" | "pace";

function formatDistanceValue(km: number, units: UnitSystem): string {
  const value = units === "imperial" ? km / KM_PER_MILE : km;
  return Number(value.toFixed(2)).toString();
}

function paceToMinSec(
  paceMinPerKm: number,
  units: UnitSystem
): { min: string; sec: string } {
  const safePace =
    Number.isFinite(paceMinPerKm) && paceMinPerKm > 0
      ? paceMinPerKm
      : SPORT_CONFIGS.running.defaultPaceMinPerKm;
  const pacePerUnit = units === "imperial" ? safePace * KM_PER_MILE : safePace;
  const totalSeconds = Math.round(pacePerUnit * 60);
  const mins = Math.floor(totalSeconds / 60);
  const secs = totalSeconds % 60;
  return {
    min: String(mins),
    sec: String(secs).padStart(2, "0"),
  };
}

export const PaceCalculator: React.FC<PaceCalculatorProps> = ({
  units,
  initialPaceMinPerKm,
  onApplyToGenerator,
}) => {
  const [mode, setMode] = useState<CalculationMode>("time");
  const [distanceKm, setDistanceKm] = useState<number>(5);
  const [distanceInput, setDistanceInput] = useState<string>(() =>
    formatDistanceValue(5, units)
  );

  // Target time inputs (default 0h 25m 00s for 5K)
  const [hoursInput, setHoursInput] = useState<string>("0");
  const [minutesInput, setMinutesInput] = useState<string>("25");
  const [secondsInput, setSecondsInput] = useState<string>("00");

  // Target pace inputs (min & sec per current unit)
  const initialPaceParts = paceToMinSec(initialPaceMinPerKm, units);
  const [paceMinInput, setPaceMinInput] = useState<string>(
    initialPaceParts.min
  );
  const [paceSecInput, setPaceSecInput] = useState<string>(
    initialPaceParts.sec
  );

  const prevUnitsRef = useRef<UnitSystem>(units);

  useEffect(() => {
    const previousUnits = prevUnitsRef.current;
    if (previousUnits === units) return;
    prevUnitsRef.current = units;

    setDistanceInput(formatDistanceValue(distanceKm, units));

    const prevMins = Number.parseFloat(paceMinInput) || 0;
    const prevSecs = Number.parseFloat(paceSecInput) || 0;
    const prevPacePerUnit = prevMins + prevSecs / 60;
    if (prevPacePerUnit > 0) {
      const paceMinPerKm =
        previousUnits === "imperial"
          ? prevPacePerUnit / KM_PER_MILE
          : prevPacePerUnit;
      const converted = paceToMinSec(paceMinPerKm, units);
      setPaceMinInput(converted.min);
      setPaceSecInput(converted.sec);
    }
  }, [units, distanceKm, paceMinInput, paceSecInput]);

  const handlePresetClick = (presetKm: number) => {
    setDistanceKm(presetKm);
    setDistanceInput(formatDistanceValue(presetKm, units));
  };

  const handleDistanceInputChange = (raw: string) => {
    setDistanceInput(raw);
    const parsed = Number.parseFloat(raw);
    if (Number.isFinite(parsed) && parsed > 0) {
      setDistanceKm(units === "imperial" ? parsed * KM_PER_MILE : parsed);
    } else {
      setDistanceKm(0);
    }
  };

  const result = useMemo(() => {
    if (distanceKm <= 0) return null;

    if (mode === "time") {
      const hours = Number.parseFloat(hoursInput) || 0;
      const minutes = Number.parseFloat(minutesInput) || 0;
      const seconds = Number.parseFloat(secondsInput) || 0;
      const totalSeconds = parseTimeToSeconds(hours, minutes, seconds);
      return calculateFromDistanceAndTime(distanceKm, totalSeconds);
    }

    const paceMin = Math.max(0, Number.parseFloat(paceMinInput) || 0);
    const paceSec = Math.max(0, Number.parseFloat(paceSecInput) || 0);
    const pacePerUnit = paceMin + paceSec / 60;
    if (pacePerUnit <= 0) return null;

    const paceMinPerKm =
      units === "imperial" ? pacePerUnit / KM_PER_MILE : pacePerUnit;
    return calculateFromDistanceAndPace(distanceKm, paceMinPerKm);
  }, [
    distanceKm,
    mode,
    hoursInput,
    minutesInput,
    secondsInput,
    paceMinInput,
    paceSecInput,
    units,
  ]);

  const handleApply = () => {
    if (!result) return;
    const clampedPace = Math.min(
      SPORT_CONFIGS.running.maxPaceMinPerKm,
      Math.max(SPORT_CONFIGS.running.minPaceMinPerKm, result.paceMinPerKm)
    );
    onApplyToGenerator(clampedPace, result.distanceKm);
  };

  const distanceUnitLabel = units === "imperial" ? "mi" : "km";
  const paceUnitLabel = units === "imperial" ? "/mi" : "/km";

  return (
    <div className="bg-white rounded-lg border border-gray-200 shadow-sm p-5 space-y-5">
      <div className="flex items-center justify-between gap-3">
        <div className="flex items-center gap-2">
          <Calculator className="w-5 h-5 text-red-500 shrink-0" />
          <h2 className="text-xl font-bold text-gray-900">
            Strava Pace Calculator
          </h2>
        </div>

        <div
          className="inline-flex rounded border border-gray-200 bg-gray-100 p-0.5 text-xs font-medium"
          role="tablist"
          aria-label="Calculation mode"
        >
          <button
            type="button"
            role="tab"
            aria-selected={mode === "time"}
            onClick={() => setMode("time")}
            className={`px-2.5 py-1 rounded transition-colors hover:cursor-pointer ${
              mode === "time"
                ? "bg-red-500 text-white shadow-xs"
                : "text-gray-600 hover:text-gray-900"
            }`}
          >
            By Target Time
          </button>
          <button
            type="button"
            role="tab"
            aria-selected={mode === "pace"}
            onClick={() => setMode("pace")}
            className={`px-2.5 py-1 rounded transition-colors hover:cursor-pointer ${
              mode === "pace"
                ? "bg-red-500 text-white shadow-xs"
                : "text-gray-600 hover:text-gray-900"
            }`}
          >
            By Target Pace
          </button>
        </div>
      </div>

      {/* Distance presets & custom input */}
      <div className="space-y-2.5">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <label
            htmlFor="pace-calc-distance"
            className="text-sm font-medium text-gray-700"
          >
            Distance ({distanceUnitLabel})
          </label>
          <div className="flex flex-wrap gap-1.5">
            {PACE_DISTANCE_PRESETS.map((preset) => {
              const isSelected = Math.abs(distanceKm - preset.km) < 0.01;
              return (
                <button
                  key={preset.id}
                  type="button"
                  onClick={() => handlePresetClick(preset.km)}
                  className={`px-2.5 py-1 rounded text-xs font-medium border transition-colors hover:cursor-pointer ${
                    isSelected
                      ? "bg-red-500 text-white border-red-500"
                      : "bg-white text-gray-700 border-gray-300 hover:border-red-300"
                  }`}
                >
                  {preset.label}
                </button>
              );
            })}
          </div>
        </div>
        <div className="relative">
          <input
            id="pace-calc-distance"
            type="number"
            min="0.1"
            step="0.1"
            inputMode="decimal"
            value={distanceInput}
            onChange={(e) => handleDistanceInputChange(e.target.value)}
            className="w-full rounded border border-gray-300 bg-white px-3 py-2 pr-12 text-sm text-gray-900 focus:border-red-500 focus:outline-none"
          />
          <span className="pointer-events-none absolute inset-y-0 right-3 flex items-center text-xs font-medium text-gray-500">
            {distanceUnitLabel}
          </span>
        </div>
      </div>

      {/* Mode-specific inputs */}
      {mode === "time" ? (
        <div className="space-y-2">
          <span className="block text-sm font-medium text-gray-700">
            Target Finish Time
          </span>
          <div className="grid grid-cols-3 gap-2">
            <div>
              <label
                htmlFor="pace-calc-hours"
                className="block text-xs text-gray-500 mb-1"
              >
                Hours
              </label>
              <input
                id="pace-calc-hours"
                type="number"
                min="0"
                step="1"
                inputMode="numeric"
                value={hoursInput}
                onChange={(e) => setHoursInput(e.target.value)}
                className="w-full rounded border border-gray-300 bg-white px-2.5 py-1.5 text-sm text-gray-900 focus:border-red-500 focus:outline-none"
              />
            </div>
            <div>
              <label
                htmlFor="pace-calc-minutes"
                className="block text-xs text-gray-500 mb-1"
              >
                Minutes
              </label>
              <input
                id="pace-calc-minutes"
                type="number"
                min="0"
                max="59"
                step="1"
                inputMode="numeric"
                value={minutesInput}
                onChange={(e) => setMinutesInput(e.target.value)}
                className="w-full rounded border border-gray-300 bg-white px-2.5 py-1.5 text-sm text-gray-900 focus:border-red-500 focus:outline-none"
              />
            </div>
            <div>
              <label
                htmlFor="pace-calc-seconds"
                className="block text-xs text-gray-500 mb-1"
              >
                Seconds
              </label>
              <input
                id="pace-calc-seconds"
                type="number"
                min="0"
                max="59"
                step="1"
                inputMode="numeric"
                value={secondsInput}
                onChange={(e) => setSecondsInput(e.target.value)}
                className="w-full rounded border border-gray-300 bg-white px-2.5 py-1.5 text-sm text-gray-900 focus:border-red-500 focus:outline-none"
              />
            </div>
          </div>
        </div>
      ) : (
        <div className="space-y-2">
          <span className="block text-sm font-medium text-gray-700">
            Target Pace ({paceUnitLabel})
          </span>
          <div className="grid grid-cols-2 gap-2">
            <div>
              <label
                htmlFor="pace-calc-pace-min"
                className="block text-xs text-gray-500 mb-1"
              >
                Min
              </label>
              <input
                id="pace-calc-pace-min"
                type="number"
                min="0"
                step="1"
                inputMode="numeric"
                value={paceMinInput}
                onChange={(e) => setPaceMinInput(e.target.value)}
                className="w-full rounded border border-gray-300 bg-white px-2.5 py-1.5 text-sm text-gray-900 focus:border-red-500 focus:outline-none"
              />
            </div>
            <div>
              <label
                htmlFor="pace-calc-pace-sec"
                className="block text-xs text-gray-500 mb-1"
              >
                Sec
              </label>
              <input
                id="pace-calc-pace-sec"
                type="number"
                min="0"
                max="59"
                step="1"
                inputMode="numeric"
                value={paceSecInput}
                onChange={(e) => setPaceSecInput(e.target.value)}
                className="w-full rounded border border-gray-300 bg-white px-2.5 py-1.5 text-sm text-gray-900 focus:border-red-500 focus:outline-none"
              />
            </div>
          </div>
        </div>
      )}

      {/* Live results */}
      {result ? (
        <>
          <div className="bg-gray-100 rounded p-4 grid grid-cols-1 sm:grid-cols-3 gap-4 text-sm">
            <div>
              <p className="text-xs text-gray-500">Pace</p>
              <p className="font-bold text-base text-gray-900">
                {formatPaceMinPerKm(result.paceMinPerKm, "metric")}
              </p>
              <p className="text-xs text-gray-600">
                {formatPaceMinPerKm(result.paceMinPerKm, "imperial")}
              </p>
            </div>
            <div>
              <p className="text-xs text-gray-500">Speed</p>
              <p className="font-bold text-base text-gray-900">
                {result.speedKmh.toFixed(1)} km/h
              </p>
              <p className="text-xs text-gray-600">
                {result.speedMph.toFixed(1)} mph
              </p>
            </div>
            <div>
              <p className="text-xs text-gray-500">Total Time</p>
              <p className="font-bold text-base text-gray-900">
                {formatDuration(result.totalSeconds)}
              </p>
              <p className="text-xs text-gray-600">
                {result.distanceKm.toFixed(2)} km
              </p>
            </div>
          </div>

          {/* Compact splits table */}
          <div className="border border-gray-200 rounded overflow-hidden">
            <table className="w-full text-sm">
              <thead className="bg-gray-50 text-xs text-gray-500 uppercase">
                <tr>
                  <th className="text-left font-medium px-3 py-2">
                    Checkpoint
                  </th>
                  <th className="text-right font-medium px-3 py-2">
                    Elapsed Time
                  </th>
                </tr>
              </thead>
              <tbody className="divide-y divide-gray-200 bg-white">
                {result.splits.map((split) => (
                  <tr
                    key={`${split.label}-${split.distanceKm}`}
                    className={
                      split.label === "Finish"
                        ? "bg-gray-50 font-semibold text-gray-900"
                        : "text-gray-700"
                    }
                  >
                    <td className="px-3 py-1.5">{split.label}</td>
                    <td className="px-3 py-1.5 text-right tabular-nums">
                      {split.formattedTime}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </>
      ) : (
        <div className="bg-gray-100 rounded p-4 text-sm text-gray-500 text-center">
          Enter a positive distance and target time or pace to calculate splits.
        </div>
      )}

      <button
        type="button"
        disabled={!result}
        onClick={handleApply}
        className="w-full rounded bg-red-500 px-4 py-2.5 text-sm font-semibold text-white transition-colors hover:bg-red-600 disabled:opacity-50 disabled:cursor-not-allowed hover:cursor-pointer"
      >
        Use Pace in Route Generator
      </button>
    </div>
  );
};

export default PaceCalculator;
