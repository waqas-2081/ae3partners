import { memo, useCallback, useEffect, useMemo, useRef, useState, startTransition } from 'react';
import { Link } from 'react-router-dom';
import Header from '../Home/components/Header';
import MobileSideMenu from '../Home/components/MobileSideMenu';
import SiteFooter from '../../components/SiteFooter/SiteFooter';
import { fetchProjectCategories, fetchProjects, getApiBaseUrl, resolvePlayableMedia } from '../../api/projectsApi';
import './ProjectsPage.css';

const GRID_BATCH_SIZE = 6;
const FALLBACK_FEATURED_VIDEO = `${process.env.PUBLIC_URL || ''}/assets/video/project.mp4`;
const GRID_INITIAL_COUNT = 6;

function projectCardKey(proj) {
  return proj.slug || String(proj.id);
}

function useScrollGridCount(total, resetKey) {
  const sentinelRef = useRef(null);
  const visibleRef = useRef(0);
  const [visibleCount, setVisibleCount] = useState(0);

  useEffect(() => {
    const initial = total ? Math.min(GRID_INITIAL_COUNT, total) : 0;
    visibleRef.current = initial;
    setVisibleCount(initial);
  }, [total, resetKey]);

  useEffect(() => {
    const node = sentinelRef.current;
    if (!node || !total || visibleCount >= total) return undefined;

    const io = new IntersectionObserver(
      ([entry]) => {
        if (!entry.isIntersecting) return;
        const current = visibleRef.current;
        if (current >= total) return;
        const next = Math.min(current + GRID_BATCH_SIZE, total);
        visibleRef.current = next;
        startTransition(() => setVisibleCount(next));
      },
      { rootMargin: '350px 0px', threshold: 0 }
    );

    io.observe(node);
    return () => io.disconnect();
  }, [total, visibleCount, resetKey]);

  return { visibleCount, sentinelRef };
}

