import { useEffect, useRef, useState, type FormEvent } from 'react';
import {
  ArrowDownRight, ArrowRight, ArrowUpRight, Bell, BookOpen, CalendarDays, CheckCircle2,
  Clock, CloudUpload, Code2, Database, Download, FileText, GraduationCap, HardDrive, Lightbulb, Mail,
  MapPin, MessageSquare, Plus, Search, ShieldCheck, Star, UserRound, Users, X,
} from 'lucide-react';
import { Link, useNavigate } from 'react-router-dom';
import BrandLogo from './components/BrandLogo';
import { domainAApi, type ApiRecord, type KuiUser, type ResourceRecord } from './api/endpoints';
import { ApiError, apiPost } from './api/client';
import { toggleClubEventRegistration, useClubEvents } from './community/eventStore';
import { useAuth } from './context/AuthContext';
import { useProjectIdeas } from './domainA/projectIdeasStore';
import { addShowcaseComment, rateShowcaseProject, useShowcaseProjects, type LocalShowcaseProject } from './domainA/projectShowcaseStore';
import { useScrollDirection } from './useScrollDirection';

type PublicPage = 'home' | 'about' | 'resources' | 'events' | 'projects' | 'membership' | 'contact';
const publicResourceCategories = ['Lecture notes', 'Past papers', 'Journals', 'Tutorials', 'Practicals', 'Video tutorial'];
const publicPreviewVisitorId = `public-preview-visitor-${Math.random().toString(36).slice(2)}`;

