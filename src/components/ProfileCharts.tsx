import React, { useMemo, memo } from "react";
import {
  LineChart,
  Line,
  XAxis,
  YAxis,
  ResponsiveContainer,
  Tooltip,
} from "recharts";
import {
  DEFAULT_REALISM,
  FEET_PER_METER,
  KM_PER_MILE,
  SPORT_CONFIGS,
  calculateElevationGain,
  formatElevation,
  formatPaceMinPerKm,
  formatPaceOrSpeed,
  paceToSpeedKmh,
  type PacingStrategy,
  type RealismSettings,
  type SportType,
  type UnitSystem,
} from "../lib/activity";
import { simulateTrackPoints } from "../lib/trackSimulation";
import { haversineDistance } from "../lib/utils";

const CHART_EPOCH = new Date(0);

interface ProfileChartsProps {
  coords: [number, number][];
  pace: number;
  realism: RealismSettings;
  distanceTotal?: number;
  elevations: number[];
  units?: UnitSystem;
  sport?: SportType;
}

interface ElevationChartProps {
  coords: [number, number][];
  elevations: number[];
  units: UnitSystem;
}

interface PaceChartProps {
  coords: [number, number][];
  pace: number;
  paceVariability: number;
  pacingStrategy: PacingStrategy;
  elevationAdjustedPace: boolean;
  elevations: number[];
  units: UnitSystem;
  sport: SportType;
}

interface TooltipPayloadEntry {
  dataKey?: string | number;
  value?: number;
  color?: string;
}

interface CustomTooltipProps {
  active?: boolean;
  payload?: TooltipPayloadEntry[];
  label?: string | number;
  units: UnitSystem;
  sport: SportType;
}

const CustomTooltip: React.FC<CustomTooltipProps> = ({
  active,
  payload,
  label,
  units,
  sport,
}) => {
  if (!active || !payload || payload.length === 0) {
    return null;
  }

  const distUnit = units === "imperial" ? "mi" : "km";
  const elevUnit = units === "imperial" ? "ft" : "m";
  const isSpeedMetric = SPORT_CONFIGS[sport].metricKind === "speed";
  const speedUnit = units === "imperial" ? "mph" : "km/h";

  return (
    <div className="bg-white p-2 border rounded shadow-lg">
      <p className="text-sm font-medium">
        {`Distance: ${Number(label ?? 0).toFixed(2)} ${distUnit}`}
      </p>
      {payload.map((entry, index) => {
        const numericValue = Number(entry.value ?? 0);
        let formatted = "";

        if (entry.dataKey === "elevation") {
          formatted = `Elevation: ${Math.round(numericValue)} ${elevUnit}`;
        } else if (entry.dataKey === "speed") {
          formatted = `Speed: ${numericValue.toFixed(1)} ${speedUnit}`;
        } else {
          const paceMinPerKm =
            units === "imperial" ? numericValue / KM_PER_MILE : numericValue;
          formatted = isSpeedMetric
            ? `Speed: ${numericValue.toFixed(1)} ${speedUnit}`
            : `Pace: ${formatPaceMinPerKm(paceMinPerKm, units)}`;
        }

        return (
          <p key={index} className="text-sm" style={{ color: entry.color }}>
            {formatted}
          </p>
        );
      })}
    </div>
  );
};

function formatPaceTick(minutesPerUnit: number): string {
  const totalSec = Math.max(0, Math.round(minutesPerUnit * 60));
  const mins = Math.floor(totalSec / 60);
  const secs = totalSec % 60;
  return `${mins}:${String(secs).padStart(2, "0")}`;
}

const ElevationChart = memo<ElevationChartProps>(
  ({ coords, elevations, units }) => {
    const n = coords.length;
    const hasData = n >= 2 && elevations.length === n;
    const distUnit = units === "imperial" ? "mi" : "km";
    const elevUnit = units === "imperial" ? "ft" : "m";
    const distDivisor = units === "imperial" ? 1000 * KM_PER_MILE : 1000;
    const elevScale = units === "imperial" ? FEET_PER_METER : 1;

    const { elevationChartData, elevationGainMeters } = useMemo(() => {
      if (!hasData) {
        const previewDistTotal = units === "imperial" ? 5 / KM_PER_MILE : 5;
        const dummyData = Array.from({ length: 20 }, (_, i) => {
          const elevMeters =
            100 + Math.sin(i * 0.5) * 45 + Math.cos(i * 0.9) * 10;
          return {
            distance: (i * previewDistTotal) / 19,
            elevation: elevMeters * elevScale,
          };
        });
        return { elevationChartData: dummyData, elevationGainMeters: 125 };
      }

      let cumulativeMeters = 0;
      const data = coords.map((coord, i) => {
        if (i > 0) {
          cumulativeMeters += haversineDistance(coords[i - 1], coord);
        }
        return {
          distance: cumulativeMeters / distDivisor,
          elevation: elevations[i] * elevScale,
        };
      });

      return {
        elevationChartData: data,
        elevationGainMeters: calculateElevationGain(elevations),
      };
    }, [coords, elevations, hasData, units, distDivisor, elevScale]);

    return (
      <div style={{ height: "200px", width: "100%" }}>
        <div className="flex items-center justify-between">
          <h3 className="text-xl font-bold text-gray-700 mb-2">
            Elevation Profile
          </h3>
          <p className="text-sm text-gray-600 mb-2">
            Total Gain: {formatElevation(elevationGainMeters, units)}
          </p>
        </div>
        <ResponsiveContainer width="100%" height="100%">
          <LineChart data={elevationChartData}>
            <XAxis
              dataKey="distance"
              type="number"
              domain={["dataMin", "dataMax"]}
              tickFormatter={(val: number) => `${val.toFixed(1)} ${distUnit}`}
              axisLine={false}
              tickLine={false}
              tick={{ fill: "#666", fontSize: 12 }}
            />
            <YAxis
              tickFormatter={(value: number) => `${value.toFixed(0)} ${elevUnit}`}
              axisLine={false}
              tickLine={false}
              tick={{ fill: "#666", fontSize: 12 }}
            />
            <Tooltip
              labelFormatter={(val) => `${Number(val).toFixed(2)} ${distUnit}`}
              content={<CustomTooltip units={units} sport="running" />}
            />
            <Line
              type="monotone"
              dataKey="elevation"
              stroke="orange"
              strokeWidth={2}
              dot={false}
            />
          </LineChart>
        </ResponsiveContainer>
      </div>
    );
  }
);