function FeaturedWorkVideo({ media, label, pending = false }) {
  const videoRef = useRef(null);
  const [muted, setMuted] = useState(true);
  const [ready, setReady] = useState(false);

  useEffect(() => {
    setMuted(true);
    setReady(false);
  }, [media?.src]);

  useEffect(() => {
    if (!media?.src || media.kind !== 'file') return undefined;
    const video = videoRef.current;
    if (!video) return undefined;

    let cancelled = false;

    const revealAndPlay = () => {
      if (cancelled) return;
      try {
        if (video.currentTime > 0.05) video.currentTime = 0;
      } catch (_) {
        /* ignore */
      }
      setReady(true);
      video.muted = true;
      const playPromise = video.play();
      if (playPromise && typeof playPromise.catch === 'function') {
        playPromise.catch(() => {});
      }
    };

    const onLoadedData = () => revealAndPlay();
    const onError = () => {
      if (!cancelled) setReady(false);
    };

    video.addEventListener('loadeddata', onLoadedData);
    video.addEventListener('canplay', onLoadedData);
    video.addEventListener('error', onError);

    // Already buffered (e.g. bfcache) — reveal immediately without waiting for another event.
    if (video.readyState >= 2) {
      revealAndPlay();
    }

    return () => {
      cancelled = true;
      video.removeEventListener('loadeddata', onLoadedData);
      video.removeEventListener('canplay', onLoadedData);
      video.removeEventListener('error', onError);
      try {
        video.pause();
      } catch (_) {
        /* ignore */
      }
    };
  }, [media?.src, media?.kind]);

  const toggleSound = () => {
    const video = videoRef.current;
    if (!video) return;
    const nextMuted = !muted;
    video.muted = nextMuted;
    setMuted(nextMuted);
    if (!nextMuted) {
      video.play().catch(() => {});
    }
  };

  const showMedia = Boolean(media?.src) && !pending;

  return (
    <>
      <div className="pp-container pp-container--head">
        <div className="pp-featured-head pp-reveal">
          <div>
            <p className="pp-section-eyebrow">Spotlight</p>
            <h2 className="pp-section-title">Featured Work</h2>
            <p className="pp-section-sub">
              {label
                ? `Featured video for ${label}.`
                : 'Landmark work shaping communities, campuses, and infrastructure across California.'}
            </p>
          </div>
        </div>
      </div>

      <div
        className={`pp-featured-video pp-reveal pp-is-visible${!showMedia || (media?.kind === 'file' && !ready) ? ' is-loading' : ''}`}
      >
        {pending || !showMedia ? (
          <div className="pp-featured-video__placeholder" aria-hidden="true" />
        ) : media.kind === 'embed' ? (
          <iframe
            key={media.src}
            className="pp-featured-video__media pp-featured-video__embed is-ready"
            src={media.src}
            title={label ? `${label} video` : 'Featured project video'}
            allow="autoplay; fullscreen; picture-in-picture"
            allowFullScreen
          />
        ) : (
          <video
            key={media.src}
            ref={videoRef}
            className={`pp-featured-video__media${ready ? ' is-ready' : ' is-pending'}`}
            src={media.src}
            muted={muted}
            loop
            playsInline
            preload="auto"
            aria-label={label ? `${label} video` : 'Featured project video'}
          />
        )}
        {showMedia && media.kind === 'file' && ready ? (
          <button
            type="button"
            className={`pp-featured-video__sound${muted ? '' : ' is-on'}`}
            onClick={toggleSound}
            aria-label={muted ? 'Unmute video' : 'Mute video'}
            aria-pressed={!muted}
          >
            {muted ? (
              <svg viewBox="0 0 24 24" fill="none" aria-hidden="true">
                <path
                  d="M4 10v4h3.2L12 18V6L7.2 10H4z"
                  stroke="currentColor"
                  strokeWidth="1.7"
                  strokeLinejoin="round"
                />
                <path
                  d="M16.5 9.5 20 13m0-3.5-3.5 3.5"
                  stroke="currentColor"
                  strokeWidth="1.7"
                  strokeLinecap="round"
                />
              </svg>
            ) : (
              <svg viewBox="0 0 24 24" fill="none" aria-hidden="true">
                <path
                  d="M4 10v4h3.2L12 18V6L7.2 10H4z"
                  stroke="currentColor"
                  strokeWidth="1.7"
                  strokeLinejoin="round"
                />
                <path
                  d="M15.2 9.2a4.2 4.2 0 0 1 0 5.6M17.6 7a7 7 0 0 1 0 10"
                  stroke="currentColor"
                  strokeWidth="1.7"
                  strokeLinecap="round"
                />
              </svg>
            )}
            <span>{muted ? 'Sound' : 'Mute'}</span>
          </button>
        ) : null}
      </div>
    </>
  );
}

const ProjectCard = memo(function ProjectCard({ proj, badgeLabel }) {
  return (
    <article className="pp-project-card">
      <div className="pp-card-media">
        {proj.image ? (
          <img
            src={proj.image}
            alt=""
            loading="lazy"
            decoding="async"
            fetchPriority="low"
          />
        ) : (
          <div
            aria-hidden
            style={{
              width: '100%',
              height: '100%',
              minHeight: 220,
              background: '#e8eef5',
            }}
          />
        )}
        <span className="pp-card-badge">{badgeLabel}</span>
      </div>
      <div className="pp-card-body">
        <div className="pp-card-meta">
          <span>{proj.location || '—'}</span>
          <span>{proj.year || '—'}</span>
        </div>
        <h3 className="pp-card-title">{proj.title}</h3>
        <p className="pp-card-desc">{proj.excerpt || ''}</p>
        {proj.slug ? (
          <Link className="pp-card-link" to={`/projects/${proj.slug}`}>
            View project →
          </Link>
        ) : (
          <button type="button" className="pp-card-link" disabled>
            View project →
          </button>
        )}
      </div>
    </article>
  );
});

