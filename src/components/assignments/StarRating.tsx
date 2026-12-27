import { useState } from 'react';
import { Star, X } from 'lucide-react';
import { cn } from '../../lib/utils';

interface StarRatingProps {
  value: number | null | undefined;
  onChange?: (rating: number | null) => void;
  readonly?: boolean;
  disabled?: boolean;
  size?: 'sm' | 'md';
  showValue?: boolean;
  allowClear?: boolean;
}

/** Interactive or read-only 1-to-5 star student rating control. */
export function StarRating({
  value,
  onChange,
  readonly = false,
  disabled = false,
  size = 'md',
  showValue = false,
  allowClear = true,
}: StarRatingProps) {
  const [hovered, setHovered] = useState<number | null>(null);
  const current = value ?? 0;
  const displayValue = hovered ?? current;
  const interactive = !readonly && !disabled && !!onChange;
  const iconClass = size === 'sm' ? 'w-3.5 h-3.5' : 'w-5 h-5';

  const handleClick = (star: number) => {
    if (!interactive || !onChange) return;
    if (allowClear && current === star) {
      onChange(null);
      return;
    }
    onChange(star);
  };

  return (
    <div
      className="inline-flex items-center gap-1"
      onMouseLeave={() => interactive && setHovered(null)}
    >
      <div className="inline-flex items-center gap-0.5" role="group" aria-label="Rating out of 5">
        {[1, 2, 3, 4, 5].map((star) => {
          const filled = star <= displayValue;
          return (
            <button
              key={star}
              type="button"
              disabled={!interactive}
              onClick={() => handleClick(star)}
              onMouseEnter={() => interactive && setHovered(star)}
              title={
                interactive
                  ? current === star && allowClear
                    ? `Clear ${star} star rating`
                    : `Rate ${star} out of 5`
                  : `${current} out of 5`
              }
              className={cn(
                'p-0.5 rounded transition-transform focus-visible:outline-none focus-visible:ring-1 focus-visible:ring-ring',
                interactive
                  ? 'cursor-pointer hover:scale-110'
                  : 'cursor-default disabled:opacity-100',
                disabled && !readonly && 'opacity-50 cursor-not-allowed',
              )}
            >
              <Star
                className={cn(
                  iconClass,
                  'transition-colors',
                  filled
                    ? 'fill-amber-400 text-amber-500'
                    : 'fill-transparent text-muted-foreground/40',
                )}
              />
            </button>
          );
        })}
      </div>

      {showValue && (
        <span className="text-xs font-medium text-muted-foreground ml-1 tabular-nums">
          {value ? `${value}/5` : 'Unrated'}
        </span>
      )}

      {interactive && allowClear && current > 0 && (
        <button
          type="button"
          onClick={() => onChange?.(null)}
          title="Clear rating"
          className="ml-1 text-muted-foreground hover:text-foreground p-0.5 rounded transition-colors"
        >
          <X className="w-3.5 h-3.5" />
        </button>
      )}
    </div>
  );
}
