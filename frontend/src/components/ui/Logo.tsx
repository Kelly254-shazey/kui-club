import { cn } from '@/lib/cn'

/**
 * The club crest, exactly as supplied — the original artwork is used as-is
 * (deep teal field, emerald disc, gold braces). Nothing is redrawn or
 * recoloured, so the mark stays the one the club actually owns.
 * Source: uploads/WhatsApp Image 2026-11-24 at 4.38.20 PM.jpeg
 * Asset:  public/images/kui-crest.png (tight crop, 512×512)
 */
export function LogoMark({
  size = 40,
  className,
  decorative = false,
}: {
  size?: number
  className?: string
  /** Hide from assistive tech when adjacent text already names the club. */
  decorative?: boolean
}) {
  return (
    <img
      src="/images/kui-crest.png"
      width={size}
      height={size}
      alt={decorative ? '' : 'KUI Informatics Club crest'}
      {...(decorative ? { 'aria-hidden': 'true' as const } : {})}
      className={cn('brand-mark', className)}
      draggable={false}
    />
  )
}

export function Logo({
  size = 38,
  showText = true,
  subtitle = 'Informatics Club',
  className,
  textClass,
  decorative = false,
}: {
  size?: number
  showText?: boolean
  subtitle?: string
  className?: string
  textClass?: string
  decorative?: boolean
}) {
  return (
    <span className={cn('brand-lockup', className)}>
      <LogoMark size={size} decorative={decorative} />
      {showText && (
        <span className="brand-text" style={{ color: textClass }}>
          <span className="brand-name">KUI</span>
          <span className="brand-sub">{subtitle}</span>
        </span>
      )}
    </span>
  )
}