function ProjectTabsSkeleton() {
  return (
    <div className="pp-tabs pp-skel-tabs" aria-hidden="true">
      {Array.from({ length: 5 }).map((_, i) => (
        <span
          key={i}
          className="pp-skel pp-skel-tab"
          style={{ width: i === 0 ? 128 : 96 + (i % 3) * 12 }}
        />
      ))}
    </div>
  );
}

function ProjectGridSkeleton() {
  return (
    <div className="pp-project-grid" aria-hidden="true">
      {Array.from({ length: 6 }).map((_, i) => (
        <article key={i} className="pp-project-card pp-skel-card">
          <div className="pp-card-media pp-skel pp-skel-media" />
          <div className="pp-card-body">
            <div className="pp-card-meta">
              <span className="pp-skel pp-skel-chip" />
              <span className="pp-skel pp-skel-chip pp-skel-chip--sm" />
            </div>
            <span className="pp-skel pp-skel-card-title" />
            <span className="pp-skel pp-skel-card-desc" />
            <span className="pp-skel pp-skel-card-desc pp-skel-card-desc--short" />
            <span className="pp-skel pp-skel-link" />
          </div>
        </article>
      ))}
    </div>
  );
}

const AllProjectsSection = memo(function AllProjectsSection({
  listLoading,
  listError,
  projects,
  categories,
  activeTab,
  onTabChange,
}) {
  const projectTabs = useMemo(
    () => [
      { id: 'all', label: 'All Projects' },
      ...categories.map((cat) => ({
        id: cat.slug,
        label: cat.name,
      })),
    ],
    [categories]
  );

  const tabLabelMap = useMemo(() => {
    return new Map(projectTabs.map((tab) => [tab.id, tab.label]));
  }, [projectTabs]);

  const filteredProjects = useMemo(() => {
    if (activeTab === 'all') return projects;
    return projects.filter((p) => p.category === activeTab);
  }, [activeTab, projects]);

  const gridResetKey = `${activeTab}|${filteredProjects.length}|${filteredProjects[0]?.id ?? 0}`;
  const { visibleCount: visibleGridCount, sentinelRef: gridSentinelRef } = useScrollGridCount(
    filteredProjects.length,
    gridResetKey
  );

  const visibleGridItems = useMemo(() => {
    return filteredProjects.slice(0, visibleGridCount).map((proj) => ({
      key: projectCardKey(proj),
      proj,
      badgeLabel:
        activeTab === 'all'
          ? proj.category_label || tabLabelMap.get(proj.category) || 'Project'
          : tabLabelMap.get(proj.category) || proj.category,
    }));
  }, [activeTab, filteredProjects, tabLabelMap, visibleGridCount]);

  return (
          <section className="pp-section pp-all" id="pp-all">
            <div className="pp-container">
              <div className="pp-all-head pp-reveal">
                <div>
                  <h2 className="pp-section-title">All Projects</h2>
                </div>
              </div>

        {listLoading ? (
          <ProjectTabsSkeleton />
        ) : (
              <div className="pp-tabs pp-reveal" role="tablist" aria-label="Project categories">
            {projectTabs.map((tab) => (
                  <button
                    key={tab.id}
                    type="button"
                    role="tab"
                    aria-selected={activeTab === tab.id}
                    className={`pp-tab-btn ${activeTab === tab.id ? 'pp-is-active' : ''}`}
                onClick={() => onTabChange(tab.id)}
                  >
                    {tab.label}
                  </button>
                ))}
              </div>
        )}

        {listError ? (
          <p className="pp-reveal pp-is-visible" style={{ marginTop: '1.5rem', color: '#b42318' }}>
            Could not load projects. Make sure the API is running at{' '}
            {getApiBaseUrl()}.
          </p>
        ) : null}

        {!listLoading && !listError && filteredProjects.length === 0 ? (
          <p className="pp-reveal pp-is-visible" style={{ marginTop: '1.5rem' }}>
            No projects in this category yet.
          </p>
        ) : null}

        {listLoading ? (
          <ProjectGridSkeleton />
        ) : (
          <>
            <div className="pp-project-grid">
              {visibleGridItems.map(({ key, proj, badgeLabel }) => (
                <ProjectCard key={key} proj={proj} badgeLabel={badgeLabel} />
              ))}
                    </div>
            {visibleGridCount < filteredProjects.length ? (
              <div ref={gridSentinelRef} className="pp-grid-sentinel" aria-hidden="true" />
            ) : null}
          </>
                      )}
                    </div>
    </section>
  );
});