const publicLinks: Array<{ to: string; label: string }> = [
  { to: '/', label: 'Home' },
  { to: '/about', label: 'About' },
  { to: '/resources', label: 'Resources' },
  { to: '/events', label: 'Events' },
  { to: '/projects', label: 'Projects' },
  { to: '/membership', label: 'Membership' },
  { to: '/contact', label: 'Contact' },
];
export default function PublicSite({ page }: { page: PublicPage }) {
  const { user } = useAuth();
  const navigate = useNavigate();
  const [menuOpen, setMenuOpen] = useState(false);
  const menuToggleRef = useRef<HTMLButtonElement>(null);
  const menuRef = useRef<HTMLElement>(null);
  const navHidden = useScrollDirection(!menuOpen);
  const [dark, setDark] = useState(() => localStorage.getItem('kui-theme') === 'dark');
  const [selectedLanguage, setSelectedLanguage] = useState<'en-US' | 'pt-BR'>(() => (
    localStorage.getItem('kui-language') === 'pt-BR' ? 'pt-BR' : 'en-US'
  ));
  const title = publicLinks.find((link) => link.to === `/${page === 'home' ? '' : page}`)?.label || 'KUI';

  useEffect(() => {
    localStorage.setItem('kui-theme', dark ? 'dark' : 'light');
  }, [dark]);

  useEffect(() => {
    if (!menuOpen) return;
    const previousOverflow = document.body.style.overflow;
    document.body.style.overflow = 'hidden';
    return () => { document.body.style.overflow = previousOverflow; };
  }, [menuOpen]);

  useEffect(() => {
    if (!menuOpen) return;
    const focusableItems = Array.from(
      menuRef.current?.querySelectorAll<HTMLElement>('a[href], button:not([disabled])') ?? [],
    );
    focusableItems[0]?.focus();

    const handleMenuKeys = (event: KeyboardEvent) => {
      if (event.key === 'Escape') {
        setMenuOpen(false);
        menuToggleRef.current?.focus();
        return;
      }
      if (event.key !== 'Tab' || focusableItems.length === 0) return;

      const firstItem = focusableItems[0];
      const lastItem = focusableItems[focusableItems.length - 1];
      if (event.shiftKey && document.activeElement === firstItem) {
        event.preventDefault();
        lastItem.focus();
      } else if (!event.shiftKey && document.activeElement === lastItem) {
        event.preventDefault();
        firstItem.focus();
      }
    };
    document.addEventListener('keydown', handleMenuKeys);
    return () => document.removeEventListener('keydown', handleMenuKeys);
  }, [menuOpen]);

  useEffect(() => {
    if (!menuOpen) return;
    const closeOnOutsideClick = (event: PointerEvent) => {
      const target = event.target as Node;
      if (!menuRef.current?.contains(target) && !menuToggleRef.current?.contains(target)) {
        setMenuOpen(false);
      }
    };
    document.addEventListener('pointerdown', closeOnOutsideClick);
    return () => document.removeEventListener('pointerdown', closeOnOutsideClick);
  }, [menuOpen]);

  useEffect(() => {
    const closeMenuOnWideScreen = () => {
      if (window.innerWidth > 1100) setMenuOpen(false);
    };
    window.addEventListener('resize', closeMenuOnWideScreen);
    return () => window.removeEventListener('resize', closeMenuOnWideScreen);
  }, []);

  return (
    <div className={`public-site ${page === 'home' ? 'public-home' : ''} ${page === 'events' ? 'public-events' : ''} ${dark ? 'public-dark' : ''}`}>
      <header className={`public-nav${navHidden ? ' public-nav-hidden' : ''}${menuOpen ? ' public-nav-open' : ''}`}>
        <Link className="public-brand" to="/" aria-label="KUI home">
          <BrandLogo className="public-logo-image" />
          <span><strong>KUI</strong><small>INFORMATICS CLUB</small></span>
        </Link>
        <button ref={menuToggleRef} className="public-menu-toggle" aria-label={menuOpen ? 'Close menu' : 'Open menu'} aria-expanded={menuOpen} aria-controls="public-main-nav" onClick={() => setMenuOpen((value) => !value)}>
          <span className="public-menu-grid" aria-hidden="true">
            {Array.from({ length: 9 }, (_, index) => <i key={index} />)}
          </span>
        </button>
        <nav ref={menuRef} id="public-main-nav" className={menuOpen ? 'public-links open' : 'public-links'} aria-label="Main navigation">
          <div className="public-menu-page-links">
            {publicLinks.map(({ to, label }) => <Link key={to} to={to} onClick={() => setMenuOpen(false)} className={`public-nav-link ${title === label ? 'current' : ''}`}>{label}</Link>)}
          </div>
          <div className="public-menu-actions">
            <Link className="public-login" to="/login" onClick={() => setMenuOpen(false)}>Log in</Link>
            <Link className="public-join" to="/register" onClick={() => setMenuOpen(false)}>Join the club <ArrowRight size={15} /></Link>
            <button className="public-theme-toggle" aria-label="Toggle color theme" onClick={() => { setDark((value) => !value); setMenuOpen(false); }}>{dark ? 'Light' : 'Dark'}</button>
          </div>
          <div className="public-menu-languages" role="group" aria-label="Choose language">
            <button type="button" className={selectedLanguage === 'en-US' ? 'selected' : ''} aria-label="Select English (United States)" aria-pressed={selectedLanguage === 'en-US'} onClick={() => { setSelectedLanguage('en-US'); localStorage.setItem('kui-language', 'en-US'); }}>🇺🇸</button>
            <button type="button" className={selectedLanguage === 'pt-BR' ? 'selected' : ''} aria-label="Select Portuguese (Brazil)" aria-pressed={selectedLanguage === 'pt-BR'} onClick={() => { setSelectedLanguage('pt-BR'); localStorage.setItem('kui-language', 'pt-BR'); }}>🇧🇷</button>
          </div>
        </nav>
      </header>

      <main>
        {page === 'home' && <HomePage />}
        {page === 'about' && <AboutPage />}
        {page === 'resources' && <PublicResourceCatalog />}
        {page === 'membership' && <MembershipPage />}
        {page === 'contact' && <ContactPage />}
        {(page === 'events' || page === 'projects') && (
          <CollectionPage page={page} user={user} />
        )}
      </main>
      <footer className="public-footer">
        <div className="public-footer-main">
          <Link className="public-brand" to="/" onClick={() => window.scrollTo(0, 0)}>
            <BrandLogo className="public-logo-image" />
            <span><strong>KUI</strong><small>INFORMATICS CLUB</small></span>
          </Link>
          <nav className="public-footer-links" aria-label="Footer navigation">
            {publicLinks.map(({ to, label }) => <Link key={to} to={to} onClick={() => window.scrollTo(0, 0)} aria-current={title === label ? 'page' : undefined}>{label}</Link>)}
          </nav>
          <p>Building an inclusive technology community at Kibabii University.</p>
          <div className="public-socials"><Link to="/contact" aria-label="Contact KUI" data-tooltip="Contact KUI"><Mail size={18} /></Link><Link to="/projects" aria-label="Explore club projects" data-tooltip="Explore club projects"><Code2 size={18} /></Link><Link to="/events" aria-label="Explore club events" data-tooltip="Explore club events"><CalendarDays size={18} /></Link></div>
        </div>
        <div className="public-footer-bottom"><span>© {new Date().getFullYear()} Kibabii University Informatics Club</span><span>Learn · Build · Share</span></div>
      </footer>
    </div>
  );
}

