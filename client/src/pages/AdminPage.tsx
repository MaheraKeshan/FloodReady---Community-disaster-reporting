import { FormEvent, useEffect, useState } from 'react';
import { isAxiosError } from 'axios';
import { AnimatePresence, LazyMotion, domAnimation, m, useReducedMotion } from 'framer-motion';
import {
  Activity,
  ArrowLeft,
  ArrowRight,
  ArrowDownToLine,
  Check,
  ClipboardList,
  HandHeart,
  LoaderCircle,
  LockKeyhole,
  Mail,
  LogOut,
  MapPinned,
  Radio,
  RefreshCw,
  ShieldCheck,
  TriangleAlert,
  X,
} from 'lucide-react';
import {
  getAdminIncidents,
  getAdminMe,
  getAdminRelief,
  getAdminStats,
  getApiErrorMessage,
  loginAdmin,
  logoutAdmin,
  updateIncidentStatus,
  deleteIncident,
  updateReliefStatus,
} from '../api';
import type {
  AdminStats,
  AdminUser,
  Incident,
  IncidentStatus,
  ReliefRequest,
  ReliefStatus,
} from '../types';
import StatusBadge from '../components/StatusBadge';
import AdminEvidenceReview from '../components/AdminEvidenceReview';
import '../styles/admin-dashboard.css';
import '../styles/admin-login.css';

