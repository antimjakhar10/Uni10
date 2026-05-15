import React, { useState } from 'react';
import { Star } from 'lucide-react';
import { cn } from '@/lib/utils';

interface RatingProps {
  value: number;
  onChange?: (value: number) => void;
  maxStars?: number;
  size?: number;
  readonly?: boolean;
}

export const Rating = ({ value, onChange, maxStars = 5, size = 6, readonly = false }: RatingProps) => {
  const [hoveredRating, setHoveredRating] = useState(0);

  return (
    <div className="flex items-center gap-1">
      {[...Array(maxStars)].map((_, index) => {
        const starValue = index + 1;
        return (
          <div
            key={starValue}
            className={cn("transition-colors focus:outline-none focus:ring-2 focus:ring-primary rounded", `h-${size} w-${size}`, {
              'cursor-pointer': !readonly,
              'cursor-default': readonly
            })}
            onClick={() => !readonly && onChange?.(starValue)}
            onMouseEnter={() => !readonly && setHoveredRating(starValue)}
            onMouseLeave={() => !readonly && setHoveredRating(0)}
          >
            <Star
              className={cn(
                `h-${size} w-${size}`,
                starValue <= (hoveredRating || value)
                  ? 'fill-green-500 text-green-500'
                  : 'fill-gray-200 text-gray-300'
              )}
            />
          </div>
        );
      })}
      {value > 0 && (
        <span className="text-sm font-medium text-muted-foreground ml-2">
          {value} out of {maxStars}
        </span>
      )}
    </div>
  );
};