function HomePage() {
  return (
    <>
      <section className="reference-hero">
        <div className="reference-hero-copy">
          <div className="public-kicker"><span /> KIBABII UNIVERSITY · COMPUTING &amp; INFORMATICS</div>
          <h1>Where ideas<br />meet <em>possibility.</em></h1>
          <p>Learn together, build meaningful projects, and find your people in a community powered by curiosity and code.</p>
          <div className="public-hero-actions">
            <Link className="public-join public-join-large" to="/projects">Explore the platform <ArrowRight size={17} /></Link>
            <Link className="public-outline-link" to="/membership">Join the club <ArrowRight size={17} /></Link>
          </div>
          <div className="public-hero-proof"><div className="proof-avatars"><i>A</i><i>M</i><i>+</i></div><span>A space for every kind of builder.</span></div>
          <div className="public-hero-highlights" aria-label="What you can do at KUI">
            <span><CheckCircle2 size={15} />Learn together</span>
            <span><CheckCircle2 size={15} />Build real projects</span>
            <span><CheckCircle2 size={15} />Find your community</span>
          </div>
        </div>
      </section>
      <section className="reference-strip" aria-label="Club focus areas">
        <p>More than a club. A place to grow.</p>
        <div><b>Learn</b><span>Share knowledge and skills</span></div>
        <div><b>Build</b><span>Turn ideas into projects</span></div>
        <div><b>Connect</b><span>Find your community</span></div>
      </section>
      <section className="reference-section domain-ecosystem-preview">
        <div className="reference-section-heading">
          <div><span className="public-eyebrow">A · LEARNING &amp; PROJECT WORK</span><h2>One platform. Three connected ways to build.</h2></div>
          <p>Resources, projects and collaboration share trusted KUI services for files, ownership, reviews and notifications.</p>
        </div>
        <div className="domain-ecosystem-grid">
          <article><span><BookOpen size={19} /></span><small>01 · LEARN</small><h3>Academic resources</h3><p>Browse published notes, past papers, tutorials and practical links. Members can submit material for server-side validation and review.</p><Link to="/resources">Browse public resources <ArrowRight size={14} /></Link></article>
          <article><span><Code2 size={19} /></span><small>02 · SHOWCASE</small><h3>Student projects</h3><p>Project details link to screenshots, code and demos. Owners maintain listings while peers comment and rate.</p><Link to="/projects">Explore projects <ArrowRight size={14} /></Link></article>
          <article><span><Lightbulb size={19} /></span><small>03 · COLLABORATE</small><h3>Ideas into teams</h3><p>Share a problem, solution and skills needed. Owners review collaboration requests and the platform notifies participants.</p><Link to="/login">Sign in to collaborate <ArrowRight size={14} /></Link></article>
        </div>
        <div className="domain-ecosystem-pipeline" aria-label="Information flow">
          <span><ShieldCheck size={15} />KUI API validates access</span><ArrowRight size={14} />
          <span><Database size={15} />Database keeps records and storage keys</span><ArrowRight size={14} />
          <span><HardDrive size={15} />Private storage holds file bytes</span><ArrowRight size={14} />
          <span><Bell size={15} />Notifications follow decisions</span>
        </div>
      </section>
      <section className="reference-section" id="community">
        <div className="reference-section-heading">
          <div><span className="public-eyebrow">DISCOVER KUI</span><h2>Everything you need to grow.</h2></div>
          <p>From your first workshop to your next big idea, find people and opportunities to help you move forward.</p>
        </div>
        <div className="reference-feature-grid">
          <article><span><GraduationCap /></span><h3>Learn &amp; share</h3><p>Explore academic resources, practical learning and knowledge shared by fellow students.</p></article>
          <article><span><Code2 /></span><h3>Showcase projects</h3><p>Discover student work and find new ideas to take into your own projects.</p></article>
          <article><span><Users /></span><h3>Find your people</h3><p>Connect through discussions, coding groups, teams and club events.</p></article>
        </div>
      </section>
      <section className="reference-section reference-events-section">
        <div className="reference-section-heading reference-section-heading-inline">
          <div><span className="public-eyebrow">WHAT’S HAPPENING</span><h2>Coming up at KUI.</h2></div>
          <Link to="/events">All events <ArrowRight size={16} /></Link>
        </div>
        <div className="reference-event-grid">
          {[
            ['18','FEB','Workshop','Build Night: Ideas to Prototypes','18 Feb 2027 · 4:00–6:30 PM','Engineering Lab, Kibabii University','https://images.unsplash.com/photo-1517245386807-bb43f82c33c4?auto=format&fit=crop&w=700&q=85'],
            ['25','FEB','Learning','Modern Web Essentials','25 Feb 2027 · 2:00–4:00 PM','Computing Lab 2, Kibabii University','https://images.unsplash.com/photo-1522202176988-66273c2fd55f?auto=format&fit=crop&w=700&q=85'],
            ['12','MAR','Hackathon','KUI Community Hack Day','12 Mar 2027 · 9:00 AM','Multipurpose Hall, Kibabii University','https://images.unsplash.com/photo-1531482615713-2afd69097998?auto=format&fit=crop&w=700&q=85'],
          ].map(([day,month,category,title,time,place,image]) => (
            <article className="reference-event-card" key={title}>
              <div className="reference-event-image"><img src={image} alt="" /><span className="event-date"><b>{day}</b><small>{month}</small></span></div>
              <div className="reference-event-body"><span>{category}</span><h3>{title}</h3><p><Clock size={13} />{time}</p><p><MapPin size={13} />{place}</p><Link to="/events">View event <ArrowUpRight size={14} /></Link></div>
            </article>
          ))}
        </div>
      </section>
      <section className="reference-section reference-project-section">
        <div className="reference-section-heading reference-section-heading-inline">
          <div><span className="public-eyebrow">MADE BY STUDENTS</span><h2>Ideas in action.</h2></div>
          <Link to="/projects">Explore projects <ArrowRight size={16} /></Link>
        </div>
        <div className="reference-project-grid">
          {[
            ['CampusConnect','Web App','A student-built platform for discovering campus information and events.','https://images.unsplash.com/photo-1498050108023-c5249f4df085?auto=format&fit=crop&w=700&q=85'],
            ['FarmWise','Data & AI','An accessible agriculture tool helping growers make better decisions.','https://images.unsplash.com/photo-1454165804606-c3d57bc86b40?auto=format&fit=crop&w=700&q=85'],
            ['StudySpace','Mobile App','A collaborative study environment designed for student teams.','https://images.unsplash.com/photo-1516321318423-f06f85e504b3?auto=format&fit=crop&w=700&q=85'],
          ].map(([title,category,description,image]) => (
            <article className="reference-project-card" key={title}>
              <div className="reference-project-preview"><img src={image} alt="" /><span>{category}</span></div>
              <h3>{title}</h3><p>{description}</p><div><span>React</span><span>Community</span></div><Link to="/projects">View project <ArrowUpRight size={14} /></Link>
            </article>
          ))}
        </div>
      </section>
      <section className="reference-next"><div><span className="public-eyebrow">YOUR NEXT CHAPTER</span><h2>Ready when you are.</h2><p>Join a community that learns, builds and collaborates around a shared purpose.</p></div><Link className="public-join public-join-large" to="/membership">Explore membership <ArrowRight size={17} /></Link></section>
    </>
  );
}

