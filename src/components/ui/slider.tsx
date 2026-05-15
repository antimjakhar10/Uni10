import * as React from "react";
import { cn } from "@/lib/utils";

interface SliderProps {
  min?: number;
  max?: number;
  step?: number;
  value?: number[];
  onValueChange?: (value: number[]) => void;
  onValueCommit?: (value: number[]) => void;
  className?: string;
}

function Slider({
  min = 0,
  max = 100,
  step = 1,
  value = [0],
  onValueChange,
  onValueCommit,
  className,
}: SliderProps) {
  const [localValue, setLocalValue] = React.useState(value[0]);
  const [isDragging, setIsDragging] = React.useState(false);

  // Sync local value with prop when not dragging
  React.useEffect(() => {
    if (!isDragging) {
      setLocalValue(value[0]);
    }
  }, [value[0], isDragging]);

  const percentage = ((localValue - min) / (max - min)) * 100;

  const handleChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const newValue = Number(e.target.value);
    setLocalValue(newValue);
    onValueChange?.([newValue]);
  };

  const handleMouseDown = () => {
    setIsDragging(true);
  };

  const handleMouseUp = () => {
    setIsDragging(false);
    onValueCommit?.([localValue]);
  };

  const handleTouchStart = () => {
    setIsDragging(true);
  };

  const handleTouchEnd = () => {
    setIsDragging(false);
    onValueCommit?.([localValue]);
  };

  return (
    <div className={cn("relative w-full h-6 flex items-center", className)}>
      <input
        type="range"
        min={min}
        max={max}
        step={step}
        value={localValue}
        onChange={handleChange}
        onMouseDown={handleMouseDown}
        onMouseUp={handleMouseUp}
        onTouchStart={handleTouchStart}
        onTouchEnd={handleTouchEnd}
        className="w-full h-6 appearance-none bg-transparent cursor-pointer"
        style={{
          WebkitAppearance: "none",
        }}
      />
      {/* Custom track */}
      <div className="absolute w-full h-1.5 bg-gray-200 rounded-full pointer-events-none" />
      {/* Fill */}
      <div
        className="absolute h-1.5 bg-gray-900 rounded-full pointer-events-none"
        style={{ width: `${percentage}%` }}
      />
      {/* Thumb */}
      <div
        className="absolute w-5 h-5 bg-gray-900 rounded-full border-2 border-white shadow-lg pointer-events-none"
        style={{
          left: `${percentage}%`,
          transform: "translateX(-50%)",
        }}
      />
      <style>{`
        input[type="range"]::-webkit-slider-thumb {
          -webkit-appearance: none;
          appearance: none;
          width: 20px;
          height: 20px;
          border-radius: 50%;
          background: transparent;
          cursor: pointer;
        }
        input[type="range"]::-moz-range-thumb {
          width: 20px;
          height: 20px;
          border-radius: 50%;
          background: transparent;
          border: none;
          cursor: pointer;
        }
        input[type="range"]::-webkit-slider-runnable-track {
          background: transparent;
        }
        input[type="range"]::-moz-range-track {
          background: transparent;
        }
      `}</style>
    </div>
  );
}

Slider.displayName = "Slider";
export { Slider };