const PaceChart = memo<PaceChartProps>(
  ({
    coords,
    pace,
    paceVariability,
    pacingStrategy,
    elevationAdjustedPace,
    elevations,
    units,
    sport,
  }) => {
    const n = coords.length;
    const hasData = n >= 2 && elevations.length === n;
    const isSpeedMetric = SPORT_CONFIGS[sport].metricKind === "speed";
    const distUnit = units === "imperial" ? "mi" : "km";
    const distDivisor = units === "imperial" ? 1000 * KM_PER_MILE : 1000;
    const dataKey = isSpeedMetric ? "speed" : "pace";

    const chartData = useMemo(() => {
      const toDisplayValue = (paceMinPerKm: number) => {
        if (isSpeedMetric) {
          const kmh = paceToSpeedKmh(paceMinPerKm);
          return units === "imperial" ? kmh / KM_PER_MILE : kmh;
        }
        return units === "imperial" ? paceMinPerKm * KM_PER_MILE : paceMinPerKm;
      };

      if (!hasData) {
        const previewDistTotal = units === "imperial" ? 5 / KM_PER_MILE : 5;
        return Array.from({ length: 20 }, (_, i) => {
          const samplePace =
            pace * (1 + Math.sin(i * 0.3) * 0.08 + Math.cos(i * 0.7) * 0.03);
          const value = toDisplayValue(samplePace);
          return {
            distance: (i * previewDistTotal) / 19,
            [dataKey]: value,
          };
        });
      }

      const simulated = simulateTrackPoints(
        coords,
        elevations,
        CHART_EPOCH,
        pace,
        sport,
        {
          ...DEFAULT_REALISM,
          paceVariability,
          pacingStrategy,
          elevationAdjustedPace,
          gpsJitterMeters: 0,
          includeHeartRate: false,
          includeCadence: false,
        }
      );

      return simulated.map((pt) => ({
        distance: pt.cumulativeDistanceMeters / distDivisor,
        [dataKey]: toDisplayValue(pt.paceMinPerKm),
      }));
    }, [
      coords,
      elevations,
      pace,
      paceVariability,
      pacingStrategy,
      elevationAdjustedPace,
      hasData,
      units,
      sport,
      isSpeedMetric,
      distDivisor,
      dataKey,
    ]);

    return (
      <div style={{ height: "200px", width: "100%" }} className="mb-8">
        <div className="flex items-center justify-between">
          <h3 className="text-xl font-bold text-gray-700 mb-2">
            {isSpeedMetric ? "Speed Profile" : "Pace Profile"}
          </h3>
          <p className="text-sm text-gray-600 mb-2">
            {isSpeedMetric ? "Average Speed" : "Average Pace"}:{" "}
            {formatPaceOrSpeed(pace, sport, units)}
          </p>
        </div>
        <ResponsiveContainer width="100%" height="100%">
          <LineChart data={chartData}>
            <XAxis
              dataKey="distance"
              type="number"
              domain={["dataMin", "dataMax"]}
              tickFormatter={(val: number) => `${val.toFixed(1)} ${distUnit}`}
              axisLine={false}
              tickLine={false}
              tick={{ fill: "#666", fontSize: 12 }}
            />
            <YAxis
              tickFormatter={(value: number) =>
                isSpeedMetric ? `${value.toFixed(1)}` : formatPaceTick(value)
              }
              axisLine={false}
              tickLine={false}
              tick={{ fill: "#666", fontSize: 12 }}
            />
            <Tooltip
              labelFormatter={(val) => `${Number(val).toFixed(2)} ${distUnit}`}
              content={<CustomTooltip units={units} sport={sport} />}
            />
            <Line
              type="monotone"
              dataKey={dataKey}
              stroke="orange"
              strokeWidth={2}
              dot={false}
            />
          </LineChart>
        </ResponsiveContainer>
      </div>
    );
  }
);

const ProfileCharts: React.FC<ProfileChartsProps> = ({
  coords,
  pace,
  realism,
  elevations,
  units = "metric",
  sport = "running",
}) => {
  const n = coords.length;
  const hasData = n >= 2 && elevations.length === n;

  return (
    <div className="w-full grid gap-6 p-4 bg-white">
      {!hasData && (
        <div className="bg-blue-50 border border-blue-200 rounded-lg p-3 mb-2">
          <p className="text-sm text-blue-700">
            Preview data shown below. Select points on the map to see real
            elevation and {SPORT_CONFIGS[sport].metricKind} data.
          </p>
        </div>
      )}

      <PaceChart
        coords={coords}
        pace={pace}
        paceVariability={realism.paceVariability}
        pacingStrategy={realism.pacingStrategy}
        elevationAdjustedPace={realism.elevationAdjustedPace}
        elevations={elevations}
        units={units}
        sport={sport}
      />

      <ElevationChart
        coords={coords}
        elevations={elevations}
        units={units}
      />
    </div>
  );
};

export default ProfileCharts;
