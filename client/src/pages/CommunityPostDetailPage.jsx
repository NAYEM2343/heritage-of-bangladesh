import { useCallback, useEffect, useState } from 'react';
import { Link, useLocation, useNavigate, useParams } from 'react-router';
import { ArrowLeft, Flag, Heart, User } from 'lucide-react';
import Button from '../components/ui/Button.jsx';
import PageMeta from '../components/common/PageMeta.jsx';
import { useAuth } from '../hooks/useAuth.js';
import {
  addPostComment,
  deleteCommunityPost,
  deletePostComment,
  fetchCommunityPostById,
  likeCommunityPost,
  submitContentReport,
  unlikeCommunityPost,
  updateCommunityPost,
  updatePostComment,
} from '../services/communityService.js';
import { fetchDistrictOptions } from '../services/sellerService.js';
import { parsePositiveProductId } from '../services/productService.js';
import { formatOrderTimestamp } from '../services/orderService.js';
import './CommunityPostDetailPage.css';

export default function CommunityPostDetailPage() {
  const { id } = useParams();
  const postId = parsePositiveProductId(id);
  const location = useLocation();
  const navigate = useNavigate();
  const { isAuthenticated, user } = useAuth();

  const [post, setPost] = useState(null);
  const [districts, setDistricts] = useState([]);
  const [status, setStatus] = useState(postId ? 'loading' : 'not-found');
  const [errorMessage, setErrorMessage] = useState('');
  const [reloadKey, setReloadKey] = useState(0);

  const [actionError, setActionError] = useState('');
  const [actionSuccess, setActionSuccess] = useState('');

  const [hasLiked, setHasLiked] = useState(false);
  const [isLiking, setIsLiking] = useState(false);

  const [isEditingPost, setIsEditingPost] = useState(false);
  const [editTitle, setEditTitle] = useState('');
  const [editContent, setEditContent] = useState('');
  const [editDistrictIds, setEditDistrictIds] = useState([]);
  const [isSavingPost, setIsSavingPost] = useState(false);

  const [confirmDeletePost, setConfirmDeletePost] = useState(false);
  const [isDeletingPost, setIsDeletingPost] = useState(false);

  const [showPostReport, setShowPostReport] = useState(false);
  const [postReportReason, setPostReportReason] = useState('');
  const [isReportingPost, setIsReportingPost] = useState(false);

  const [commentText, setCommentText] = useState('');
  const [isPostingComment, setIsPostingComment] = useState(false);

  const [editingCommentId, setEditingCommentId] = useState(null);
  const [editingCommentText, setEditingCommentText] = useState('');
  const [isSavingComment, setIsSavingComment] = useState(false);

  const [confirmDeleteCommentId, setConfirmDeleteCommentId] = useState(null);
  const [isDeletingCommentId, setIsDeletingCommentId] = useState(null);

  const [reportingCommentId, setReportingCommentId] = useState(null);
  const [commentReportReason, setCommentReportReason] = useState('');
  const [isReportingComment, setIsReportingComment] = useState(false);

  const loadPost = useCallback(
    async (signal) => {
      if (!postId) {
        setStatus('not-found');
        return;
      }
      setStatus('loading');
      setErrorMessage('');
      try {
        const data = await fetchCommunityPostById(postId, { signal });
        if (!data) {
          setStatus('not-found');
          setPost(null);
          return;
        }
        setPost(data);
        setHasLiked(Boolean(data.viewer_has_liked));
        setEditTitle(data.title || '');
        setEditContent(data.content || '');
        setEditDistrictIds(
          Array.isArray(data.districts) ? data.districts.map((d) => d.id) : []
        );
        setStatus('success');
      } catch (err) {
        if (err?.name === 'AbortError') return;
        if (err?.status === 404 || err?.status === 400) {
          setStatus('not-found');
          setPost(null);
          return;
        }
        setErrorMessage(err?.message || 'Unable to load discussion post.');
        setStatus('error');
      }
    },
    [postId]
  );

  useEffect(() => {
    const controller = new AbortController();
    loadPost(controller.signal);
    return () => controller.abort();
  }, [loadPost, reloadKey]);

  useEffect(() => {
    if (!isEditingPost || districts.length > 0) return;
    const controller = new AbortController();
    fetchDistrictOptions({ signal: controller.signal })
      .then((rows) => {
        if (!controller.signal.aborted) setDistricts(rows);
      })
      .catch(() => {});
    return () => controller.abort();
  }, [isEditingPost, districts.length]);

  const isAuthor =
    Boolean(isAuthenticated) &&
    Boolean(user?.id) &&
    Boolean(post?.user_id) &&
    Number(user.id) === Number(post.user_id);

  async function handleLikeToggle() {
    if (!post || isLiking) return;
    setActionError('');
    setActionSuccess('');
    setIsLiking(true);

    try {
      if (hasLiked) {
        const res = await unlikeCommunityPost(post.id);
        setHasLiked(false);
        setPost((prev) =>
          prev ? { ...prev, like_count: res.like_count } : prev
        );
      } else {
        const res = await likeCommunityPost(post.id);
        setHasLiked(true);
        setPost((prev) =>
          prev ? { ...prev, like_count: res.like_count } : prev
        );
      }
    } catch (err) {
      if (!hasLiked && err?.status === 409) {
        setHasLiked(true);
        setActionSuccess(
          'You already liked this discussion. Click Remove Like to undo.'
        );
      } else if (hasLiked && err?.status === 404) {
        setHasLiked(false);
      } else {
        setActionError(err?.message || 'Unable to update post like.');
      }
    } finally {
      setIsLiking(false);
    }
  }

  function toggleEditDistrict(distId) {
    setEditDistrictIds((prev) =>
      prev.includes(distId)
        ? prev.filter((d) => d !== distId)
        : prev.length < 10
        ? [...prev, distId]
        : prev
    );
  }

  async function handleSavePostEdit(event) {
    event.preventDefault();
    if (!post || isSavingPost) return;
    setActionError('');
    setActionSuccess('');

    if (editTitle.trim().length < 3 || editContent.trim().length < 10) {
      setActionError('Title (min 3 chars) and content (min 10 chars) required.');
      return;
    }

    setIsSavingPost(true);
    try {
      const updated = await updateCommunityPost(post.id, {
        title: editTitle.trim(),
        content: editContent.trim(),
        district_ids: editDistrictIds,
      });
      setPost(updated);
      setIsEditingPost(false);
      setActionSuccess('Discussion post updated.');
    } catch (err) {
      setActionError(err?.message || 'Unable to update discussion post.');
    } finally {
      setIsSavingPost(false);
    }
  }

  async function handleDeletePost() {
    if (!post || isDeletingPost) return;
    setActionError('');
    setIsDeletingPost(true);
    try {
      await deleteCommunityPost(post.id);
      navigate('/community', { replace: true });
    } catch (err) {
      setActionError(err?.message || 'Unable to delete discussion post.');
      setIsDeletingPost(false);
      setConfirmDeletePost(false);
    }
  }

  async function handleSubmitPostReport(event) {
    event.preventDefault();
    if (!post || isReportingPost) return;
    setActionError('');
    setActionSuccess('');

    const cleanReason = postReportReason.trim();
    if (cleanReason.length < 5) {
      setActionError('Please describe the report reason (at least 5 characters).');
      return;
    }

    setIsReportingPost(true);
    try {
      await submitContentReport({
        target_type: 'POST',
        target_id: post.id,
        reason: cleanReason,
      });
      setShowPostReport(false);
      setPostReportReason('');
      setActionSuccess(
        'Report submitted for moderator review. Thank you for helping keep the community safe.'
      );
    } catch (err) {
      setActionError(err?.message || 'Unable to submit report.');
    } finally {
      setIsReportingPost(false);
    }
  }

  async function handleAddComment(event) {
    event.preventDefault();
    if (!post || isPostingComment) return;
    setActionError('');
    setActionSuccess('');

    const clean = commentText.trim();
    if (clean.length < 2) {
      setActionError('Comment must be at least 2 characters.');
      return;
    }

    setIsPostingComment(true);
    try {
      const created = await addPostComment(post.id, clean);
      setCommentText('');
      setPost((prev) =>
        prev
          ? {
              ...prev,
              comment_count: Number(prev.comment_count || 0) + 1,
              comments: [...(prev.comments || []), created],
            }
          : prev
      );
      setActionSuccess('Comment posted.');
    } catch (err) {
      setActionError(err?.message || 'Unable to post comment.');
    } finally {
      setIsPostingComment(false);
    }
  }

  async function handleSaveCommentEdit(event) {
    event.preventDefault();
    if (!post || !editingCommentId || isSavingComment) return;
    setActionError('');
    setActionSuccess('');

    const clean = editingCommentText.trim();
    if (clean.length < 2) {
      setActionError('Comment must be at least 2 characters.');
      return;
    }

    setIsSavingComment(true);
    try {
      const updated = await updatePostComment(post.id, editingCommentId, clean);
      setPost((prev) =>
        prev
          ? {
              ...prev,
              comments: (prev.comments || []).map((c) =>
                c.id === editingCommentId ? updated : c
              ),
            }
          : prev
      );
      setEditingCommentId(null);
      setEditingCommentText('');
      setActionSuccess('Comment updated.');
    } catch (err) {
      setActionError(err?.message || 'Unable to update comment.');
    } finally {
      setIsSavingComment(false);
    }
  }

  async function handleDeleteComment(commentId) {
    if (!post || isDeletingCommentId) return;
    setActionError('');
    setActionSuccess('');
    setIsDeletingCommentId(commentId);
    try {
      await deletePostComment(post.id, commentId);
      setPost((prev) =>
        prev
          ? {
              ...prev,
              comment_count: Math.max(0, Number(prev.comment_count || 1) - 1),
              comments: (prev.comments || []).filter((c) => c.id !== commentId),
            }
          : prev
      );
      setConfirmDeleteCommentId(null);
      setActionSuccess('Comment deleted.');
    } catch (err) {
      setActionError(err?.message || 'Unable to delete comment.');
    } finally {
      setIsDeletingCommentId(null);
    }
  }

  async function handleSubmitCommentReport(event) {
    event.preventDefault();
    if (!reportingCommentId || isReportingComment) return;
    setActionError('');
    setActionSuccess('');

    const cleanReason = commentReportReason.trim();
    if (cleanReason.length < 5) {
      setActionError('Please describe the report reason (at least 5 characters).');
      return;
    }

    setIsReportingComment(true);
    try {
      await submitContentReport({
        target_type: 'COMMENT',
        target_id: reportingCommentId,
        reason: cleanReason,
      });
      setReportingCommentId(null);
      setCommentReportReason('');
      setActionSuccess('Comment report submitted for moderator review.');
    } catch (err) {
      setActionError(err?.message || 'Unable to submit comment report.');
    } finally {
      setIsReportingComment(false);
    }
  }

  return (
    <section className="hb-post-detail" aria-label="Community discussion detail">
      {status === 'success' && post && (
        <PageMeta
          title={post.title}
          description={post.content ? post.content.slice(0, 155) : undefined}
          ogType="article"
        />
      )}
      {status === 'not-found' && (
        <PageMeta title="Discussion Not Found" noIndex />
      )}
      {status === 'error' && (
        <PageMeta title="Unable to Load Discussion" noIndex />
      )}
      <div className="hb-post-detail__container">
        <Link to="/community" className="hb-post-detail__back">
          <ArrowLeft size={16} strokeWidth={1.75} aria-hidden="true" />
          <span>Back to Community Discussions</span>
        </Link>

        {status === 'loading' && (
          <div className="hb-post-detail__card" role="status">
            Loading community discussion...
          </div>
        )}

        {status === 'not-found' && (
          <div className="hb-post-detail__card">
            <h1 className="hb-title-2" style={{ marginTop: 0 }}>
              Discussion Not Found
            </h1>
            <p style={{ color: 'var(--hb-text-secondary)' }}>
              This community post does not exist or is no longer publicly
              available.
            </p>
            <Button variant="primary" to="/community">
              Return to Community
            </Button>
          </div>
        )}

        {status === 'error' && (
          <div className="hb-post-detail__card" role="alert">
            <h1 className="hb-title-2" style={{ marginTop: 0 }}>
              Unable to Load Discussion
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

        {status === 'success' && post && (
          <>
            {actionError && (
              <div
                className="hb-post-detail__alert hb-post-detail__alert--error"
                role="alert"
              >
                {actionError}
              </div>
            )}
            {actionSuccess && (
              <div
                className="hb-post-detail__alert hb-post-detail__alert--success"
                role="status"
              >
                {actionSuccess}
              </div>
            )}

            <article className="hb-post-detail__card">
              <div className="hb-post-detail__meta">
                <Link
                  to={`/community/members/${post.user_id}`}
                  className="hb-post-detail__author"
                >
                  <User size={16} strokeWidth={1.75} aria-hidden="true" />
                  <span>{post.author_name || 'Community Member'}</span>
                </Link>
                <span>·</span>
                <span>{formatOrderTimestamp(post.created_at)}</span>
              </div>

              {!isEditingPost ? (
                <>
                  <h1 className="hb-title-2 hb-post-detail__title">
                    {post.title}
                  </h1>
                  <p className="hb-post-detail__body">{post.content}</p>

                  {Array.isArray(post.districts) && post.districts.length > 0 && (
                    <div className="hb-post-detail__tags">
                      {post.districts.map((d) => (
                        <span key={d.id} className="hb-post-detail__tag">
                          {d.name}
                        </span>
                      ))}
                    </div>
                  )}
                </>
              ) : (
                <form
                  className="hb-post-detail__form"
                  onSubmit={handleSavePostEdit}
                >
                  <input
                    type="text"
                    className="hb-post-detail__input"
                    value={editTitle}
                    onChange={(e) => setEditTitle(e.target.value)}
                    minLength={3}
                    maxLength={180}
                    required
                  />
                  <textarea
                    className="hb-post-detail__textarea"
                    style={{ minHeight: '9rem' }}
                    value={editContent}
                    onChange={(e) => setEditContent(e.target.value)}
                    minLength={10}
                    maxLength={10000}
                    required
                  />
                  {districts.length > 0 && (
                    <div className="hb-community__district-picker">
                      {districts.map((d) => (
                        <label
                          key={d.id}
                          className="hb-community__district-option"
                        >
                          <input
                            type="checkbox"
                            checked={editDistrictIds.includes(d.id)}
                            onChange={() => toggleEditDistrict(d.id)}
                          />
                          <span>{d.name}</span>
                        </label>
                      ))}
                    </div>
                  )}
                  <div className="hb-post-detail__inline-actions">
                    <Button
                      type="submit"
                      variant="brand"
                      disabled={isSavingPost}
                    >
                      {isSavingPost ? 'Saving...' : 'Save Changes'}
                    </Button>
                    <Button
                      type="button"
                      variant="secondary"
                      onClick={() => setIsEditingPost(false)}
                    >
                      Cancel
                    </Button>
                  </div>
                </form>
              )}

              <div className="hb-post-detail__toolbar">
                {isAuthenticated ? (
                  <Button
                    type="button"
                    variant={hasLiked ? 'brand' : 'secondary'}
                    disabled={isLiking}
                    onClick={handleLikeToggle}
                  >
                    <Heart size={15} strokeWidth={1.75} aria-hidden="true" />
                    <span>
                      {hasLiked ? 'Remove Like' : 'Like'} ({post.like_count ?? 0})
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
                    <Heart size={15} strokeWidth={1.75} aria-hidden="true" />
                    <span>Sign in to Like ({post.like_count ?? 0})</span>
                  </Button>
                )}

                {isAuthor && !isEditingPost && (
                  <>
                    <Button
                      type="button"
                      variant="secondary"
                      onClick={() => setIsEditingPost(true)}
                    >
                      Edit Post
                    </Button>
                    {!confirmDeletePost ? (
                      <Button
                        type="button"
                        variant="secondary"
                        onClick={() => setConfirmDeletePost(true)}
                      >
                        Delete Post
                      </Button>
                    ) : (
                      <div className="hb-post-detail__inline-actions">
                        <Button
                          type="button"
                          variant="primary"
                          disabled={isDeletingPost}
                          onClick={handleDeletePost}
                        >
                          {isDeletingPost
                            ? 'Deleting...'
                            : 'Confirm Delete Post'}
                        </Button>
                        <Button
                          type="button"
                          variant="secondary"
                          disabled={isDeletingPost}
                          onClick={() => setConfirmDeletePost(false)}
                        >
                          Cancel
                        </Button>
                      </div>
                    )}
                  </>
                )}

                {isAuthenticated && !isAuthor && (
                  <Button
                    type="button"
                    variant="secondary"
                    onClick={() => setShowPostReport((prev) => !prev)}
                  >
                    <Flag size={15} strokeWidth={1.75} aria-hidden="true" />
                    <span>{showPostReport ? 'Cancel Report' : 'Report Post'}</span>
                  </Button>
                )}
              </div>

              {showPostReport && isAuthenticated && !isAuthor && (
                <form
                  className="hb-post-detail__report-box hb-post-detail__form"
                  onSubmit={handleSubmitPostReport}
                >
                  <label>
                    <span className="hb-mono">Reason for reporting this post</span>
                    <textarea
                      className="hb-post-detail__textarea"
                      style={{ marginTop: '0.5rem', minHeight: '4.5rem' }}
                      value={postReportReason}
                      onChange={(e) => setPostReportReason(e.target.value)}
                      placeholder="Describe the issue (minimum 5 characters)..."
                      minLength={5}
                      maxLength={255}
                      required
                    />
                  </label>
                  <div>
                    <Button
                      type="submit"
                      variant="primary"
                      disabled={isReportingPost}
                    >
                      {isReportingPost ? 'Submitting...' : 'Submit Report'}
                    </Button>
                  </div>
                </form>
              )}
            </article>

            <section
              className="hb-post-detail__card"
              aria-labelledby="hb-comments-heading"
            >
              <h2
                id="hb-comments-heading"
                className="hb-title-3 hb-post-detail__comments-head"
              >
                Comments ({Array.isArray(post.comments) ? post.comments.length : 0})
              </h2>

              {(!post.comments || post.comments.length === 0) ? (
                <p style={{ color: 'var(--hb-text-secondary)' }}>
                  No comments on this discussion yet.
                </p>
              ) : (
                <div className="hb-post-detail__comments-list">
                  {post.comments.map((comment) => {
                    const isCommentOwner =
                      Boolean(isAuthenticated) &&
                      Boolean(user?.id) &&
                      Number(user.id) === Number(comment.user_id);

                    return (
                      <div key={comment.id} className="hb-comment">
                        <div className="hb-comment__meta">
                          <Link
                            to={`/community/members/${comment.user_id}`}
                            className="hb-post-detail__author"
                          >
                            {comment.author_name || 'Community Member'}
                          </Link>
                          <span>·</span>
                          <span>{formatOrderTimestamp(comment.created_at)}</span>
                        </div>

                        {editingCommentId === comment.id ? (
                          <form
                            className="hb-post-detail__form"
                            onSubmit={handleSaveCommentEdit}
                          >
                            <textarea
                              className="hb-post-detail__textarea"
                              style={{ minHeight: '4.5rem' }}
                              value={editingCommentText}
                              onChange={(e) =>
                                setEditingCommentText(e.target.value)
                              }
                              minLength={2}
                              maxLength={2000}
                              required
                            />
                            <div className="hb-post-detail__inline-actions">
                              <Button
                                type="submit"
                                variant="brand"
                                disabled={isSavingComment}
                              >
                                {isSavingComment ? 'Saving...' : 'Save Comment'}
                              </Button>
                              <Button
                                type="button"
                                variant="secondary"
                                onClick={() => {
                                  setEditingCommentId(null);
                                  setEditingCommentText('');
                                }}
                              >
                                Cancel
                              </Button>
                            </div>
                          </form>
                        ) : (
                          <>
                            <p className="hb-comment__text">
                              {comment.comment_text}
                            </p>
                            <div className="hb-comment__actions">
                              {isCommentOwner && (
                                <>
                                  <Button
                                    type="button"
                                    variant="secondary"
                                    onClick={() => {
                                      setEditingCommentId(comment.id);
                                      setEditingCommentText(
                                        comment.comment_text || ''
                                      );
                                      setConfirmDeleteCommentId(null);
                                    }}
                                  >
                                    Edit
                                  </Button>
                                  {confirmDeleteCommentId !== comment.id ? (
                                    <Button
                                      type="button"
                                      variant="secondary"
                                      onClick={() =>
                                        setConfirmDeleteCommentId(comment.id)
                                      }
                                    >
                                      Delete
                                    </Button>
                                  ) : (
                                    <>
                                      <Button
                                        type="button"
                                        variant="primary"
                                        disabled={
                                          isDeletingCommentId === comment.id
                                        }
                                        onClick={() =>
                                          handleDeleteComment(comment.id)
                                        }
                                      >
                                        {isDeletingCommentId === comment.id
                                          ? 'Deleting...'
                                          : 'Confirm Delete'}
                                      </Button>
                                      <Button
                                        type="button"
                                        variant="secondary"
                                        onClick={() =>
                                          setConfirmDeleteCommentId(null)
                                        }
                                      >
                                        Cancel
                                      </Button>
                                    </>
                                  )}
                                </>
                              )}

                              {isAuthenticated && !isCommentOwner && (
                                <Button
                                  type="button"
                                  variant="secondary"
                                  onClick={() => {
                                    setReportingCommentId((prev) =>
                                      prev === comment.id ? null : comment.id
                                    );
                                    setCommentReportReason('');
                                  }}
                                >
                                  <Flag
                                    size={13}
                                    strokeWidth={1.75}
                                    aria-hidden="true"
                                  />
                                  <span>
                                    {reportingCommentId === comment.id
                                      ? 'Cancel Report'
                                      : 'Report'}
                                  </span>
                                </Button>
                              )}
                            </div>

                            {reportingCommentId === comment.id && (
                              <form
                                className="hb-post-detail__report-box hb-post-detail__form"
                                onSubmit={handleSubmitCommentReport}
                              >
                                <textarea
                                  className="hb-post-detail__textarea"
                                  style={{ minHeight: '4rem' }}
                                  value={commentReportReason}
                                  onChange={(e) =>
                                    setCommentReportReason(e.target.value)
                                  }
                                  placeholder="Describe why you are reporting this comment..."
                                  minLength={5}
                                  maxLength={255}
                                  required
                                />
                                <div>
                                  <Button
                                    type="submit"
                                    variant="primary"
                                    disabled={isReportingComment}
                                  >
                                    {isReportingComment
                                      ? 'Submitting...'
                                      : 'Submit Comment Report'}
                                  </Button>
                                </div>
                              </form>
                            )}
                          </>
                        )}
                      </div>
                    );
                  })}
                </div>
              )}

              {isAuthenticated ? (
                <form
                  className="hb-post-detail__form"
                  onSubmit={handleAddComment}
                >
                  <label>
                    <span className="hb-mono">Add a Comment</span>
                    <textarea
                      className="hb-post-detail__textarea"
                      style={{ marginTop: '0.5rem' }}
                      value={commentText}
                      onChange={(e) => setCommentText(e.target.value)}
                      placeholder="Write a helpful response or travel question..."
                      minLength={2}
                      maxLength={2000}
                      required
                    />
                  </label>
                  <div>
                    <Button
                      type="submit"
                      variant="brand"
                      disabled={isPostingComment}
                    >
                      {isPostingComment ? 'Posting...' : 'Post Comment'}
                    </Button>
                  </div>
                </form>
              ) : (
                <Button
                  variant="secondary"
                  to="/login"
                  state={{
                    from: `${location.pathname}${location.search}${location.hash}`,
                  }}
                >
                  Sign in to Comment
                </Button>
              )}
            </section>
          </>
        )}
      </div>
    </section>
  );
}