function PublicResourceCatalog() {
  const [query, setQuery] = useState('');
  const [search, setSearch] = useState('');
  const [category, setCategory] = useState('all');
  const [sortOrder, setSortOrder] = useState<'newest' | 'oldest'>('newest');
  const [page, setPage] = useState(1);
  const [items, setItems] = useState<ResourceRecord[]>([]);
  const [hasNext, setHasNext] = useState(false);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [actionError, setActionError] = useState('');

  const visibleItems = items
    .filter((item) => category === 'all' || String(item.category || '').trim().toLowerCase() === category.toLowerCase())
    .sort((left, right) => {
      const leftDate = Date.parse(String(left.created_at || ''));
      const rightDate = Date.parse(String(right.created_at || ''));
      const leftTime = Number.isFinite(leftDate) ? leftDate : 0;
      const rightTime = Number.isFinite(rightDate) ? rightDate : 0;
      return sortOrder === 'newest' ? rightTime - leftTime : leftTime - rightTime;
    });

  useEffect(() => {
    let active = true;
    setLoading(true);
    setError('');
    domainAApi.resources.list(search, page)
      .then((response) => {
        if (!active) return;
        const nextItems = Array.isArray(response) ? response : response.results;
        setItems(nextItems.filter((item) => {
          const status = String(item.status || '').toLowerCase();
          return !status || ['published', 'approved', 'public', 'active'].includes(status);
        }));
        setHasNext(!Array.isArray(response) && Boolean(response.next));
      })
      .catch((caught: unknown) => {
        if (active) setError(caught instanceof ApiError ? caught.message : 'Unable to load public resources.');
      })
      .finally(() => {
        if (active) setLoading(false);
      });
    return () => { active = false; };
  }, [page, search]);

  const download = async (item: ResourceRecord) => {
    setActionError('');
    try {
      const downloadUrl = await domainAApi.resources.download(item.id);
      window.location.assign(downloadUrl);
    } catch (caught) {
      setActionError(caught instanceof Error ? caught.message : 'Unable to download this resource.');
    }
  };

  return <section className="public-resource-page">
    <div className="public-resource-content">
      <form className="public-resource-search" onSubmit={(event) => { event.preventDefault(); setPage(1); setSearch(query.trim()); }}>
        <label><Search size={16} /><input value={query} onChange={(event) => setQuery(event.target.value)} placeholder="Search notes, subjects, tutorials…" /></label>
        <select aria-label="Filter resources by category" value={category} onChange={(event) => { setCategory(event.target.value); setPage(1); }}>
          <option value="all">All categories</option>
          {publicResourceCategories.map((resourceCategory) => <option key={resourceCategory} value={resourceCategory}>{resourceCategory}</option>)}
        </select>
        <select aria-label="Sort resources" value={sortOrder} onChange={(event) => { setSortOrder(event.target.value === 'oldest' ? 'oldest' : 'newest'); setPage(1); }}>
          <option value="newest">Newest first</option>
          <option value="oldest">Oldest first</option>
        </select>
        <button className="public-join" type="submit">Search</button>
      </form>
      <aside className="public-resource-contribute">
        <div className="public-resource-contribute-copy">
          <span className="public-resource-contribute-icon"><CloudUpload size={22} /></span>
          <div>
            <span className="public-eyebrow">SHARE LEARNING MATERIAL</span>
            <h3>Have notes, tutorials, or practicals to share?</h3>
            <p>Members can upload lecture notes, past papers, journals, tutorials, practicals, video tutorials, or share an external learning link. Submissions are reviewed before publication.</p>
            <small>PDF, DOC/DOCX, PPT/PPTX, MP4, PNG, JPG/JPEG, WEBP · Maximum 25 MB</small>
          </div>
        </div>
        <Link to="/app/resources"><CloudUpload size={17} /> Upload learning material</Link>
      </aside>
      {actionError && <p className="public-resource-error" role="alert">{actionError}</p>}
      {error && <div className="public-empty"><BookOpen /><h2>Resources are temporarily unavailable.</h2><p>{error}</p></div>}
      {loading && <div className="public-empty"><p>Loading public resources from KUI…</p></div>}
      {!loading && !error && visibleItems.length === 0 && <div className="public-empty"><BookOpen /><h2>{items.length === 0 ? 'No public resources found.' : 'No resources match this category.'}</h2><p>Try another search or category, or upload learning material for review.</p><Link className="public-resource-empty-link" to="/app/resources"><CloudUpload size={15} /> Upload a resource</Link></div>}
      {!loading && !error && visibleItems.length > 0 && <div className="public-resource-grid">{visibleItems.map((item) => {
        const link = (() => {
          try {
            const parsed = new URL(String(item.external_url || ''));
            return parsed.protocol === 'https:' || parsed.protocol === 'http:' ? parsed.toString() : '';
          } catch { return ''; }
        })();
        const fileSize = formatResourceSize(item.file_size);
        const addedDate = formatResourceDate(item.created_at);
        return <article className="public-resource-card" key={item.id}>
          <div className="public-resource-card-top"><span><FileText size={17} /></span><small>{String(item.category || 'LEARNING RESOURCE')}</small><b>{String(item.status || 'Published')}</b></div>
          <h3>{String(item.title || item.name || 'Shared resource')}</h3>
          <p>{String(item.description || 'Learning material shared with the KUI community.')}</p>
          <div className="public-resource-meta">
            {item.course && <span><b>Course</b>{item.course}</span>}
            {item.file_name && <span><b>File</b>{item.file_name}</span>}
            {item.file_type && <span><b>Format</b>{item.file_type}</span>}
            {fileSize && <span><b>Size</b>{fileSize}</span>}
            {item.author && <span><b>Shared by</b>{item.author}</span>}
            {addedDate && <span><b>Added</b>{addedDate}</span>}
          </div>
          <div className="public-resource-actions">
            {item.file_name && <button className="public-resource-download" onClick={() => void download(item)}><Download size={14} />Secure download</button>}
            {link && <a href={link} target="_blank" rel="noreferrer">Open learning link <ArrowUpRight size={13} /></a>}
          </div>
        </article>;
      })}</div>}
      <div className="public-resource-pagination"><button disabled={page <= 1} onClick={() => setPage((value) => value - 1)}>Previous</button><span>Page {page}</span><button disabled={!hasNext} onClick={() => setPage((value) => value + 1)}>Next</button></div>
      <div className="public-resource-storage-note"><Database size={16} /><p><b>How files are handled:</b> the database stores searchable metadata and storage keys; uploaded bytes stay in object storage and are served through API-authorized links.</p></div>
    </div>
  </section>;
}

