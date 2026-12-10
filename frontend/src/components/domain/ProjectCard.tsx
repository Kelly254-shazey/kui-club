import { Link } from 'react-router-dom'
import { Eye, MessageSquare, Star } from 'lucide-react'
import type { Project } from '@/data/types'
import { compactNumber, timeAgo } from '@/lib/format'

export function ProjectCard({ project }: { project: Project }) {
  return (
    <Link to={`/projects/${project.id}`} className="project-card">
      <span className="sr-only">Open project </span>
      <div className="project-cover">
        <img src={project.cover} alt="" loading="lazy" width={640} height={380} />
        <span className="project-cover-badge">
          <span className="badge badge-neutral">{project.category}</span>
        </span>
      </div>
      <div className="project-body">
        <div className="project-title-row">
          <h3 className="project-title">{project.title}</h3>
          <span className="inline-flex" style={{ fontSize: '0.84rem', color: 'var(--gold-300)' }}>
            <Star size={12} fill="currentColor" /> {project.rating.toFixed(1)}
          </span>
        </div>
        <p className="project-tagline">{project.tagline}</p>
        <div className="project-tech">
          {project.technologies.slice(0, 4).map((tech) => (
            <span key={tech} className="tag">
              {tech}
            </span>
          ))}
        </div>
        <div className="project-foot">
          <span className="project-foot-item">
            <Eye size={12} /> {compactNumber(project.views)}
          </span>
          <span className="project-foot-item">
            <MessageSquare size={12} /> {project.comments.length}
          </span>
          <span style={{ marginLeft: 'auto' }}>{timeAgo(project.publishedAt)}</span>
        </div>
      </div>
    </Link>
  )
}
