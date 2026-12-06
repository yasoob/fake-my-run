import React, { useState } from "react";
import { Calendar } from "@/components/ui/calendar";
import { Slider } from "@/components/ui/slider";
import {
  Popover,
  PopoverContent,
  PopoverTrigger,
} from "@/components/ui/popover";
import { Button } from "@/components/ui/button";
import { CalendarIcon } from "lucide-react";
import { format } from "date-fns";
import distanceIcon from "../assets/distance.svg";
import durationIcon from "../assets/duration.svg";
import elevationIcon from "../assets/elevation.svg";
import paceIcon from "../assets/pace.svg";
import TermsDialog from "./TermsDialog";
import {
  SPORT_CONFIGS,
  formatDistance,
  formatDuration,
  formatElevation,
  formatPaceOrSpeed,
  type SportType,
  type UnitSystem,
} from "../lib/activity";
import type { ActivityDetails } from "../lib/gpx";

interface RunDetailsPanelProps {
  sport: SportType;
  units: UnitSystem;
  pointCount: number;
  pace: number;
  setPace: (v: number) => void;
  paceVariability: number;
  setPaceVariability: (v: number) => void;
  distance: number;
  duration: number;
  elevation: number;
  onDownload: (runDetails: ActivityDetails) => void;
}

const RunDetailsPanel: React.FC<RunDetailsPanelProps> = ({
  sport,
  units,
  pointCount,
  pace,
  setPace,
  paceVariability,
  setPaceVariability,
  distance,
  duration,
  elevation,
  onDownload,
}) => {
  const sportConfig = SPORT_CONFIGS[sport];
  const isSpeedMetric = sportConfig.metricKind === "speed";
  const canDownload = pointCount >= 2;

  const [date, setDate] = useState<Date>(new Date());
  const [isCalendarOpen, setIsCalendarOpen] = useState(false);
  const [runName, setRunName] = useState(sportConfig.defaultName);
  const [time, setTime] = useState("07:00");
  const [description, setDescription] = useState("");
  const [isTermsOpen, setIsTermsOpen] = useState(false);

  const handleDownload = () => {
    if (!canDownload) return;
    onDownload({
      name: runName,
      date,
      time,
      description,
    });
  };

  return (
    <>
      <h2 className="text-xl font-bold">Run Details</h2>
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
          <label className="block mb-1 font-medium">
            {isSpeedMetric ? "Speed" : "Pace"}
          </label>
          <p className="text-sm text-right">
            {formatPaceOrSpeed(pace, sport, units)}
          </p>
        </div>
        <Slider
          value={[pace]}
          onValueChange={(values) => setPace(values[0])}
          max={sportConfig.maxPaceMinPerKm}
          min={sportConfig.minPaceMinPerKm}
          step={0.1}
          className="w-full"
        />
      </div>
      <div>
        <div className="flex items-center justify-between mb-2">
          <label className="block mb-1 font-medium">Pace Variability</label>
          <p className="text-sm text-right">{paceVariability.toFixed(0)}%</p>
        </div>
        <Slider
          value={[paceVariability]}
          onValueChange={(values) => setPaceVariability(values[0])}
          max={50}
          min={0}
          step={1}
          className="w-full"
        />
      </div>
      <div>
        <label className="block mb-1 font-medium">Run Name</label>
        <input
          type="text"
          placeholder={sportConfig.defaultName}
          value={runName}
          onChange={(e) => setRunName(e.target.value)}
          className="border px-2 py-1 w-full rounded"
        />
      </div>
      <div>
        <label className="block mb-1 font-medium">Date</label>
        <Popover open={isCalendarOpen} onOpenChange={setIsCalendarOpen}>
          <PopoverTrigger asChild>
            <Button
              variant="outline"
              className="w-full justify-start text-left font-normal border px-2 py-1 rounded"
            >
              <CalendarIcon className="mr-2 h-4 w-4" />
              {date ? format(date, "PPP") : <span>Pick a date</span>}
            </Button>
          </PopoverTrigger>
          <PopoverContent className="w-auto p-0">
            <Calendar
              mode="single"
              selected={date}
              onSelect={(selectedDate) => {
                setDate(selectedDate || new Date());
                setIsCalendarOpen(false);
              }}
              autoFocus
            />
          </PopoverContent>
        </Popover>
      </div>
      <div>
        <label className="block mb-1 font-medium">Time</label>
        <input
          type="time"
          value={time}
          onChange={(e) => setTime(e.target.value)}
          className="border px-2 py-1 w-full rounded"
        />
      </div>
      <div>
        <label className="block mb-1 font-medium">Description</label>
        <textarea
          className="border px-2 py-1 w-full rounded"
          rows={3}
          placeholder="Great morning run through the park..."
          value={description}
          onChange={(e) => setDescription(e.target.value)}
        />
      </div>
      <div>
        <button
          type="button"
          disabled={!canDownload}
          className="w-full bg-red-500 text-white font-bold py-2 rounded hover:bg-red-600 hover:cursor-pointer disabled:opacity-50 disabled:hover:bg-red-500 disabled:cursor-not-allowed"
          onClick={handleDownload}
        >
          Download GPX file
        </button>
        {!canDownload && (
          <p className="text-xs text-gray-600 text-center mt-2">
            Click at least 2 points on the map to generate your GPX
          </p>
        )}
        <p className="text-xs text-gray-600 text-center mt-2">
          By clicking download you accept our{" "}
          <button
            type="button"
            onClick={() => setIsTermsOpen(true)}
            className="text-red-500 underline hover:text-red-600 hover:cursor-pointer"
          >
            T&C
          </button>
        </p>

        <TermsDialog open={isTermsOpen} onOpenChange={setIsTermsOpen} />
      </div>
    </>
  );
};

export default RunDetailsPanel;
