import { useCallback, useEffect, useState } from 'react';
import { Link, useParams } from 'react-router';
import { ArrowLeft, MapPin, ShieldCheck, User } from 'lucide-react';
import Button from '../components/ui/Button.jsx';
import PageMeta from '../components/common/PageMeta.jsx';
import {
  fetchCommunityPosts,
  fetchPublicAuthorProfile,
} from '../services/communityService.js';
import { parsePositiveProductId } from '../services/productService.js';
import { formatOrderDate } from '../services/orderService.js';
import './MemberProfilePage.css';

export default function MemberProfilePage() {
  const { id } = useParams();
  const memberId = parsePositiveProductId(id);

  const [author, setAuthor] = useState(null);
  const [posts, setPosts] = useState([]);
  const [status, setStatus] = useState(memberId ? 'loading' : 'not-found');
  const [errorMessage, setErrorMessage] = useState('');
  const [imgFailed, setImgFailed] = useState(false);
  const [reloadKey, setReloadKey] = useState(0);

  useEffect(() => {
    setImgFailed(false);
  }, [author?.avatar_url]);

  const loadMember = useCallback(
    async (signal) => {
      if (!memberId) {
        setStatus('not-found');
        return;
      }
      setStatus('loading');
      setErrorMessage('');
      try {
        const profile = await fetchPublicAuthorProfile(memberId, { signal });
        if (!profile) {
          setStatus('not-found');
          setAuthor(null);
          return;
        }
        const postsResult = await fetchCommunityPosts({
          user_id: memberId,
          limit: 20,
          offset: 0,
          signal,
        });
        setAuthor(profile);
        setPosts(postsResult.posts || []);
        setStatus('success');
      } catch (err) {
        if (err?.name === 'AbortError') return;
        if (err?.status === 404 || err?.status === 400) {
          setStatus('not-found');
          setAuthor(null);
          return;
        }
        setErrorMessage(err?.message || 'Unable to load member profile.');
        setStatus('error');
      }
    },
    [memberId]
  );

  useEffect(() => {
    const controller = new AbortController();
    loadMember(controller.signal);
    return () => controller.abort();
  }, [loadMember, reloadKey]);

  const homeParts = author
    ? [author.home_district_name, author.home_division_name].filter(Boolean)
    : [];

  return (
    <section className="hb-member" aria-label="Community member profile">
      {status === 'success' && author && (
        <PageMeta
          title={`${author.full_name} — Community Member`}
          description={author.bio ? author.bio.slice(0, 155) : undefined}
          ogType="profile"
        />
      )}
      {status === 'not-found' && (
        <PageMeta title="Member Profile Not Found" noIndex />
      )}
      {status === 'error' && (
        <PageMeta title="Unable to Load Member Profile" noIndex />
      )}
      <div className="hb-member__container">
        <Link to="/community" className="hb-member__back">
          <ArrowLeft size={16} strokeWidth={1.75} aria-hidden="true" />
          <span>Back to Community Discussions</span>
        </Link>

        {status === 'loading' && (
          <div className="hb-member__card" role="status">
            Loading community member profile...
          </div>
        )}

        {status === 'not-found' && (
          <div className="hb-member__card">
            <h1 className="hb-title-2" style={{ marginTop: 0 }}>
              Member Profile Not Found
            </h1>
            <p style={{ color: 'var(--hb-text-secondary)' }}>
              This public community profile does not exist or is not currently
              active.
            </p>
            <Button variant="primary" to="/community">
              Return to Community
            </Button>
          </div>
        )}

        {status === 'error' && (
          <div className="hb-member__card" role="alert">
            <h1 className="hb-title-2" style={{ marginTop: 0 }}>
              Unable to Load Member Profile
            </h1>
            <p style={{ color: 'var(--hb-text-secondary)' }}>{errorMessage}</p>
            <Button
              type="button"
              variant="primary"
              onClick={() => setReloadKey((k) => k + 1)}
            >
              Try Again
            </Button>
          </div>
        )}

        {status === 'success' && author && (
          <>
            <article className="hb-member__card">
              <div className="hb-member__hero">
                <div className="hb-member__avatar">
                  {author.avatar_url && !imgFailed ? (
                    <img
                      src={author.avatar_url}
                      alt={author.full_name || 'Member avatar'}
                      className="hb-member__avatar-img"
                      onError={() => setImgFailed(true)}
                    />
                  ) : (
                    <User size={34} strokeWidth={1.5} aria-hidden="true" />
                  )}
                </div>

                <div>
                  <p className="hb-eyebrow hb-member__eyebrow">
                    COMMUNITY MEMBER
                  </p>
                  <h1 className="hb-title-2 hb-member__name">
                    {author.full_name}
                  </h1>
                  <div className="hb-member__meta">
                    {homeParts.length > 0 && (
                      <span className="hb-member__meta-item">
                        <MapPin size={14} strokeWidth={1.75} aria-hidden="true" />
                        <span>{homeParts.join(', ')}</span>
                      </span>
                    )}
                    <span>
                      Joined {formatOrderDate(author.created_at)} ·{' '}
                      {author.approved_posts_count ?? 0}{' '}
                      {author.approved_posts_count === 1
                        ? 'published post'
                        : 'published posts'}
                    </span>
                  </div>
                </div>
              </div>

              {author.bio && <p className="hb-member__bio">{author.bio}</p>}

              {author.verified_guide_id && (
                <div className="hb-member__actions">
                  <Button
                    variant="brand"
                    to={`/guides/${author.verified_guide_id}`}
                  >
                    <ShieldCheck size={15} strokeWidth={2} aria-hidden="true" />
                    <span>View Verified Guide Profile</span>
                  </Button>
                </div>
              )}
            </article>

            <section
              className="hb-member__card"
              aria-labelledby="hb-member-posts-title"
            >
              <h2
                id="hb-member-posts-title"
                className="hb-title-3 hb-member__posts-title"
              >
                Published Discussions ({posts.length})
              </h2>

              {posts.length === 0 ? (
                <p style={{ margin: 0, color: 'var(--hb-text-secondary)' }}>
                  No published community discussions from this member yet.
                </p>
              ) : (
                <div className="hb-member__posts">
                  {posts.map((post) => (
                    <article key={post.id} className="hb-member__post">
                      <Link
                        to={`/community/${post.id}`}
                        className="hb-member__post-link"
                      >
                        {post.title}
                      </Link>
                      <div
                        className="hb-mono"
                        style={{
                          marginTop: '0.35rem',
                          color: 'var(--hb-text-secondary)',
                        }}
                      >
                        {formatOrderDate(post.created_at)} ·{' '}
                        {post.like_count ?? 0} likes · {post.comment_count ?? 0}{' '}
                        comments
                      </div>
                    </article>
                  ))}
                </div>
              )}
            </section>
          </>
        )}
      </div>
    </section>
  );
}
