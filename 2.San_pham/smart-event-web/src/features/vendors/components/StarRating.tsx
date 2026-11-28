import { Star, StarHalf } from 'lucide-react'
import { starFills } from '../lib'

/** Rating as five stars (filled / half / empty) with the numeric value for assistive tech. */
export function StarRating({ rating }: { rating: number }) {
  return (
    <span className="inline-flex items-center gap-0.5" role="img" aria-label={`${rating.toFixed(1)} trên 5 sao`}>
      {starFills(rating).map((fill, i) => (
        <span key={i} data-fill={fill} className="relative inline-flex size-4">
          <Star className={fill === 'full' ? 'size-4 fill-amber-400 text-amber-400' : 'size-4 text-slate-300'} aria-hidden />
          {fill === 'half' && <StarHalf className="absolute inset-0 size-4 fill-amber-400 text-amber-400" aria-hidden />}
        </span>
      ))}
    </span>
  )
}
