import { useCallback, useEffect, useState } from 'react';
import { Link, useLocation, useSearchParams } from 'react-router';
import { Heart, MessageSquare, PenSquare, User } from 'lucide-react';
import Button from '../components/ui/Button.jsx';
import { useAuth } from '../hooks/useAuth.js';
import {
  COMMUNITY_SORT_OPTIONS,
  createCommunityPost,
  fetchCommunityPosts,
} from '../services/communityService.js';
import { fetchDistrictOptions } from '../services/sellerService.js';
import { formatOrderDate } from '../services/orderService.js';
import './CommunityPage.css';

const PAGE_SIZE = 10;

export default function CommunityPage() {
  const location = useLocation();
  const [searchParams, setSearchParams] = useSearchParams();
  const { isAuthenticated, isLoading: isAuthLoading, user } = useAuth();

  const urlQuery = searchParams.get('q') || '';
  const urlDistrictId = searchParams.get('district_id') || '';
  const urlSort = searchParams.get('sort') || 'newest';
  const rawPage = Number.parseInt(searchParams.get('page') || '1', 10);
  const currentPage = Number.isFinite(rawPage) && rawPage > 0 ? rawPage : 1;

  const [searchInput, setSearchInput] = useState(urlQuery);
  const [districts, setDistricts] = useState([]);
  const [posts, setPosts] = useState([]);
  const [pagination, setPagination] = useState({
    total: 0,
    limit: PAGE_SIZE,
    offset: 0,
  });

  const [status, setStatus] = useState('loading');
  const [errorMessage, setErrorMessage] = useState('');
  const [reloadKey, setReloadKey] = useState(0);

  const [showComposer, setShowComposer] = useState(false);
  const [postTitle, setPostTitle] = useState('');
  const [postContent, setPostContent] = useState('');
  const [selectedDistrictIds, setSelectedDistrictIds] = useState([]);
  const [composeError, setComposeError] = useState('');
  const [composeSuccess, setComposeSuccess] = useState('');
  const [isCreating, setIsCreating] = useState(false);

  useEffect(() => {
    setSearchInput(urlQuery);
  }, [urlQuery]);

  useEffect(() => {
    const controller = new AbortController();
    fetchDistrictOptions({ signal: controller.signal })
      .then((rows) => {
        if (!controller.signal.aborted) setDistricts(rows);
      })
      .catch(() => {});
    return () => controller.abort();
  }, []);

  const updateParams = useCallback(
    (updates) => {
      const next = new URLSearchParams(searchParams);
      for (const [key, value] of Object.entries(updates)) {
        if (value === null || value === undefined || value === '') {
          next.delete(key);
        } else {
          next.set(key, String(value));
        }
      }
      setSearchParams(next);
    },
    [searchParams, setSearchParams]
  );

  useEffect(() => {
    const controller = new AbortController();
    const offset = (currentPage - 1) * PAGE_SIZE;

    async function load() {
      setStatus('loading');
      setErrorMessage('');
      try {
        const result = await fetchCommunityPosts({
          q: urlQuery,
          district_id: urlDistrictId,
          sort: urlSort,
          limit: PAGE_SIZE,
          offset,
          signal: controller.signal,
        });
        setPosts(result.posts);
        setPagination(result.pagination);
        setStatus('success');
      } catch (err) {
        if (err?.name === 'AbortError') return;
        setErrorMessage(err?.message || 'Unable to load community discussions.');
        setStatus('error');
      }
    }

    load();
    return () => controller.abort();
  }, [currentPage, urlQuery, urlDistrictId, urlSort, reloadKey]);

  function handleSearchSubmit(event) {
    event.preventDefault();
    updateParams({
      q: searchInput.trim() || null,
      page: null,
    });
  }

  function handleClearFilters() {
    setSearchInput('');
    setSearchParams({});
  }

  function toggleDistrictTag(distId) {
    setSelectedDistrictIds((prev) => {
      if (prev.includes(distId)) {
        return prev.filter((id) => id !== distId);
      }
      if (prev.length >= 10) return prev;
      return [...prev, distId];
    });
  }

  async function handleCreatePost(event) {
    event.preventDefault();
    if (isCreating) return;
    setComposeError('');
    setComposeSuccess('');

    const cleanTitle = postTitle.trim();
    const cleanContent = postContent.trim();
    if (cleanTitle.length < 3) {
      setComposeError('Post title must be at least 3 characters.');
      return;
    }
    if (cleanContent.length < 10) {
      setComposeError('Post content must be at least 10 characters.');
      return;
    }

    setIsCreating(true);
    try {
      await createCommunityPost({
        title: cleanTitle,
        content: cleanContent,
        district_ids: selectedDistrictIds,
      });
      setPostTitle('');
      setPostContent('');
      setSelectedDistrictIds([]);
      setShowComposer(false);
      setComposeSuccess('Your discussion post has been published.');
      updateParams({ page: null, sort: 'newest' });
      setReloadKey((k) => k + 1);
    } catch (err) {
      setComposeError(err?.message || 'Unable to publish discussion post.');
    } finally {
      setIsCreating(false);
    }
  }

  const hasActiveFilters = Boolean(
    urlQuery || urlDistrictId || (urlSort && urlSort !== 'newest')
  );
  const totalPages = Math.max(
    1,
    Math.ceil((pagination.total || 0) / (pagination.limit || PAGE_SIZE))
  );

  return (
    <section className="hb-community" aria-labelledby="hb-community-heading">
      <div className="hb-community__container">
        <header className="hb-community__header">
          <p className="hb-eyebrow hb-community__eyebrow">
            HERITAGE OF BANGLADESH · COMMUNITY FORUM
          </p>
          <h1 id="hb-community-heading" className="hb-title-1 hb-community__title">
            Community Discussions &amp; Travel Stories
          </h1>
          <p className="hb-bn hb-community__bn" lang="bn">
            ভ্রমণ ও অভিজ্ঞতা
          </p>
          <p className="hb-lead hb-community__lead">
            Share heritage travel notes, regional architecture observations, and
            district recommendations with fellow travelers and researchers.
          </p>

          {!isAuthLoading && (
            <div className="hb-community__header-actions">
              {isAuthenticated ? (
                <Button
                  type="button"
                  variant="brand"
                  onClick={() => {
                    setComposeError('');
                    setComposeSuccess('');
                    setShowComposer((prev) => !prev);
                  }}
                >
                  <PenSquare size={16} strokeWidth={1.75} aria-hidden="true" />
                  <span>
                    {showComposer ? 'Close Composer' : 'Write a Discussion Post'}
                  </span>
                </Button>
              ) : (
                <Button
                  variant="secondary"
                  to="/login"
                  state={{
                    from: `${location.pathname}${location.search}${location.hash}`,
                  }}
                >
                  Sign in to Start a Discussion
                </Button>
              )}
              {isAuthenticated && user?.id && (
                <Button
                  variant="secondary"
                  to={`/community/members/${user.id}`}
                >
                  My Public Profile
                </Button>
              )}
            </div>
          )}
        </header>

        {composeSuccess && (
          <div
            className="hb-community__alert hb-community__alert--success"
            role="status"
          >
            {composeSuccess}
          </div>
        )}

        {showComposer && isAuthenticated && (
          <section
            className="hb-community__composer"
            aria-label="New discussion post"
          >
            <h2 className="hb-title-3 hb-community__composer-title">
              Publish a Community Discussion
            </h2>
            {composeError && (
              <div
                className="hb-community__alert hb-community__alert--error"
                role="alert"
              >
                {composeError}
              </div>
            )}
            <form className="hb-community__form" onSubmit={handleCreatePost}>
              <label className="hb-community__field">
                <span className="hb-community__label">Title *</span>
                <input
                  type="text"
                  className="hb-community__input"
                  value={postTitle}
                  onChange={(e) => setPostTitle(e.target.value)}
                  placeholder="e.g. Weekend heritage walk through Panam Nagar"
                  minLength={3}
                  maxLength={180}
                  required
                />
              </label>

              <label className="hb-community__field">
                <span className="hb-community__label">Discussion Content *</span>
                <textarea
                  className="hb-community__textarea"
                  value={postContent}
                  onChange={(e) => setPostContent(e.target.value)}
                  placeholder="Share factual route notes, historical context, or travel tips (at least 10 characters)..."
                  minLength={10}
                  maxLength={10000}
                  required
                />
              </label>

              {districts.length > 0 && (
                <div className="hb-community__field">
                  <span className="hb-community__label">
                    Tag Related Districts (Optional, up to 10)
                  </span>
                  <div className="hb-community__district-picker">
                    {districts.map((dist) => (
                      <label
                        key={dist.id}
                        className="hb-community__district-option"
                      >
                        <input
                          type="checkbox"
                          checked={selectedDistrictIds.includes(dist.id)}
                          onChange={() => toggleDistrictTag(dist.id)}
                        />
                        <span>{dist.name}</span>
                      </label>
                    ))}
                  </div>
                </div>
              )}

              <div>
                <Button type="submit" variant="brand" disabled={isCreating}>
                  {isCreating ? 'Publishing...' : 'Publish Discussion'}
                </Button>
              </div>
            </form>
          </section>
        )}

        <div className="hb-community__controls">
          <form className="hb-community__search-form" onSubmit={handleSearchSubmit}>
            <input
              type="search"
              className="hb-community__input hb-community__search-input"
              placeholder="Search discussion titles and posts..."
              aria-label="Search community discussions"
              value={searchInput}
              onChange={(e) => setSearchInput(e.target.value)}
            />
            <Button type="submit" variant="primary">
              Search
            </Button>
            {hasActiveFilters && (
              <Button
                type="button"
                variant="secondary"
                onClick={handleClearFilters}
              >
                Clear Filters
              </Button>
            )}
          </form>

          <div className="hb-community__filter-row">
            <label className="hb-community__field">
              <span className="hb-mono">District Topic</span>
              <select
                className="hb-community__select"
                value={urlDistrictId}
                onChange={(e) =>
                  updateParams({
                    district_id: e.target.value || null,
                    page: null,
                  })
                }
              >
                <option value="">All Districts</option>
                {districts.map((dist) => (
                  <option key={dist.id} value={dist.id}>
                    {dist.name}
                  </option>
                ))}
              </select>
            </label>

            <label className="hb-community__field">
              <span className="hb-mono">Sort By</span>
              <select
                className="hb-community__select"
                value={urlSort}
                onChange={(e) =>
                  updateParams({
                    sort: e.target.value || 'newest',
                    page: null,
                  })
                }
              >
                {COMMUNITY_SORT_OPTIONS.map((opt) => (
                  <option key={opt.value} value={opt.value}>
                    {opt.label}
                  </option>
                ))}
              </select>
            </label>
          </div>
        </div>

        <div className="hb-community__meta-bar">
          <span className="hb-mono">
            {status === 'loading'
              ? 'Loading discussions...'
              : `${pagination.total} ${
                  pagination.total === 1 ? 'discussion' : 'discussions'
                }`}
          </span>
        </div>

        {status === 'loading' && (
          <div className="hb-community__state" role="status" aria-live="polite">
            Fetching approved community discussions...
          </div>
        )}

        {status === 'error' && (
          <div className="hb-community__state" role="alert">
            <h2 className="hb-title-3 hb-community__state-title">
              Unable to Load Discussions
            </h2>
            <p className="hb-community__state-text">{errorMessage}</p>
            <Button
              type="button"
              variant="primary"
              onClick={() => setReloadKey((k) => k + 1)}
            >
              Try Again
            </Button>
          </div>
        )}

        {status === 'success' && posts.length === 0 && (
          <div className="hb-community__state">
            <h2 className="hb-title-3 hb-community__state-title">
              {hasActiveFilters
                ? 'No discussions match your filter'
                : 'No community discussions yet'}
            </h2>
            <p className="hb-community__state-text">
              {hasActiveFilters
                ? 'Try clearing your search terms or district filter.'
                : 'Be the first member to share a heritage travel note or regional discussion.'}
            </p>
            {hasActiveFilters && (
              <Button
                type="button"
                variant="secondary"
                onClick={handleClearFilters}
              >
                Reset Filters
              </Button>
            )}
          </div>
        )}

        {status === 'success' && posts.length > 0 && (
          <>
            <div className="hb-community__list">
              {posts.map((post) => (
                <article key={post.id} className="hb-post-card">
                  <div className="hb-post-card__meta">
                    <Link
                      to={`/community/members/${post.user_id}`}
                      className="hb-post-card__author"
                    >
                      <User size={15} strokeWidth={1.75} aria-hidden="true" />
                      <span>{post.author_name || 'Community Member'}</span>
                    </Link>
                    <span>·</span>
                    <time dateTime={post.created_at}>
                      {formatOrderDate(post.created_at)}
                    </time>
                  </div>

                  <h2 className="hb-title-3 hb-post-card__title">
                    <Link
                      to={`/community/${post.id}`}
                      className="hb-post-card__title-link"
                    >
                      {post.title}
                    </Link>
                  </h2>

                  <p className="hb-post-card__excerpt">{post.content}</p>

                  {Array.isArray(post.districts) && post.districts.length > 0 && (
                    <div
                      className="hb-post-card__tags"
                      aria-label="Tagged districts"
                    >
                      {post.districts.map((d) => (
                        <span key={d.id} className="hb-post-card__tag">
                          {d.name}
                        </span>
                      ))}
                    </div>
                  )}

                  <div className="hb-post-card__footer">
                    <div className="hb-post-card__counts">
                      <span className="hb-post-card__count-item">
                        <Heart size={14} strokeWidth={1.75} aria-hidden="true" />
                        <span>{post.like_count ?? 0} likes</span>
                      </span>
                      <span className="hb-post-card__count-item">
                        <MessageSquare
                          size={14}
                          strokeWidth={1.75}
                          aria-hidden="true"
                        />
                        <span>{post.comment_count ?? 0} comments</span>
                      </span>
                    </div>
                    <Button variant="secondary" to={`/community/${post.id}`}>
                      Read Discussion
                    </Button>
                  </div>
                </article>
              ))}
            </div>

            {totalPages > 1 && (
              <nav
                className="hb-community__pagination"
                aria-label="Community pagination"
              >
                <Button
                  type="button"
                  variant="secondary"
                  disabled={currentPage <= 1}
                  onClick={() =>
                    updateParams({
                      page: currentPage - 1 <= 1 ? null : currentPage - 1,
                    })
                  }
                >
                  Previous
                </Button>
                <span className="hb-mono">
                  Page {currentPage} of {totalPages}
                </span>
                <Button
                  type="button"
                  variant="secondary"
                  disabled={currentPage >= totalPages}
                  onClick={() => updateParams({ page: currentPage + 1 })}
                >
                  Next
                </Button>
              </nav>
            )}
          </>
        )}
      </div>
    </section>
  );
}
