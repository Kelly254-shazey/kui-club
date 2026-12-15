import { Link } from 'react-router-dom'
import { Download, Lock, Star } from 'lucide-react'
import type { Resource } from '@/data/types'
import { compactNumber } from '@/lib/format'

const TYPE_LABEL: Record<string, string> = {
  'Lecture Notes': 'PDF',
  'Past Paper': 'PDF',
  Tutorial: 'PDF',
  Practical: 'DOC',
  Journal: 'PDF',
  Video: 'MP4',
  Template: 'DOC',
}

export function ResourceCard({ resource, showStatus }: { resource: Resource; showStatus?: boolean }) {
  return (
    <Link to={`/resources/${resource.id}`} className="resource-card">
      <span className="sr-only">Open resource </span>
      <div className="resource-thumb">
        {TYPE_LABEL[resource.type] ?? 'PDF'}
        {resource.premium && (
          <span style={{ position: 'absolute', top: -6, right: -6 }} title="Premium resource">
            <span className="badge badge-gold" style={{ padding: '2px 5px' }}>
              <Lock size={9} />
            </span>
          </span>
        )}
      </div>
      <div className="resource-body">
        <div className="project-title-row">
          <h3 className="resource-title">{resource.title}</h3>
        </div>
        <div className="resource-meta">
          <span>{resource.courseCode}</span>
          <span>·</span>
          <span>{resource.year}</span>
          <span>·</span>
          <span>{resource.type}</span>
        </div>
        <div className="resource-tags">
          {resource.tags.slice(0, 3).map((tag) => (
            <span key={tag} className="tag">
              {tag}
            </span>
          ))}
        </div>
        <div className="resource-stats">
          <span className="inline-flex" style={{ gap: 3, color: 'var(--gold-300)' }}>
            <Star size={11} fill="currentColor" /> {resource.rating.toFixed(1)}
          </span>
          <span className="inline-flex" style={{ gap: 3 }}>
            <Download size={11} /> {compactNumber(resource.downloads)}
          </span>
          {showStatus && resource.status !== 'published' && (
            <span className={`badge ${resource.status === 'rejected' ? 'badge-danger' : 'badge-warning'}`}>
              {resource.status === 'in_review' ? 'In review' : resource.status}
            </span>
          )}
        </div>
      </div>
    </Link>
  )
}