function formatResourceSize(bytes?: number) {
  if (!Number.isFinite(bytes) || !bytes || bytes < 0) return '';
  if (bytes < 1024 * 1024) return `${Math.max(1, Math.round(bytes / 1024))} KB`;
  return `${(bytes / (1024 * 1024)).toFixed(1)} MB`;
}

function formatResourceDate(value?: string) {
  if (!value) return '';
  const date = new Date(value);
  return Number.isNaN(date.getTime()) ? '' : date.toLocaleDateString(undefined, { year: 'numeric', month: 'short', day: 'numeric' });
}

function AboutPage() {
  return <section className="public-inner-page"><span className="public-eyebrow">WHO WE ARE</span><h1>A campus community<br />built around <span>possibility.</span></h1><p className="public-lead">Kibabii University Informatics Club brings together students interested in computing, creativity and technology for good.</p><div className="public-pillars"><article><span className="pillar-number">OUR PURPOSE</span><h3>Learn through doing</h3><p>Make space for hands-on learning, shared knowledge and real projects.</p></article><article><span className="pillar-number">OUR COMMUNITY</span><h3>Everyone can contribute</h3><p>Students of different disciplines and experience levels build side by side.</p></article><article><span className="pillar-number">OUR FUTURE</span><h3>Technology with impact</h3><p>Develop practical skills and create thoughtful solutions for our communities.</p></article></div><Link className="public-join public-join-large" to="/register">Find your place at KUI <ArrowRight size={17} /></Link></section>;
}

