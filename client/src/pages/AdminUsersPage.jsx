import { useCallback, useEffect, useState } from 'react';
import { useSearchParams } from 'react-router';
import Button from '../components/ui/Button.jsx';
import { useAuth } from '../hooks/useAuth.js';
import {
  fetchAdminRoles,
  fetchAdminUsers,
  updateAdminUserRoles,
  updateAdminUserStatus,
} from '../services/adminService.js';
import './AdminManagement.css';

const PAGE_SIZE = 15;
const STATUS_OPTIONS = ['ALL', 'ACTIVE', 'SUSPENDED'];

function formatDate(value) {
  if (!value) return '—';
  const d = new Date(value);
  if (Number.isNaN(d.getTime())) return '—';
  return d.toLocaleDateString('en-US', { year: 'numeric', month: 'short', day: 'numeric' });
}

export default function AdminUsersPage() {
  const { user: currentUser } = useAuth();
  const [searchParams, setSearchParams] = useSearchParams();

  const roleFilter = searchParams.get('role') || 'ALL';
  const statusFilter = searchParams.get('status') || 'ALL';
  const appliedQuery = searchParams.get('q') || '';
  const page = Math.max(1, Number(searchParams.get('page')) || 1);

  const [searchInput, setSearchInput] = useState(appliedQuery);
  const [roles, setRoles] = useState([]);
  const [users, setUsers] = useState([]);
  const [pagination, setPagination] = useState({ total: 0, limit: PAGE_SIZE, offset: 0 });
  const [loadState, setLoadState] = useState('loading');
  const [loadError, setLoadError] = useState('');
  const [reloadKey, setReloadKey] = useState(0);

  const [confirmSuspendId, setConfirmSuspendId] = useState(null);
  const [editingUser, setEditingUser] = useState(null);
  const [selectedRoles, setSelectedRoles] = useState([]);
  const [busyId, setBusyId] = useState(null);
  const [alert, setAlert] = useState({ type: '', message: '' });

  const updateParams = (patch) => {
    const next = new URLSearchParams(searchParams);
    Object.entries(patch).forEach(([k, v]) => {
      if (v === undefined || v === null || v === '' || v === 'ALL') next.delete(k);
      else next.set(k, String(v));
    });
    setSearchParams(next, { replace: true });
  };

  useEffect(() => {
    const controller = new AbortController();
    fetchAdminRoles({ signal: controller.signal })
      .then((rows) => {
        if (!controller.signal.aborted) setRoles(rows);
      })
      .catch(() => {});
    return () => controller.abort();
  }, []);

  const loadUsers = useCallback(
    async (signal) => {
      setLoadState('loading');
      setLoadError('');
      try {
        const res = await fetchAdminUsers({
          q: appliedQuery,
          role: roleFilter,
          account_status: statusFilter,
          limit: PAGE_SIZE,
          offset: (page - 1) * PAGE_SIZE,
          signal,
        });
        setUsers(res.users);
        setPagination(res.pagination);
        setLoadState('ready');
      } catch (err) {
        if (err?.name === 'AbortError') return;
        setLoadError(err?.message || 'Unable to load users.');
        setLoadState('error');
      }
    },
    [appliedQuery, roleFilter, statusFilter, page]
  );

  useEffect(() => {
    const controller = new AbortController();
    loadUsers(controller.signal);
    return () => controller.abort();
  }, [loadUsers, reloadKey]);

  async function handleStatusToggle(userRow, nextStatus) {
    setBusyId(userRow.id);
    setAlert({ type: '', message: '' });
    try {
      await updateAdminUserStatus(userRow.id, nextStatus);
      setConfirmSuspendId(null);
      setAlert({ type: 'success', message: `${userRow.email} is now ${nextStatus}.` });
      setReloadKey((k) => k + 1);
    } catch (err) {
      setAlert({ type: 'error', message: err?.message || 'Unable to update account status.' });
    } finally {
      setBusyId(null);
    }
  }

  function openRolesEditor(userRow) {
    setEditingUser(userRow);
    setSelectedRoles(Array.isArray(userRow.roles) ? [...userRow.roles] : []);
    setAlert({ type: '', message: '' });
  }

  async function handleSaveRoles() {
    if (!editingUser || selectedRoles.length === 0) return;
    setBusyId(editingUser.id);
    setAlert({ type: '', message: '' });
    try {
      await updateAdminUserRoles(editingUser.id, selectedRoles);
      setAlert({ type: 'success', message: `Updated roles for ${editingUser.email}.` });
      setEditingUser(null);
      setReloadKey((k) => k + 1);
    } catch (err) {
      setAlert({ type: 'error', message: err?.message || 'Unable to update user roles.' });
    } finally {
      setBusyId(null);
    }
  }

  const totalPages = Math.max(1, Math.ceil((pagination.total || 0) / PAGE_SIZE));

  return (
    <section className="hb-adm-page" aria-labelledby="admin-users-heading">
      <header className="hb-adm-header">
        <p className="hb-eyebrow hb-adm-eyebrow">ADMINISTRATION · ACCESS CONTROL</p>
        <h1 id="admin-users-heading" className="hb-h1 hb-adm-title">
          Users & Roles
        </h1>
        <p className="hb-prose hb-adm-subtitle">
          Manage registered accounts, suspend or reactivate access, and assign platform roles safely.
        </p>
      </header>

      <div className="hb-adm-toolbar">
        <form
          className="hb-adm-search"
          onSubmit={(e) => {
            e.preventDefault();
            updateParams({ q: searchInput.trim(), page: 1 });
          }}
        >
          <input
            type="search"
            className="hb-adm-input"
            placeholder="Search by name or email..."
            value={searchInput}
            onChange={(e) => setSearchInput(e.target.value)}
          />
          <Button type="submit" variant="secondary">Search</Button>
        </form>

        <select
          className="hb-adm-select"
          aria-label="Filter by role"
          value={roleFilter}
          onChange={(e) => updateParams({ role: e.target.value, page: 1 })}
        >
          <option value="ALL">All Roles</option>
          {roles.map((r) => (
            <option key={r.role_code} value={r.role_code}>{r.role_code}</option>
          ))}
        </select>

        <select
          className="hb-adm-select"
          aria-label="Filter by account status"
          value={statusFilter}
          onChange={(e) => updateParams({ status: e.target.value, page: 1 })}
        >
          {STATUS_OPTIONS.map((s) => (
            <option key={s} value={s}>{s === 'ALL' ? 'All Statuses' : s}</option>
          ))}
        </select>
      </div>

      {alert.message && (
        <div
          className={`hb-adm-alert ${alert.type === 'error' ? 'hb-adm-alert--error' : 'hb-adm-alert--success'}`}
          role={alert.type === 'error' ? 'alert' : 'status'}
        >
          {alert.message}
        </div>
      )}

      {editingUser && (
        <div className="hb-adm-panel" role="region" aria-label="Manage user roles">
          <h2 className="hb-adm-panel__title">Manage Roles — {editingUser.full_name}</h2>
          <p className="hb-adm-row__meta" style={{ marginBottom: '0.75rem' }}>
            {editingUser.email}
          </p>
          <div className="hb-adm-checks">
            {roles.map((r) => {
              const checked = selectedRoles.includes(r.role_code);
              const isSelfAdminLock =
                Number(editingUser.id) === Number(currentUser?.id) && r.role_code === 'ADMIN';
              return (
                <label key={r.role_code} className="hb-adm-check">
                  <input
                    type="checkbox"
                    checked={checked}
                    disabled={isSelfAdminLock}
                    onChange={(e) => {
                      if (e.target.checked) {
                        setSelectedRoles((prev) => [...prev, r.role_code]);
                      } else {
                        setSelectedRoles((prev) => prev.filter((c) => c !== r.role_code));
                      }
                    }}
                  />
                  <span>{r.role_code}</span>
                </label>
              );
            })}
          </div>
          <div className="hb-adm-actions">
            <Button
              type="button"
              variant="brand"
              disabled={busyId === editingUser.id || selectedRoles.length === 0}
              onClick={handleSaveRoles}
            >
              Save Roles
            </Button>
            <Button type="button" variant="secondary" onClick={() => setEditingUser(null)}>
              Cancel
            </Button>
          </div>
        </div>
      )}

      {loadState === 'loading' && <div className="hb-adm-alert" role="status">Loading users...</div>}
      {loadState === 'error' && (
        <div className="hb-adm-alert hb-adm-alert--error" role="alert">
          {loadError}
          <div style={{ marginTop: '0.5rem' }}>
            <Button type="button" variant="secondary" onClick={() => setReloadKey((k) => k + 1)}>
              Retry
            </Button>
          </div>
        </div>
      )}

      {loadState === 'ready' && (
        <>
          <div className="hb-adm-list">
            {users.length === 0 && <div className="hb-adm-alert">No matching users found.</div>}
            {users.map((u) => {
              const isSelf = Number(u.id) === Number(currentUser?.id);
              const isActive = u.account_status === 'ACTIVE';
              return (
                <article key={u.id} className="hb-adm-row">
                  <div className="hb-adm-row__main">
                    <div className="hb-adm-row__info">
                      <h2 className="hb-adm-row__title">
                        {u.full_name} {isSelf ? '(You)' : ''}
                      </h2>
                      <p className="hb-adm-row__meta">
                        {u.email} · Joined {formatDate(u.created_at)}
                      </p>
                      <div className="hb-adm-badges">
                        <span className={`hb-adm-badge ${isActive ? 'hb-adm-badge--ok' : 'hb-adm-badge--danger'}`}>
                          {u.account_status}
                        </span>
                        {(u.roles || []).map((r) => (
                          <span key={r} className="hb-adm-badge">{r}</span>
                        ))}
                      </div>
                    </div>
                  </div>

                  <div className="hb-adm-actions">
                    <Button type="button" variant="secondary" onClick={() => openRolesEditor(u)}>
                      Manage Roles
                    </Button>
                    {!isSelf && isActive && confirmSuspendId !== u.id && (
                      <Button
                        type="button"
                        variant="secondary"
                        disabled={busyId === u.id}
                        onClick={() => setConfirmSuspendId(u.id)}
                      >
                        Suspend
                      </Button>
                    )}
                    {!isSelf && isActive && confirmSuspendId === u.id && (
                      <>
                        <Button
                          type="button"
                          variant="brand"
                          disabled={busyId === u.id}
                          onClick={() => handleStatusToggle(u, 'SUSPENDED')}
                        >
                          Confirm Suspend
                        </Button>
                        <Button type="button" variant="secondary" onClick={() => setConfirmSuspendId(null)}>
                          Cancel
                        </Button>
                      </>
                    )}
                    {!isSelf && !isActive && (
                      <Button
                        type="button"
                        variant="brand"
                        disabled={busyId === u.id}
                        onClick={() => handleStatusToggle(u, 'ACTIVE')}
                      >
                        Reactivate
                      </Button>
                    )}
                  </div>
                </article>
              );
            })}
          </div>

          <div className="hb-adm-pagination">
            <span>{pagination.total} users · Page {page} of {totalPages}</span>
            <div className="hb-adm-actions">
              <Button
                type="button"
                variant="secondary"
                disabled={page <= 1}
                onClick={() => updateParams({ page: page - 1 })}
              >
                Previous
              </Button>
              <Button
                type="button"
                variant="secondary"
                disabled={page >= totalPages}
                onClick={() => updateParams({ page: page + 1 })}
              >
                Next
              </Button>
            </div>
          </div>
        </>
      )}
    </section>
  );
}