export default function AdminPage() {
  const [user, setUser] = useState<AdminUser | null>(null);
  const [checking, setChecking] = useState(true);
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [loginError, setLoginError] = useState('');
  const [isSigningIn, setIsSigningIn] = useState(false);
  const reduceMotion = useReducedMotion();
  const [tab, setTab] = useState<'incidents' | 'relief'>('incidents');
  const [items, setItems] = useState<Incident[]>([]);
  const [relief, setRelief] = useState<ReliefRequest[]>([]);
  const [stats, setStats] = useState<AdminStats | null>(null);
  const [error, setError] = useState('');
  const [busyId, setBusyId] = useState('');

  async function load() {
    setError('');
    try {
      const [incidents, requests, summary] = await Promise.all([
        getAdminIncidents(),
        getAdminRelief(),
        getAdminStats(),
      ]);
      setItems(incidents);
      setRelief(requests);
      setStats(summary);
    } catch (error: unknown) {
      if (isAxiosError(error) && error.response?.status === 401) setUser(null);
      else setError('Could not load moderation data. Check the server and try refreshing.');
    }
  }

  useEffect(() => {
    getAdminMe()
      .then(setUser)
      .catch(() => setUser(null))
      .finally(() => setChecking(false));
  }, []);
  useEffect(() => {
    if (user) load();
  }, [user]);

  async function submitLogin(event: FormEvent) {
    event.preventDefault();
    setLoginError('');
    setIsSigningIn(true);
    try {
      const currentUser = await loginAdmin(email, password);
      setUser(currentUser);
      setPassword('');
    } catch (error: unknown) {
      setLoginError(getApiErrorMessage(error, 'Sign-in failed. Check the account configuration.'));
    } finally {
      setIsSigningIn(false);
    }
  }

  async function statusIncident(incident: Incident, status: IncidentStatus) {
    setBusyId(incident._id);
    setError('');
    try {
      const updated = await updateIncidentStatus(incident._id, status);
      setItems((current) => current.map((item) => (item._id === incident._id ? updated : item)));
      await load();
    } catch {
      setError('Status update failed. Please try again.');
    } finally {
      setBusyId('');
    }
  }

  async function remove(incident: Incident) {
    if (
      !window.confirm(
        'Reject and hide this incident from public results? The action will be recorded.',
      )
    )
      return;
    setBusyId(incident._id);
    try {
      await deleteIncident(incident._id);
      setItems((current) => current.filter((item) => item._id !== incident._id));
      await load();
    } catch {
      setError('The incident could not be rejected.');
    } finally {
      setBusyId('');
    }
  }

  async function statusRelief(request: ReliefRequest, status: ReliefStatus) {
    setBusyId(request._id);
    try {
      const updated = await updateReliefStatus(request._id, status);
      setRelief((current) => current.map((item) => (item._id === request._id ? updated : item)));
      await load();
    } catch {
      setError('Relief status update failed.');
    } finally {
      setBusyId('');
    }
  }

  async function signOut() {
    setError('');
    try {
      await logoutAdmin();
      setUser(null);
      setItems([]);
      setRelief([]);
    } catch {
      setError('Could not sign out. Check the connection and try again.');
    }
  }

  if (checking) return <main className="admin-loading">Checking administrator session…</main>;

  if (!user)
    return (
      <LazyMotion features={domAnimation} strict>
        <m.main
          className="admin-login-wrap"
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          transition={{ duration: reduceMotion ? 0.2 : 0.35 }}
        >
          <div className="login-window-bar" aria-hidden="true">
            <span />
            <span />
            <span />
            <small>FloodReady · Admin sign in</small>
          </div>
          <m.section
            className="admin-login-art"
            initial={{ opacity: 0, x: reduceMotion ? 0 : -18 }}
            animate={{ opacity: 1, x: 0 }}
            transition={{
              duration: reduceMotion ? 0.2 : 0.65,
              ease: [0.22, 1, 0.36, 1],
            }}
          >
            <m.div
              className="login-orbit"
              aria-hidden="true"
              animate={reduceMotion ? undefined : { x: [0, -14, 0], y: [0, -10, 0] }}
              transition={{ duration: 16, repeat: Infinity, ease: 'easeInOut' }}
            />
            <m.span
              className="login-orbit-dot"
              aria-hidden="true"
              animate={
                reduceMotion ? undefined : { scale: [0.94, 1.08, 0.94], opacity: [0.7, 1, 0.7] }
              }
              transition={{ duration: 4.5, repeat: Infinity, ease: 'easeInOut' }}
            />
            <m.div
              className="admin-login-intro"
              initial="hidden"
              animate="visible"
              variants={{
                hidden: {},
                visible: {
                  transition: {
                    staggerChildren: reduceMotion ? 0 : 0.11,
                    delayChildren: reduceMotion ? 0 : 0.16,
                  },
                },
              }}
            >
              <m.span
                className="eyebrow"
                variants={{
                  hidden: { opacity: 0, y: reduceMotion ? 0 : 9 },
                  visible: {
                    opacity: 1,
                    y: 0,
                    transition: { duration: reduceMotion ? 0.18 : 0.4 },
                  },
                }}
              >
                <ShieldCheck size={15} /> COMMUNITY HELP DESK
              </m.span>
              <m.h1
                variants={{
                  hidden: { opacity: 0, y: reduceMotion ? 0 : 12 },
                  visible: {
                    opacity: 1,
                    y: 0,
                    transition: { duration: reduceMotion ? 0.18 : 0.5 },
                  },
                }}
              >
                Ready when
                <br />
                <em>it matters.</em>
              </m.h1>
              <m.p
                variants={{
                  hidden: { opacity: 0, y: reduceMotion ? 0 : 9 },
                  visible: {
                    opacity: 1,
                    y: 0,
                    transition: { duration: reduceMotion ? 0.18 : 0.4 },
                  },
                }}
              >
                Check local reports and share trusted help information.
              </m.p>
              <m.div
                className="login-promise"
                variants={{
                  hidden: { opacity: 0, y: reduceMotion ? 0 : 9 },
                  visible: {
                    opacity: 1,
                    y: 0,
                    transition: { duration: reduceMotion ? 0.18 : 0.4 },
                  },
                }}
              >
                <span className="login-promise-icon">
                  <LockKeyhole size={17} />
                </span>
                <span>
                  <strong>Here to help</strong>
                  <small>We check each report and share updates.</small>
                </span>
              </m.div>
            </m.div>
            <m.div
              className="login-footer-note"
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              transition={{
                duration: reduceMotion ? 0.18 : 0.45,
                delay: reduceMotion ? 0 : 0.55,
              }}
            >
              <span className="login-footer-rule" />
              <span>FloodReady · Here to help our community.</span>
            </m.div>
          </m.section>
          <m.div
            className="admin-login-main"
            initial={{ opacity: 0, x: reduceMotion ? 0 : 14 }}
            animate={{ opacity: 1, x: 0 }}
            transition={{
              duration: reduceMotion ? 0.2 : 0.6,
              delay: reduceMotion ? 0 : 0.08,
              ease: [0.22, 1, 0.36, 1],
            }}
          >
            <m.form
              className="login-card"
              onSubmit={submitLogin}
              initial={{ opacity: 0, y: reduceMotion ? 0 : 13 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{
                duration: reduceMotion ? 0.2 : 0.55,
                delay: reduceMotion ? 0 : 0.18,
                ease: [0.22, 1, 0.36, 1],
              }}
            >
              <m.div
                className="admin-login-brand"
                initial={{ opacity: 0, y: reduceMotion ? 0 : 8 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{
                  duration: reduceMotion ? 0.18 : 0.45,
                  delay: reduceMotion ? 0 : 0.12,
                }}
              >
                <span className="brand-mark">
                  <MapPinned size={20} />
                </span>
                <span>
                  FloodReady
                  <small>Community response</small>
                </span>
              </m.div>
              <div className="login-card-heading">
                <span className="login-card-icon">
                  <ShieldCheck size={19} />
                </span>
                <span className="eyebrow-small">Admin sign in</span>
              </div>
              <h2>Welcome back.</h2>
              <p className="login-intro-copy">Sign in to FloodReady.</p>
              <label className="login-field">
                <span>Email address</span>
                <span className="login-input-wrap">
                  <Mail size={17} aria-hidden="true" />
                  <input
                    type="email"
                    required
                    autoComplete="username"
                    value={email}
                    onChange={(event) => setEmail(event.target.value)}
                    placeholder="you@example.com"
                  />
                </span>
              </label>
              <label className="login-field">
                <span>Password</span>
                <span className="login-input-wrap">
                  <LockKeyhole size={17} aria-hidden="true" />
                  <input
                    type="password"
                    required
                    autoComplete="current-password"
                    value={password}
                    onChange={(event) => setPassword(event.target.value)}
                    placeholder="Enter your password"
                  />
                </span>
              </label>
              <AnimatePresence mode="wait" initial={false}>
                {loginError && (
                  <m.div
                    key="login-error"
                    role="alert"
                    className="form-error login-error"
                    initial={reduceMotion ? { opacity: 1 } : { opacity: 0, y: -5 }}
                    animate={{ opacity: 1, y: 0 }}
                    exit={reduceMotion ? { opacity: 1 } : { opacity: 0, y: -5 }}
                    transition={{ duration: reduceMotion ? 0.18 : 0.2 }}
                  >
                    {loginError}
                  </m.div>
                )}
              </AnimatePresence>
              <button
                className="button button-primary full-width login-submit"
                disabled={isSigningIn}
              >
                {isSigningIn ? (
                  <>
                    <m.span
                      className="login-spinner"
                      aria-hidden="true"
                      animate={reduceMotion ? undefined : { rotate: 360 }}
                      transition={{ duration: 0.9, repeat: Infinity, ease: 'linear' }}
                    >
                      <LoaderCircle size={17} />
                    </m.span>
                    Signing in…
                  </>
                ) : (
                  <>
                    Sign in <ArrowRight size={17} />
                  </>
                )}
              </button>
              <div className="login-access-note">
                <LockKeyhole size={14} />
                <span>For admins only</span>
              </div>
              <a href="/" className="back-link">
                <ArrowLeft size={15} />
                Back to home
              </a>
            </m.form>
            <m.footer
              className="admin-login-mobile-footer"
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              transition={{
                duration: reduceMotion ? 0.18 : 0.4,
                delay: reduceMotion ? 0 : 0.4,
              }}
            >
              FloodReady · Here to help our community.
            </m.footer>
          </m.div>
        </m.main>
      </LazyMotion>
    );

  const pendingCount = items.filter((item) => item.status === 'pending_review').length;
  const summaryCards = [
    {
      label: 'Awaiting review',
      value: stats?.pendingIncidents ?? '—',
      Icon: TriangleAlert,
      tone: 'priority',
    },
    {
      label: 'Verified reports',
      value: stats?.verifiedIncidents ?? '—',
      Icon: ShieldCheck,
      tone: 'verified',
    },
    {
      label: 'Marked outdated',
      value: stats?.expiredIncidents ?? '—',
      Icon: Activity,
      tone: 'outdated',
    },
    {
      label: 'Relief in progress',
      value: stats?.openRelief ?? '—',
      Icon: HandHeart,
      tone: 'relief',
    },
  ];

  return (
    <main className="admin-layout admin-fielddesk">
      <aside className="admin-sidebar">
        <div className="admin-brand">
          <span className="brand-mark">
            <MapPinned size={18} />
          </span>
          <span>
            FloodReady<small>COMMUNITY FIELD DESK</small>
          </span>
        </div>
        <div className="admin-nav-label">OPERATIONS</div>
        <button
          aria-current={tab === 'incidents' ? 'page' : undefined}
          className={tab === 'incidents' ? 'admin-nav-item active' : 'admin-nav-item'}
          onClick={() => setTab('incidents')}
        >
          <ClipboardList size={17} /> Incident reports <span>{pendingCount}</span>
        </button>
        <button
          aria-current={tab === 'relief' ? 'page' : undefined}
          className={tab === 'relief' ? 'admin-nav-item active' : 'admin-nav-item'}
          onClick={() => setTab('relief')}
        >
          <HandHeart size={17} /> Relief requests
        </button>
        <a
          className="admin-nav-item"
          href="https://www.dmc.gov.lk/"
          target="_blank"
          rel="noreferrer"
        >
          <ShieldCheck size={17} /> Official sources <span className="nav-external">↗</span>
        </a>
        <div className="sidebar-brief">
          <span className="sidebar-brief-icon">
            <Radio size={16} />
          </span>
          <div>
            <strong>Community signal</strong>
            <small>Reports need human review before public verification.</small>
          </div>
        </div>
        <div className="admin-user">
          <div className="admin-avatar">
            {String(user.email || 'A')
              .slice(0, 1)
              .toUpperCase()}
          </div>
          <div className="admin-user-copy">
            <strong>{user.email}</strong>
            <small>Signed in · Administrator</small>
          </div>
          <button title="Sign out" aria-label="Sign out" onClick={signOut}>
            <LogOut size={16} />
          </button>
        </div>
      </aside>
      <section className="admin-content">
        <header className="admin-topbar">
          <div className="admin-heading-copy">
            <span className="admin-kicker">
              <span className="admin-live-dot" /> FIELD DESK <span>/</span> MODERATION
            </span>
            <h1>
              {tab === 'incidents' ? (
                <>
                  Community <em>reports</em>
                </>
              ) : (
                <>
                  Relief <em>coordination</em>
                </>
              )}
            </h1>
            <p>Local observations, reviewed with care before they shape the public picture.</p>
          </div>
          <div className="admin-header-actions">
            <span className="admin-shift-label">
              <ShieldCheck size={15} /> PRIVATE MODERATOR VIEW
            </span>
            <button className="button button-secondary admin-refresh" onClick={load}>
              <RefreshCw size={15} /> Refresh desk
            </button>
          </div>
        </header>
        <div className="admin-signal-strip">
          <div>
            <span className="signal-index">TODAY’S PRIORITY</span>
            <strong>
              {pendingCount
                ? `${pendingCount} report${pendingCount === 1 ? '' : 's'} waiting for review`
                : 'The review queue is clear'}
            </strong>
          </div>
          <span className="signal-note">
            <Radio size={15} /> Community-submitted · Not official warnings
          </span>
        </div>
        {error && (
          <div className="form-error" role="alert">
            {error}
          </div>
        )}
        <div className="admin-stats">
          {summaryCards.map(({ label, value, Icon, tone }, index) => (
            <article className={`admin-stat admin-stat-${tone}`} key={label}>
              <span className="admin-stat-index">0{index + 1} / FIELD METRIC</span>
              <div className="admin-stat-bottom">
                <div>
                  <span>{label}</span>
                  <strong>{value}</strong>
                </div>
                <i>
                  <Icon size={20} />
                </i>
              </div>
            </article>
          ))}
        </div>
        {tab === 'incidents' ? (
          <section className="admin-panel">
            <div className="panel-heading">
              <div>
                <span className="queue-overline">INCOMING / INCIDENTS</span>
                <h2>Review queue</h2>
                <p>Check each observation and its private evidence before changing status.</p>
              </div>
              <span className="subtle-count">
                <span className="queue-live-dot" />
                {items.length} reports
              </span>
            </div>
            <div className="admin-table-wrap">
              <table className="admin-table">
                <thead>
                  <tr>
                    <th>Incident</th>
                    <th>Area</th>
                    <th>Submitted</th>
                    <th>Status</th>
                    <th>Moderation actions</th>
                  </tr>
                </thead>
                <tbody>
                  {items.map((incident) => (
                    <tr key={incident._id}>
                      <td>
                        <strong>{incident.title}</strong>
                        <small>{incident.category.replaceAll('_', ' ')}</small>
                        <AdminEvidenceReview
                          incidentId={incident._id}
                          count={incident.evidenceCount || 0}
                        />
                      </td>
                      <td>
                        {incident.district}
                        <small>{incident.locationLabel}</small>
                      </td>
                      <td>
                        {incident.isDemo
                          ? 'Demo data'
                          : new Date(incident.createdAt).toLocaleString()}
                      </td>
                      <td>
                        <StatusBadge status={incident.status} />
                      </td>
                      <td>
                        <div className="table-actions">
                          {incident.status !== 'verified' && (
                            <button
                              disabled={busyId === incident._id}
                              className="action-button action-verify"
                              onClick={() => statusIncident(incident, 'verified')}
                              title="Mark verified"
                            >
                              <Check size={14} /> Verify
                            </button>
                          )}
                          {incident.status !== 'expired' && (
                            <button
                              disabled={busyId === incident._id}
                              className="action-button"
                              onClick={() => statusIncident(incident, 'expired')}
                              title="Mark outdated"
                            >
                              Outdated
                            </button>
                          )}
                          {incident.status !== 'resolved' && (
                            <button
                              disabled={busyId === incident._id}
                              className="action-button"
                              onClick={() => statusIncident(incident, 'resolved')}
                              title="Resolve"
                            >
                              Resolve
                            </button>
                          )}
                          <button
                            disabled={busyId === incident._id}
                            className="action-button action-reject"
                            onClick={() => remove(incident)}
                            title="Reject report"
                          >
                            <X size={14} />
                          </button>
                        </div>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
              {!items.length && (
                <div className="empty-state">No incident reports are available.</div>
              )}
            </div>
          </section>
        ) : (
          <section className="admin-panel">
            <div className="panel-heading">
              <div>
                <span className="queue-overline">INCOMING / ASSISTANCE</span>
                <h2>Community requests</h2>
                <p>Approve requests before publishing them to the public page.</p>
              </div>
              <span className="subtle-count">
                <span className="queue-live-dot" />
                {relief.length} requests
              </span>
            </div>
            <div className="admin-table-wrap">
              <table className="admin-table">
                <thead>
                  <tr>
                    <th>Request</th>
                    <th>Area</th>
                    <th>Priority</th>
                    <th>Status</th>
                    <th>Actions</th>
                  </tr>
                </thead>
                <tbody>
                  {relief.map((request) => (
                    <tr key={request._id}>
                      <td>
                        <strong>{request.title}</strong>
                        <small>
                          {request.needType} · {request.quantity || 'Quantity not specified'}
                        </small>
                      </td>
                      <td>
                        {request.district}
                        <small>{request.locationLabel}</small>
                      </td>
                      <td>{request.priority}</td>
                      <td>
                        <StatusBadge status={request.status} />
                      </td>
                      <td>
                        <div className="table-actions">
                          {request.status === 'pending_review' && (
                            <button
                              className="action-button action-verify"
                              disabled={busyId === request._id}
                              onClick={() => statusRelief(request, 'open')}
                            >
                              Approve
                            </button>
                          )}
                          {request.status !== 'coordinating' && request.status !== 'fulfilled' && (
                            <button
                              className="action-button"
                              disabled={busyId === request._id}
                              onClick={() => statusRelief(request, 'coordinating')}
                            >
                              Coordinate
                            </button>
                          )}
                          {request.status !== 'fulfilled' && (
                            <button
                              className="action-button action-verify"
                              disabled={busyId === request._id}
                              onClick={() => statusRelief(request, 'fulfilled')}
                            >
                              Fulfilled
                            </button>
                          )}
                        </div>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
              {!relief.length && (
                <div className="empty-state">No assistance requests are available.</div>
              )}
            </div>
          </section>
        )}
        <div className="admin-audit-note">
          <ShieldCheck size={17} />
          <span>
            Every status transition is timestamped. Platform verification is not government
            endorsement.
          </span>
          <ArrowDownToLine size={16} />
        </div>
      </section>
    </main>
  );
}
