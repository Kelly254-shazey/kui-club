import { useState } from 'react'
import { Star } from 'lucide-react'
import { cn } from '@/lib/cn'

export function RatingStars({
  value,
  onChange,
  size = 18,
  readOnly,
  showValue,
}: {
  value: number
  onChange?: (value: number) => void
  size?: number
  readOnly?: boolean
  showValue?: boolean
}) {
  const [hover, setHover] = useState(0)
  const display = hover || value

  return (
    <span className="rating" role={readOnly ? 'img' : 'radiogroup'} aria-label={`Rated ${value} out of 5`}>
      {[1, 2, 3, 4, 5].map((n) => {
        const filled = n <= display
        const star = <Star size={size} strokeWidth={1.8} fill={filled ? 'currentColor' : 'none'} />
        if (readOnly || !onChange) {
          return (
            <span key={n} className="rating-star" data-filled={filled}>
              {star}
            </span>
          )
        }
        return (
          <button
            key={n}
            type="button"
            className={cn('rating-star')}
            data-filled={filled}
            onMouseEnter={() => setHover(n)}
            onMouseLeave={() => setHover(0)}
            onClick={() => onChange?.(n)}
            aria-label={`${n} star${n > 1 ? 's' : ''}`}
            aria-checked={n === value}
            role="radio"
          >
            {star}
          </button>
        )
      })}
      {showValue && (
        <span className="dim" style={{ fontSize: '0.78rem', marginLeft: 6 }}>
          {value.toFixed(1)}
        </span>
      )}
    </span>
  )
}