export default function Projects() {
  const [categories, setCategories] = useState([]);
  const [projects, setProjects] = useState([]);
  const [listLoading, setListLoading] = useState(true);
  const [listError, setListError] = useState(null);
  const [activeTab, setActiveTab] = useState('all');

  useEffect(() => {
    let cancelled = false;

    async function loadProjectsList() {
      setListLoading(true);
      setListError(null);
      try {
        const [cats, list] = await Promise.all([
          fetchProjectCategories(),
          fetchProjects(),
        ]);
        if (cancelled) return;
        setCategories(cats);
        setProjects(list);
      } catch (err) {
        if (cancelled) return;
        setCategories([]);
        setProjects([]);
        setListError(err?.message || 'Failed to load projects');
      } finally {
        if (!cancelled) setListLoading(false);
      }
    }

    loadProjectsList();
    return () => {
      cancelled = true;
    };
  }, []);

  useEffect(() => {
    if (activeTab === 'all') return;
    const exists = categories.some((c) => c.slug === activeTab);
    if (!exists) setActiveTab('all');
  }, [categories, activeTab]);

  const handleTabChange = useCallback((tabId) => {
    startTransition(() => setActiveTab(tabId));
  }, []);

  const featured = useMemo(() => {
    // Never play the static fallback while categories are still loading —
    // that was flashing Purissima (project.mp4) before the real Sizzle Reel.
    if (listLoading) {
      return { media: null, label: '', pending: true };
    }

    const fallback = { kind: 'file', src: FALLBACK_FEATURED_VIDEO, poster: '' };
    if (!categories.length) {
      return { media: fallback, label: '', pending: false };
    }

    const category =
      activeTab === 'all' ? categories[0] : categories.find((cat) => cat.slug === activeTab);
    if (!category) {
      return { media: fallback, label: '', pending: false };
    }

    const uploaded = resolvePlayableMedia(category.video, category.video_url);
    return {
      media: uploaded || fallback,
      label: uploaded ? category.name : '',
      pending: false,
    };
  }, [activeTab, categories, listLoading]);

  useEffect(() => {
    try {
      if ('scrollRestoration' in window.history) {
        window.history.scrollRestoration = 'manual';
      }
    } catch (_) {
      /* ignore */
    }
    try {
      window.scrollTo(0, 0);
    } catch (_) {
      /* ignore */
    }
  }, []);

  return (
    <>
      <Header />
      <MobileSideMenu />

      <div
        id="app-wrapper"
        className="projects-page studio-page pp-performance"
        aria-busy={listLoading}
      >
        <div id="app-content" className="studio-reveal-content">
          <section className="pp-section pp-featured" id="pp-featured">
            <FeaturedWorkVideo
              key={featured.media?.src || (featured.pending ? 'featured-loading' : 'featured-empty')}
              media={featured.media}
              label={featured.label}
              pending={featured.pending}
            />
          </section>

          <AllProjectsSection
            listLoading={listLoading}
            listError={listError}
            projects={projects}
            categories={categories}
            activeTab={activeTab}
            onTabChange={handleTabChange}
          />
        </div>

        <SiteFooter />
      </div>
    </>
  );
}
