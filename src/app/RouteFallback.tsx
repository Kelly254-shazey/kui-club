import { Skeleton } from '@/components/ui/Feedback'

export function RouteFallback() {
  return (
    <div className="container page" aria-busy="true" aria-label="Loading page">
      <div style={{ display: 'grid', gap: 14 }}>
        <Skeleton style={{ width: 130, height: 16 }} />
        <Skeleton style={{ width: 'min(520px, 90%)', height: 42 }} />
        <Skeleton style={{ width: 'min(640px, 95%)', height: 16 }} />
        <Skeleton style={{ width: 'min(420px, 80%)', height: 16 }} />
      </div>
      <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fill, minmax(250px, 1fr))', gap: 16, marginTop: 30 }}>
        {Array.from({ length: 6 }).map((_, i) => (
          <Skeleton key={i} style={{ height: 200 }} />
        ))}
      </div>
      <span className="sr-only">Loading…</span>
    </div>
  )
}
