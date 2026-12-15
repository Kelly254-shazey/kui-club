import { cn } from '@/lib/cn'
import { initials } from '@/lib/format'

/* One tone per person, all drawn from the crest palette. Each pair is a fill
   plus the ink that stays readable on its lightest stop (≥ 4.9:1). */
const TONES: Record<string, { bg: string; fg: string }> = {
  mint: { bg: 'linear-gradient(135deg, #3FE5B2, #17C493)', fg: '#062A33' },
  gold: { bg: 'linear-gradient(135deg, #F5C340, #E3B140)', fg: '#241503' },
  blue: { bg: 'linear-gradient(135deg, #24488C, #172D5E)', fg: '#FFFFFF' },
  purple: { bg: 'linear-gradient(135deg, #6E4FE0, #4B2FB8)', fg: '#FFFFFF' },
  rose: { bg: 'linear-gradient(135deg, #C23F6B, #93264C)', fg: '#FFFFFF' },
  cyan: { bg: 'linear-gradient(135deg, #6FE0E8, #2E9AAB)', fg: '#04222B' },
}

interface AvatarProps {
  name: string
  size?: 'sm' | 'md' | 'lg' | 'xl'
  tone?: string
  online?: boolean
  className?: string
}

export function Avatar({ name, size = 'md', tone = 'mint', online, className }: AvatarProps) {
  return (
    <span
      className={cn('avatar', size !== 'md' && `avatar-${size}`, online && 'avatar-online', className)}
      style={{ background: (TONES[tone] ?? TONES.mint).bg, color: (TONES[tone] ?? TONES.mint).fg }}
      title={name}
    >
      {initials(name)}
    </span>
  )
}

export function AvatarStack({ people, max = 4 }: { people: { name: string; tone: string }[]; max?: number }) {
  const shown = people.slice(0, max)
  const rest = people.length - shown.length
  return (
    <span className="avatar-stack">
      {shown.map((p) => (
        <Avatar key={p.name} name={p.name} size="sm" tone={p.tone} />
      ))}
      {rest > 0 && <span className="avatar avatar-sm">+{rest}</span>}
    </span>
  )
}