function MembershipPage() {
  return (
    <>
      <section className="membership-why">
        <div className="membership-title"><span className="public-eyebrow">WHY BECOME A MEMBER</span><h2>More than a club.<br />A place to grow.</h2><p>Membership brings your classroom learning, your interests and your next project into one community.</p></div>
        <div className="membership-benefit-grid">
          <article><span><GraduationCap /></span><h3>Learn beyond class</h3><p>Workshops, peer teaching and practical learning through every skill level.</p></article>
          <article><span><Users /></span><h3>Find your team</h3><p>Connect with others who share your interests and collaborate on real projects.</p></article>
          <article><span><CalendarDays /></span><h3>Get closer to events</h3><p>Join workshops, coding sessions and club challenges through the year.</p></article>
          <article><span><ArrowUpRight /></span><h3>Show what you can do</h3><p>Build a portfolio, present your work and make an impact in the community.</p></article>
        </div>
      </section>
      <section className="membership-options" id="membership-options">
        <div className="membership-options-heading"><div><span className="public-eyebrow">MEMBERSHIP OPTIONS</span><h2>Choose your way in.</h2><p>Simple options for where you are and where you want to go.</p></div><div><button className="membership-period active">Get connected</button><button className="membership-period">Full year</button></div></div>
        <div className="membership-plan-grid">
          {[
            ['Starter','A simple first step into the club','KES 500','Member community access','Club updates and opportunities','Club events overview','',false],
            ['Builder','For students ready to learn and collaborate','KES 900','Everything in Starter','Project and group access','Priority workshop interest','Most popular',true],
            ['Plus','Extra support for ambitious members','KES 1,400','Everything in Builder','Mentorship opportunities','Member recognition and extras','',false],
          ].map(([name,description,price,...rest]) => {
            const popular = rest[rest.length - 1] as unknown as boolean;
            const mostPopular = rest[rest.length - 2] as unknown as string;
            const features = rest.slice(0,3) as unknown as string[];
            return (
              <article className={`membership-plan ${popular ? 'popular' : ''}`} key={String(name)}>
                {popular && <span className="plan-popular">MOST POPULAR</span>}
                <span className="plan-category">{String(name).toUpperCase() === 'STARTER' ? 'GET CONNECTED' : String(name).toUpperCase() === 'BUILDER' ? 'MOST MEMBERSHIPS' : 'GO FURTHER'}</span>
                <h3>{String(name)}</h3><p>{String(description)}</p><div className="plan-price"><small>KES</small><b>{String(price).replace('KES ','')}</b><span>per member · active period</span></div>
                <ul>{features.map((feature) => <li key={feature}><CheckCircle2 size={13} />{String(feature)}</li>)}</ul>
                <Link className={popular ? 'plan-button popular-button' : 'plan-button'} to="/register">Choose {String(name)} <ArrowRight size={15} /></Link>
              </article>
            );
          })}
        </div>
        <p className="membership-disclaimer">Prices and payment confirmation are verified through the KUI backend. Membership benefits are activated only after a successful payment check.</p>
      </section>
      <section className="membership-next">
        <div><span className="public-eyebrow">WHO CAN JOIN</span><h2>A community for<br />curious minds.</h2><p>KUI membership is open to Kibabii University students interested in computing and technology.</p><div><b><UserRound /> Students at Kibabii University</b><b><Code2 /> Other interested students</b><b><CheckCircle2 /> Verified members</b></div></div>
        <div className="membership-next-steps"><span className="public-eyebrow">HOW JOINING WORKS</span><h2>Three steps to<br />your next chapter.</h2><ol><li><b>Register with your official platform details</b><p>Create an account using your Kibabii University email.</p></li><li><b>Choose a plan and proceed to payment</b><p>Select the membership option that fits your interests.</p></li><li><b>Complete checkout and wait for confirmation</b><p>Premium access activates only after server verification.</p></li></ol><Link to="/register">When joining hands-on <ArrowRight size={15} /></Link></div>
      </section>
      <section className="membership-final-cta"><div><span className="public-eyebrow">YOUR NEXT STEP</span><h2>Ready when you are.</h2><p>Select a plan, find new skills and continue learning with the club.</p></div><div><p><b>CHECKOUT HANDLED THROUGH</b><br />the KUI platform</p><strong><Link to="/register">Choose a plan <ArrowRight size={15} /></Link></strong></div></section>
    </>
  );
}

