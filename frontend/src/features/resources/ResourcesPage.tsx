import { Link, useSearchParams } from 'react-router-dom'
import { useQuery } from '@tanstack/react-query'
import { ArrowRight, BookOpen, Filter, Sparkles, Upload } from 'lucide-react'
import { api } from '@/api'
import { PageHeader } from '@/components/ui/PageHeader'
import { ResourceCard } from '@/components/domain/ResourceCard'
import { Button } from '@/components/ui/Button'
import { SearchBox, Select } from '@/components/ui/Field'
import { Pagination } from '@/components/ui/Pagination'
import { EmptyState, ErrorState, Skeleton } from '@/components/ui/Feedback'
import { useAuth } from '@/auth/AuthContext'

const TYPES = ['All', 'Lecture Notes', 'Past Paper', 'Tutorial', 'Practical', 'Journal', 'Video', 'Template']
const YEARS = ['All years', 'Year 1', 'Year 2', 'Year 3', 'Year 4']
const COURSES = ['All courses', 'Computer Science', 'Information Technology', 'Software Engineering']

export default function ResourcesPage() {
  const [params, setParams] = useSearchParams()
  const { isAuthenticated } = useAuth()

  const q = params.get('q') ?? ''
  const type = params.get('type') ?? 'All'
  const year = params.get('year') ?? 'All years'
  const course = params.get('course') ?? 'All courses'
  const sort = params.get('sort') ?? 'recent'
  const page = Number(params.get('page') ?? '1')

  const update = (key: string, value: string) => {
    const next = new URLSearchParams(params)
    if (value === '' || value === 'All' || value === 'All years' || value === 'All courses' || value === 'recent') {
      next.delete(key)
    } else {
      next.set(key, value)
    }
    if (key !== 'page') next.delete('page')
    setParams(next, { replace: true })
  }

  const { data, isLoading, error, refetch } = useQuery({
    queryKey: ['resources', q, type, year, course, sort, page],
    queryFn: () =>
      api.resources.list({
        q,
        type,
        year,
        course,
        sort,
        page,
        pageSize: 6,
      }),
  })

  // Counts come from a facets call, not from the current page: the list is
  // paginated, so a page of six cannot tell you how many past papers exist.
  const { data: facets } = useQuery({
    queryKey: ['resources', 'facets'],
    queryFn: () => api.resources.facets(),
  })
  const counts = facets?.type ?? {}

  const activeFilters = [type !== 'All' && type, year !== 'All years' && year, course !== 'All courses' && course].filter(Boolean)

  return (
    <div className="container page">
      <PageHeader
        eyebrow="Domain A · Learning"
        title="Academic resources"
        description="Lecture notes, past papers, practicals and tutorials shared by Kibabii students and lecturers. Preview before you download."
        actions={
          isAuthenticated ? (
            <Button to="/resources/upload" icon={<Upload size={16} />}>
              Upload resource
            </Button>
          ) : (
            <Button to="/signup" icon={<Upload size={16} />}>
              Sign in to upload
            </Button>
          )
        }
      />

      <div className="browse-layout">
        <aside className="filters" aria-label="Filter resources">
          <div className="filter-group">
            <span className="filter-label">Resource type</span>
            {TYPES.map((item) => (
              <label key={item} className="filter-option" data-active={type === item}>
                <input
                  type="radio"
                  name="type"
                  checked={type === item}
                  onChange={() => update('type', item)}
                />
                {item}
                {item !== 'All' && <span className="filter-count">{counts[item] ?? 0}</span>}
              </label>
            ))}
          </div>

          <div className="filter-group">
            <span className="filter-label">Academic year</span>
            {YEARS.map((item) => (
              <label key={item} className="filter-option" data-active={year === item}>
                <input type="radio" name="year" checked={year === item} onChange={() => update('year', item)} />
                {item}
              </label>
            ))}
          </div>

          <div className="filter-group">
            <span className="filter-label">Course</span>
            {COURSES.map((item) => (
              <label key={item} className="filter-option" data-active={course === item}>
                <input type="radio" name="course" checked={course === item} onChange={() => update('course', item)} />
                {item}
              </label>
            ))}
          </div>

          {(activeFilters.length > 0 || q) && (
            <Button
              variant="outline"
              size="sm"
              block
              onClick={() => setParams(new URLSearchParams(), { replace: true })}
            >
              Clear all filters
            </Button>
          )}
        </aside>

        <div>
          <div className="browse-toolbar">
            <SearchBox value={q} onChange={(value) => update('q', value)} placeholder="Search title, unit or course…" id="resource-search" />
            <div style={{ minWidth: 170 }}>
              <Select value={sort} onChange={(e) => update('sort', e.target.value)} aria-label="Sort resources">
                <option value="recent">Most recent</option>
                <option value="popular">Most downloaded</option>
                <option value="rating">Highest rated</option>
              </Select>
            </div>
          </div>

          <h2 className="sr-only">Resources</h2>
          <div className="inline-flex" style={{ marginBottom: 14, justifyContent: 'space-between', width: '100%' }}>
            <span className="browse-count">
              {isLoading ? 'Loading resources…' : `Showing ${data?.items.length ?? 0} of ${data?.total ?? 0} resources`}
            </span>
            <Link to="/membership" className="inline-flex" style={{ fontSize: '0.84rem', color: 'var(--gold-300)' }}>
              <Sparkles size={12} /> Premium packs for members
            </Link>
          </div>

          {isLoading && (
            <div className="browse-grid" aria-busy="true">
              {Array.from({ length: 6 }).map((_, i) => (
                <Skeleton key={i} style={{ height: 118 }} />
              ))}
            </div>
          )}

          {error && !isLoading && (
            <ErrorState
              title="Could not load resources"
              message="The library did not respond. Check your connection and try again."
              onRetry={() => refetch()}
            />
          )}

          {data && data.items.length === 0 && (
            <EmptyState
              icon={<Filter size={24} />}
              title="No resources match those filters"
              message="Try a broader course or year, or clear the filters to see everything the club has shared."
              action={
                <Button variant="secondary" size="sm" onClick={() => setParams(new URLSearchParams(), { replace: true })}>
                  Clear filters
                </Button>
              }
            />
          )}

          {data && data.items.length > 0 && (
            <>
              <div className="browse-grid">
                {data.items.map((resource) => (
                  <ResourceCard key={resource.id} resource={resource} />
                ))}
              </div>
              <div className="browse-footer">
                <Pagination
                  page={data.page}
                  totalPages={data.totalPages}
                  onChange={(p) => update('page', String(p))}
                />
              </div>
            </>
          )}

          <div className="notice notice-info" style={{ marginTop: 24 }}>
            <BookOpen size={17} />
            <span>
              Every upload is checked by the club before it goes live. Trusted contributors and lecturers publish
              immediately with a verified badge.{' '}
              <Link to="/resources/upload" className="inline-flex" style={{ color: 'var(--accent-300)', fontWeight: 600 }}>
                Contribute notes <ArrowRight size={12} />
              </Link>
            </span>
          </div>
        </div>
      </div>
    </div>
  )
}