function CollectionPage({ page, user }: { page: 'events' | 'projects'; user: KuiUser | null }) {
  const [filter, setFilter] = useState(page === 'events' ? 'All events' : 'All projects');
  const [query, setQuery] = useState('');
  const navigate = useNavigate();
  const events = useClubEvents();
  const projectIdeas = useProjectIdeas();
  const showcaseProjects = useShowcaseProjects();
  const searchTerms = query.trim().toLowerCase().split(/\s+/).filter(Boolean);
  const filteredProjects = projectIdeas.filter((idea) => {
    const searchableText = `${idea.title} ${idea.problem} ${idea.solution} ${idea.skills.join(' ')} ${idea.ownerName}`.toLowerCase();
    return searchTerms.every((term) => searchableText.includes(term));
  });
  const filteredShowcaseProjects = showcaseProjects.filter((project) => {
    const searchableText = `${project.title} ${project.description} ${project.technologies.join(' ')} ${project.ownerName}`.toLowerCase();
    return searchTerms.every((term) => searchableText.includes(term));
  });
  const handleEventRegistration = (eventId: string) => {
    if (!user) {
      navigate('/register', { state: { registerEventId: eventId } });
      return;
    }
    toggleClubEventRegistration(eventId);
  };

  if (page === 'projects') {
    return (
      <section className="project-public-page">
        <div className="project-search-toolbar"><div className="project-search-control"><Search size={15} /><input aria-label="Search projects and ideas" value={query} onChange={(event) => setQuery(event.target.value)} placeholder="Search projects, ideas or skills…" />{query && <button type="button" aria-label="Clear project search" onClick={() => setQuery('')}><X size={14} /></button>}</div></div>
        <div className="project-gallery">
          <div className="project-gallery-heading"><div><span className="public-eyebrow">PROJECT SHOWCASE</span><h2>Published student projects</h2><p>Project previews, technologies and working code or demo links.</p></div><span>{filteredShowcaseProjects.length} projects</span></div>
          {filteredShowcaseProjects.length ? <div className="project-card-grid">{filteredShowcaseProjects.map((project) => <PublicShowcaseCard key={project.id} project={project} />)}</div> : <div className="project-empty-state">No projects match your search.</div>}
        </div>
        <div className="project-gallery project-ideas-gallery">
          <div className="project-gallery-heading"><div><span className="public-eyebrow">PROJECT IDEAS &amp; COLLABORATION</span><h2>Projects to build together</h2><p>Problems, proposed solutions and the skills needed to bring them to life.</p></div><span>{filteredProjects.length} ideas</span></div>
          {filteredProjects.length ? <div className="project-card-grid">{filteredProjects.map((idea) => (
            <article className="project-public-card idea-public-card" key={idea.id}><div className="project-card-body"><div><span>OPEN IDEA</span><small>By {idea.ownerName}</small></div><h3>{idea.title}</h3><p><b>Problem:</b> {idea.problem}</p><p><b>Proposed solution:</b> {idea.solution}</p><div className="project-card-tags">{idea.skills.map((skill) => <span key={skill}>{skill}</span>)}</div><Link to="/app/ideas">Explore collaboration <ArrowUpRight size={14} /></Link></div></article>
          ))}</div> : <div className="project-empty-state">No ideas match your search. Try another term.</div>}
        </div>
      </section>
    );
  }

  const eventChips = ['All events','Hackathons','Seminars','Talks','Workshops','Coding nights','Meetups','Indoor','Outdoor','Upcoming'];
  const filteredEvents = events.filter((event) => {
    const searchText = `${event.title} ${event.description} ${event.category} ${event.format} ${event.location}`.toLowerCase();
    const matchesSearch = searchText.includes(query.trim().toLowerCase());
    const normalizedFilter = filter.toLowerCase().replace(/s$/, '');
    const matchesFilter = filter === 'All events'
      || (filter === 'Upcoming'
        ? event.status !== 'Cancelled' && new Date(`${event.date}T${event.time || '23:59'}:00`).getTime() >= Date.now()
        : filter === 'Indoor' || filter === 'Outdoor'
          ? event.format === filter
          : event.category.toLowerCase() === normalizedFilter);
    return matchesSearch && matchesFilter;
  });
  return (
    <section className="event-public-page">
      <header className="event-public-intro">
        <span className="event-intro-eyebrow">FEATURED EVENTS</span>
        <h1>Discover Your Next<br /><em>Learning Adventure</em></h1>
        <p>Find hands-on workshops, inspiring talks and opportunities to build with the KUI community.</p>
        <span className="event-intro-rule" aria-hidden="true" />
      </header>
      <div className="event-explore">
        <div className="event-explore-heading">
          <div><span className="public-eyebrow">THE EVENT LINEUP</span><h2>Explore what’s happening</h2><p>Find your next opportunity to learn, collaborate and meet the community.</p></div>
          <div className="event-search-control"><Search size={14} /><input aria-label="Search events" value={query} onChange={(event) => setQuery(event.target.value)} placeholder="Search events, topics, places…" />{query && <button className="event-search-clear" type="button" aria-label="Clear event search" onClick={() => setQuery('')}><X size={14} /></button>}</div>
        </div>
        <div className="event-filter-row"><span>Showing {filteredEvents.length} events</span><div>{eventChips.map((chip) => <button key={chip} type="button" className={filter === chip ? 'active' : ''} aria-pressed={filter === chip} onClick={() => setFilter(chip)}>{chip}</button>)}</div></div>
        {filteredEvents.length ? <div className="event-card-grid">{filteredEvents.map((event) => {
          const date = new Date(`${event.date}T00:00:00`);
          const dateParts = [new Intl.DateTimeFormat('en', { day: '2-digit' }).format(date), new Intl.DateTimeFormat('en', { month: 'short' }).format(date).toUpperCase()];
          const imageId = event.category === 'Hackathon' ? '1517245386807-bb43f82c33c4' : event.category === 'Talk' || event.category === 'Seminar' ? '1521737604893-d14cc237f11d' : event.format === 'Outdoor' ? '1531482615713-2afd69097998' : '1522202176988-66273c2fd55f';
          return <article className="event-public-card" data-category={event.category} data-status={event.status} key={event.id}><div className="event-public-image"><img src={`https://images.unsplash.com/photo-${imageId}?auto=format&fit=crop&w=1000&q=85`} alt="" /><span className="event-date-card"><b>{dateParts[0]}</b><small>{dateParts[1]}</small></span></div><div className="event-public-body"><div><span>{event.category}</span><small>{event.status}</small></div><h3>{event.title}</h3><p>{event.description}</p><div><p><Clock size={14} />{event.time}</p><p><MapPin size={14} />{event.format} · {event.location}</p></div><div className="event-public-register"><small>{event.registrations} registered</small><button className={`event-register-button${event.registered ? ' is-registered' : ''}`} onClick={() => handleEventRegistration(event.id)} disabled={event.status === 'Cancelled' && !event.registered}>{event.status === 'Cancelled' && !event.registered ? 'Cancelled' : event.registered ? 'Cancel registration' : 'Register'} <ArrowRight size={14} /></button></div></div></article>;
        })}</div> : <div className="event-empty-state">No events match these filters. Try another category or search.</div>}
      </div>
    </section>
  );
}

function PublicShowcaseCard({ project }: { project: LocalShowcaseProject }) {
  const [commentsOpen, setCommentsOpen] = useState(false);
  const [comment, setComment] = useState('');
  const [commentError, setCommentError] = useState('');
  const visitorId = publicPreviewVisitorId;
  const ratingValues = Object.values(project.ratings);
  const average = ratingValues.length ? ratingValues.reduce((sum, value) => sum + value, 0) / ratingValues.length : 0;
  const currentRating = project.ratings[visitorId] || 0;
  const submitComment = (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    const body = comment.trim();
    if (!body) {
      setCommentError('Write a comment before posting.');
      return;
    }
    addShowcaseComment(project.id, 'Visitor', body);
    setComment('');
    setCommentError('');
  };
  return <article className="project-public-card showcase-public-card">
    {project.screenshotUrl ? <img className="showcase-public-image" src={project.screenshotUrl} alt={`${project.title} preview`} /> : <div className="showcase-public-placeholder" aria-label={`${project.title} preview`}><Code2 size={26} /><span>Project preview</span></div>}
    <div className="project-card-body">
      <div><span>PROJECT</span><small>By {project.ownerName}</small></div>
      <h3>{project.title}</h3><p>{project.description}</p>
      <div className="project-card-tags">{project.technologies.map((technology) => <span key={technology}>{technology}</span>)}</div>
      <div className="showcase-public-links">
        {project.codeUrl && <a href={project.codeUrl} target="_blank" rel="noreferrer"><Code2 size={13} />Code</a>}
        {project.demoUrl && <a href={project.demoUrl} target="_blank" rel="noreferrer"><ArrowUpRight size={13} />Live demo</a>}
        {!project.codeUrl && !project.demoUrl && <small>Code and demo links not added yet.</small>}
      </div>
      <div className="showcase-public-rating"><span><Star size={14} fill="currentColor" />{average.toFixed(1)} ({ratingValues.length})</span><div aria-label="Rate project from one to five stars">{[1, 2, 3, 4, 5].map((value) => <button key={value} type="button" aria-label={`Rate ${value} out of 5`} aria-pressed={currentRating === value} onClick={() => rateShowcaseProject(project.id, visitorId, value)}><Star size={14} fill={value <= currentRating ? 'currentColor' : 'none'} /></button>)}</div></div>
      <button className="showcase-comments-toggle" type="button" onClick={() => setCommentsOpen((open) => !open)}><MessageSquare size={13} />{commentsOpen ? 'Hide comments' : `Comments (${project.comments.length})`}</button>
      {commentsOpen && <div className="showcase-public-comments">{project.comments.map((item) => <p key={item.id}><b>{item.author}</b>{item.body}</p>)}<form onSubmit={submitComment}><label htmlFor={`public-comment-${project.id}`}>Add a comment</label><textarea id={`public-comment-${project.id}`} value={comment} onChange={(event) => { setComment(event.target.value); setCommentError(''); }} required maxLength={1500} rows={2} />{commentError && <small className="project-comment-error" role="alert">{commentError}</small>}<button className="showcase-comment-submit">Post comment</button></form></div>}
    </div>
  </article>;
}

function ContactPage() {
  const [name, setName] = useState('');
  const [email, setEmail] = useState('');
  const [message, setMessage] = useState('');
  const [status, setStatus] = useState('');
  const [sending, setSending] = useState(false);
  const submit = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    setSending(true);
    setStatus('');
    try {
      await apiPost('/contact/', { name, email, message });
      setStatus('Thanks — your message has been sent to the club.');
      setName(''); setEmail(''); setMessage('');
    } catch (error) {
      setStatus(error instanceof ApiError ? error.message : 'Unable to send your message. Please try again.');
    } finally { setSending(false); }
  };
  return <section className="public-inner-page contact-page">  <div><span className="public-eyebrow">SAY HELLO</span><h1>Let’s start a <span>conversation.</span></h1><p className="public-lead">Have a question, a project idea or want to work with the club? We’d love to hear from you.</p><div className="contact-mail"><Mail /> Kibabii University Informatics Club</div></div><form className="public-contact-form" onSubmit={submit}><label>Your name<input value={name} onChange={(event) => setName(event.target.value)} required /></label><label>Email address<input type="email" value={email} onChange={(event) => setEmail(event.target.value)} required /></label><label>How can we help?<textarea rows={5} value={message} onChange={(event) => setMessage(event.target.value)} required /></label><button className="public-join public-join-large" disabled={sending}>{sending ? 'Sending…' : 'Send message'} <ArrowRight size={17} /></button>{status && <p className="contact-status" role="status">{status}</p>}</form></section>;
}
