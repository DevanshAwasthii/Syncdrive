import { useEffect, useMemo, useRef, useState } from 'react';
import {
  Activity,
  AlertCircle,
  ArrowDownToLine,
  ArrowLeft,
  ArrowRight,
  Check,
  CheckCircle2,
  ChevronDown,
  CircleHelp,
  Clock3,
  Cloud,
  Command,
  Download,
  File,
  FileArchive,
  FileAudio,
  FileImage,
  FileText,
  FileVideo,
  Grid2X2,
  HardDrive,
  LayoutDashboard,
  List,
  LoaderCircle,
  LogOut,
  Menu,
  MoreHorizontal,
  Plus,
  RefreshCw,
  Search,
  Settings,
  ShieldCheck,
  SlidersHorizontal,
  Sparkles,
  Trash2,
  Upload,
  UserRound,
  X,
} from 'lucide-react';
import {
  api,
  clearAccessToken,
  formatBytes,
  formatDate,
  getAccessToken,
  saveAccessToken,
} from './api.js';

const IDENTITY_KEY = 'syncdrive.identity';

const navItems = [
  { id: 'dashboard', label: 'Overview', icon: LayoutDashboard, group: 'Workspace' },
  { id: 'files', label: 'My files', icon: HardDrive, group: 'Workspace' },
  { id: 'versions', label: 'Version history', icon: Clock3, group: 'Workspace' },
  { id: 'trash', label: 'Trash', icon: Trash2, group: 'Workspace' },
  { id: 'activity', label: 'Sync activity', icon: Activity, group: 'Manage' },
  { id: 'settings', label: 'Settings', icon: Settings, group: 'Manage' },
];

function initialIdentity() {
  try {
    return JSON.parse(localStorage.getItem(IDENTITY_KEY) || '{}');
  } catch {
    return {};
  }
}

function App() {
  const [token, setToken] = useState(getAccessToken());
  const [identity, setIdentity] = useState(initialIdentity);
  const [page, setPage] = useState('dashboard');
  const [mobileNavOpen, setMobileNavOpen] = useState(false);

  useEffect(() => {
    const signOutExpiredSession = () => {
      clearAccessToken();
      localStorage.removeItem(IDENTITY_KEY);
      setToken(null);
      setIdentity({});
    };
    window.addEventListener('syncdrive:unauthorized', signOutExpiredSession);
    return () => window.removeEventListener('syncdrive:unauthorized', signOutExpiredSession);
  }, []);

  function handleAuthenticated(accessToken, user) {
    saveAccessToken(accessToken);
    localStorage.setItem(IDENTITY_KEY, JSON.stringify(user));
    setIdentity(user);
    setToken(accessToken);
    setPage('dashboard');
  }

  function handleSignOut() {
    clearAccessToken();
    localStorage.removeItem(IDENTITY_KEY);
    setToken(null);
    setIdentity({});
  }

  if (!token) {
    return <AuthPage onAuthenticated={handleAuthenticated} />;
  }

  return (
    <div className="app-shell">
      {mobileNavOpen && <button className="nav-scrim" aria-label="Close navigation" onClick={() => setMobileNavOpen(false)} />}
      <Sidebar
        activePage={page}
        onNavigate={(nextPage) => {
          setPage(nextPage);
          setMobileNavOpen(false);
        }}
        onSignOut={handleSignOut}
        identity={identity}
        mobileOpen={mobileNavOpen}
      />
      <main className="main-area">
        <header className="topbar">
          <button className="icon-button mobile-menu" aria-label="Open navigation" onClick={() => setMobileNavOpen(true)}>
            <Menu size={19} />
          </button>
          <div className="breadcrumb"><span>SyncDrive</span><span className="crumb-slash">/</span><strong>{pageTitle(page)}</strong></div>
          <div className="topbar-actions">
            <span className="connection-indicator"><ShieldCheck size={14} /> JWT protected</span>
            <button className="help-button" title="SyncDrive help"><CircleHelp size={17} /></button>
            <div className="avatar">{(identity.username || identity.email || 'S').slice(0, 1).toUpperCase()}</div>
          </div>
        </header>
        <div className="page-content" key={page}>
          {page === 'dashboard' && <Dashboard onNavigate={setPage} identity={identity} />}
          {page === 'files' && <FilesPage />}
          {page === 'versions' && <VersionsPage />}
          {page === 'trash' && <PlaceholderPage kind="trash" />}
          {page === 'activity' && <PlaceholderPage kind="activity" />}
          {page === 'settings' && <SettingsPage identity={identity} />}
        </div>
      </main>
    </div>
  );
}

function pageTitle(page) {
  return navItems.find((item) => item.id === page)?.label || 'Overview';
}

function Sidebar({ activePage, onNavigate, onSignOut, identity, mobileOpen }) {
  const groups = [...new Set(navItems.map((item) => item.group))];
  return (
    <aside className={`sidebar ${mobileOpen ? 'sidebar-open' : ''}`}>
      <div className="brand">
        <div className="brand-mark"><Command size={19} strokeWidth={2.2} /></div>
        <span>sync<span className="brand-light">drive</span></span>
        <span className="brand-version">BETA</span>
      </div>
      <div className="workspace-switcher">
        <div className="workspace-icon"><HardDrive size={17} /></div>
        <div className="workspace-copy"><strong>My workspace</strong><span>Personal space</span></div>
        <ChevronDown size={15} className="muted-icon" />
      </div>
      <nav className="main-nav" aria-label="Main navigation">
        {groups.map((group) => (
          <div className="nav-group" key={group}>
            <div className="nav-label">{group}</div>
            {navItems.filter((item) => item.group === group).map(({ id, label, icon: Icon }) => (
              <button key={id} className={`nav-item ${activePage === id ? 'nav-item-active' : ''}`} onClick={() => onNavigate(id)}>
                <Icon size={17} strokeWidth={1.8} /><span>{label}</span>
                {id === 'activity' && <span className="nav-beta">Agent</span>}
              </button>
            ))}
          </div>
        ))}
      </nav>
      <div className="sidebar-bottom">
        <div className="agent-card">
          <div className="agent-card-top"><span className="agent-mark"><RefreshCw size={14} /></span><span className="agent-disconnected">Not connected</span></div>
          <strong>Local agent</strong>
          <p>Connect your desktop agent to sync this workspace.</p>
          <button className="agent-link" onClick={() => onNavigate('activity')}>Learn about sync <ArrowRight size={13} /></button>
        </div>
        <div className="sidebar-user">
          <div className="avatar avatar-small">{(identity.username || identity.email || 'S').slice(0, 1).toUpperCase()}</div>
          <div className="user-copy"><strong>{identity.username || identity.email || 'Your account'}</strong><span>{identity.email || 'Signed in'}</span></div>
          <button className="icon-button logout-button" title="Sign out" onClick={onSignOut}><LogOut size={16} /></button>
        </div>
      </div>
    </aside>
  );
}

function AuthPage({ onAuthenticated }) {
  const [mode, setMode] = useState('login');
  const [form, setForm] = useState({ username: '', email: '', password: '' });
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');
  const isRegister = mode === 'register';

  async function submit(event) {
    event.preventDefault();
    setError('');
    setBusy(true);
    try {
      const result = isRegister
        ? await api.register(form)
        : await api.login({ email: form.email, password: form.password });
      if (!result?.accessToken) throw new Error('The server response did not include an access token.');
      onAuthenticated(result.accessToken, {
        email: form.email,
        username: isRegister ? form.username : '',
      });
    } catch (requestError) {
      setError(requestError.message || 'Unable to authenticate. Please try again.');
    } finally {
      setBusy(false);
    }
  }

  return (
    <div className="auth-layout">
      <section className="auth-art">
        <div className="auth-art-glow" />
        <div className="auth-art-content">
          <div className="brand auth-brand"><div className="brand-mark"><Command size={19} /></div><span>sync<span className="brand-light">drive</span></span></div>
          <div className="auth-message">
            <div className="eyebrow"><span className="eyebrow-dot" /> YOUR FILES, IN SYNC</div>
            <h1>Your workspace.<br /><span>Your rules.</span></h1>
            <p>Your laptop stays the source of truth. SyncDrive keeps your files available wherever you need them.</p>
          </div>
          <div className="auth-feature-row">
            <div className="auth-feature-icon"><HardDrive size={16} /></div><div><strong>Local-first by design</strong><span>Your files begin on your device</span></div>
          </div>
          <div className="art-orbit orbit-one" /><div className="art-orbit orbit-two" />
          <div className="sync-illustration">
            <div className="illustration-window">
              <div className="window-top"><i /><i /><i /><span>My workspace</span></div>
              <div className="illustration-file"><div className="file-thumb thumb-violet"><FileText size={17} /></div><div><strong>Project brief.pdf</strong><span>Updated just now</span></div><CheckCircle2 size={16} className="success-icon" /></div>
              <div className="illustration-file"><div className="file-thumb thumb-blue"><FileImage size={17} /></div><div><strong>Brand assets</strong><span>On this device</span></div><HardDrive size={15} className="muted-icon" /></div>
              <div className="illustration-sync"><span className="sync-pulse" /><span>Ready when you are</span><span className="sync-line" /></div>
            </div>
            <div className="floating-badge"><ShieldCheck size={14} /> Private workspace</div>
          </div>
          <div className="auth-footer">Built for your files. Ready for your desktop agent.</div>
        </div>
      </section>
      <section className="auth-form-side">
        <div className="auth-mobile-brand brand"><div className="brand-mark"><Command size={18} /></div><span>sync<span className="brand-light">drive</span></span></div>
        <div className="auth-form-wrap">
          <div className="auth-form-heading">
            <span className="section-kicker">WELCOME {isRegister ? 'ABOARD' : 'BACK'}</span>
            <h2>{isRegister ? 'Create your account' : 'Sign in to SyncDrive'}</h2>
            <p>{isRegister ? 'Set up your personal workspace in seconds.' : 'Your files are right where you left them.'}</p>
          </div>
          <form onSubmit={submit} className="auth-form">
            {isRegister && <label className="field-label">Username<div className="input-wrap"><UserRound size={17} /><input autoComplete="username" required minLength={3} maxLength={50} placeholder="How should we call you?" value={form.username} onChange={(event) => setForm({ ...form, username: event.target.value })} /></div></label>}
            <label className="field-label">Email address<div className="input-wrap"><span className="input-at">@</span><input type="email" autoComplete="email" required placeholder="you@example.com" value={form.email} onChange={(event) => setForm({ ...form, email: event.target.value })} /></div></label>
            <label className="field-label">Password<div className="input-wrap"><ShieldCheck size={17} /><input type="password" autoComplete={isRegister ? 'new-password' : 'current-password'} required minLength={isRegister ? 8 : undefined} placeholder={isRegister ? 'At least 8 characters' : 'Enter your password'} value={form.password} onChange={(event) => setForm({ ...form, password: event.target.value })} /></div></label>
            {error && <div className="form-error"><AlertCircle size={16} />{error}</div>}
            <button className="button button-primary auth-submit" disabled={busy}>{busy ? <LoaderCircle size={17} className="spin" /> : null}{isRegister ? 'Create account' : 'Sign in'}<ArrowRight size={16} /></button>
          </form>
          <div className="auth-switch">{isRegister ? 'Already have an account?' : 'New to SyncDrive?'} <button onClick={() => { setError(''); setMode(isRegister ? 'login' : 'register'); }}> {isRegister ? 'Sign in' : 'Create an account'}</button></div>
          <div className="auth-safe"><ShieldCheck size={14} /> Your account is secured with JWT authentication</div>
        </div>
        <div className="auth-bottom-note"><span>SYNC YOUR WAY</span><span className="auth-bottom-separator" />Local-first cloud access</div>
      </section>
    </div>
  );
}

function useFiles() {
  const [files, setFiles] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [reloadKey, setReloadKey] = useState(0);

  useEffect(() => {
    let active = true;
    setLoading(true);
    setError('');
    api.listFiles()
      .then((result) => {
        if (active) setFiles(Array.isArray(result) ? result : []);
      })
      .catch((requestError) => {
        if (active) setError(requestError.message || 'Unable to load files.');
      })
      .finally(() => {
        if (active) setLoading(false);
      });
    return () => { active = false; };
  }, [reloadKey]);

  return { files, loading, error, reload: () => setReloadKey((key) => key + 1) };
}

function Dashboard({ onNavigate, identity }) {
  const { files, loading, error, reload } = useFiles();
  const totalBytes = useMemo(() => files.reduce((total, file) => total + (Number(file.fileSize) || 0), 0), [files]);
  const recent = [...files].sort((a, b) => new Date(b.createdAt || 0) - new Date(a.createdAt || 0)).slice(0, 4);

  return (
    <>
      <div className="page-heading dashboard-heading">
        <div><div className="section-kicker">YOUR PERSONAL SPACE</div><h1>Good to see you{identity.username ? `, ${identity.username}` : ''}<span className="heading-period">.</span></h1><p>Your workspace, organized and ready when you are.</p></div>
        <button className="button button-secondary" onClick={reload}><RefreshCw size={15} /> Refresh</button>
      </div>
      <section className="hero-panel">
        <div className="hero-content">
          <div className="hero-label"><span className="hero-label-dot" /> LOCAL-FIRST WORKSPACE</div>
          <h2>Your laptop is<br />the <span>source of truth.</span></h2>
          <p>SyncDrive is built around your local workspace. Connect the desktop agent when it’s available to keep your devices in sync.</p>
          <button className="hero-link" onClick={() => onNavigate('activity')}>Explore sync activity <ArrowRight size={15} /></button>
        </div>
        <div className="hero-art" aria-hidden="true">
          <div className="hero-ring ring-a" /><div className="hero-ring ring-b" />
          <div className="device-card laptop-card"><div className="device-head"><span className="device-dot" /><span>THIS DEVICE</span><span className="device-online">LOCAL</span></div><div className="device-body"><div className="device-folder"><FileText size={19} /></div><div><strong>My workspace</strong><span>Primary folder</span></div></div><div className="device-foot"><span /><span /><span /></div></div>
          <div className="cloud-connector"><span /><span /><span /><ArrowRight size={15} /></div>
          <div className="device-card cloud-card"><div className="cloud-symbol"><Cloud size={21} /></div><strong>SyncDrive</strong><span>Remote access</span><div className="cloud-state"><span className="status-dot status-muted" />Agent not connected</div></div>
          <div className="hero-spark"><Sparkles size={16} /></div>
        </div>
      </section>
      <section className="stats-grid">
        <StatCard label="VISIBLE FILES" value={loading ? '—' : files.length.toLocaleString()} detail="Available in your workspace" icon={File} />
        <StatCard label="VISIBLE STORAGE" value={loading ? '—' : formatBytes(totalBytes)} detail="Based on listed files" icon={HardDrive} />
        <StatCard label="SYNC AGENT" value="Not connected" detail="Desktop agent integration" icon={RefreshCw} tone="warning" />
      </section>
      {error && <InlineError message={error} onRetry={reload} />}
      <section className="dashboard-lower">
        <div className="panel recent-panel">
          <div className="panel-heading"><div><h3>Recently added</h3><p>Your latest files in SyncDrive</p></div><button className="text-button" onClick={() => onNavigate('files')}>All files <ArrowRight size={14} /></button></div>
          {loading ? <LoadingState label="Loading your files" /> : error ? <div className="subtle-empty">Recent files are unavailable until the connection is restored.</div> : recent.length ? <div className="recent-list">{recent.map((file) => <FileRow key={file.id} file={file} compact />)}</div> : <EmptyState icon={File} title="Your workspace is ready" text="Upload a file to start building your SyncDrive workspace." action={<button className="text-button" onClick={() => onNavigate('files')}>Open My Files <ArrowRight size={14} /></button>} />}
        </div>
        <div className="panel storage-panel">
          <div className="panel-heading"><div><h3>Storage overview</h3><p>Space occupied by visible files</p></div><span className="storage-icon"><HardDrive size={16} /></span></div>
          <div className="storage-number">{loading ? '—' : formatBytes(totalBytes)}</div>
          <div className="storage-caption">in {loading ? '—' : files.length} visible files</div>
          <div className="storage-divider" />
          <div className="storage-info"><span>Storage quota</span><span className="unavailable-label">Not provided by API</span></div>
          <p className="storage-note">Your account’s storage limit will appear here when a quota endpoint is available.</p>
        </div>
      </section>
    </>
  );
}

function StatCard({ label, value, detail, icon: Icon, tone }) {
  return <div className="stat-card"><div className={`stat-icon ${tone === 'warning' ? 'stat-icon-warning' : ''}`}><Icon size={17} /></div><div className="stat-label">{label}</div><div className="stat-value">{value}</div><div className="stat-detail">{detail}</div></div>;
}

function FilesPage() {
  const { files, loading, error, reload } = useFiles();
  const [query, setQuery] = useState('');
  const [view, setView] = useState('grid');
  const [busyId, setBusyId] = useState('');
  const [notice, setNotice] = useState(null);
  const [uploading, setUploading] = useState(false);
  const uploadRef = useRef(null);
  const visibleFiles = useMemo(() => files.filter((file) => (file.fileName || '').toLowerCase().includes(query.toLowerCase())), [files, query]);

  async function upload(selectedFiles) {
    if (!selectedFiles?.length) return;
    setUploading(true);
    setNotice(null);
    const failures = [];
    for (const file of selectedFiles) {
      try {
        await api.uploadFile(file);
      } catch (requestError) {
        failures.push(`${file.name}: ${requestError.message}`);
      }
    }
    setUploading(false);
    if (failures.length) setNotice({ type: 'error', text: failures.join(' · ') });
    else setNotice({ type: 'success', text: `${selectedFiles.length} file${selectedFiles.length === 1 ? '' : 's'} uploaded.` });
    reload();
  }

  async function download(file) {
    setBusyId(file.id);
    setNotice(null);
    try {
      const result = await api.downloadFile(file.id);
      const url = URL.createObjectURL(result.blob);
      const anchor = document.createElement('a');
      anchor.href = url;
      anchor.download = result.fileName || file.fileName || 'download';
      anchor.click();
      window.setTimeout(() => URL.revokeObjectURL(url), 1000);
    } catch (requestError) {
      setNotice({ type: 'error', text: requestError.message });
    } finally {
      setBusyId('');
    }
  }

  async function remove(file) {
    if (!window.confirm(`Move “${file.fileName}” to trash?`)) return;
    setBusyId(file.id);
    setNotice(null);
    try {
      await api.deleteFile(file.id);
      setNotice({ type: 'success', text: 'File moved to trash.' });
      reload();
    } catch (requestError) {
      setNotice({ type: 'error', text: requestError.message });
    } finally {
      setBusyId('');
    }
  }

  return (
    <>
      <div className="page-heading files-heading">
        <div><div className="section-kicker">YOUR WORKSPACE</div><h1>My files<span className="heading-period">.</span></h1><p>Manage the files available in your SyncDrive workspace.</p></div>
        <button className="button button-primary" onClick={() => uploadRef.current?.click()} disabled={uploading}><Upload size={16} />{uploading ? 'Uploading…' : 'Upload files'}</button>
        <input ref={uploadRef} className="visually-hidden" type="file" multiple onChange={(event) => { upload(event.target.files); event.target.value = ''; }} />
      </div>
      <div className="toolbar">
        <label className="search-box"><Search size={16} /><input value={query} onChange={(event) => setQuery(event.target.value)} placeholder="Search files..." /></label>
        <div className="toolbar-actions"><span className="file-count">{loading ? 'Loading…' : `${visibleFiles.length} ${visibleFiles.length === 1 ? 'file' : 'files'}`}</span><button className={`view-toggle ${view === 'grid' ? 'toggle-active' : ''}`} title="Grid view" onClick={() => setView('grid')}><Grid2X2 size={16} /></button><button className={`view-toggle ${view === 'list' ? 'toggle-active' : ''}`} title="List view" onClick={() => setView('list')}><List size={17} /></button><button className="icon-button filter-button" title="Refresh files" onClick={reload}><RefreshCw size={16} /></button></div>
      </div>
      {notice && <Notice notice={notice} onDismiss={() => setNotice(null)} />}
      {error && <InlineError message={error} onRetry={reload} />}
      {loading ? <LoadingState label="Loading your files" /> : error ? null : visibleFiles.length === 0 ? (
        <EmptyState icon={query ? Search : File} title={query ? 'No matching files' : 'Nothing here yet'} text={query ? 'Try another search term.' : 'Upload files here to make them available through SyncDrive.'} action={!query ? <button className="button button-secondary" onClick={() => uploadRef.current?.click()}><Plus size={15} /> Add your first file</button> : null} />
      ) : view === 'grid' ? (
        <div className="file-grid">{visibleFiles.map((file, index) => <FileCard key={file.id} file={file} index={index} busy={busyId === file.id} onDownload={() => download(file)} onDelete={() => remove(file)} onRename={() => setNotice({ type: 'info', text: 'Rename is not available yet: the backend does not expose a rename endpoint.' })} />)}</div>
      ) : (
        <div className="file-table-wrap"><table className="file-table"><thead><tr><th>Name</th><th>Added</th><th>Size</th><th>Type</th><th /></tr></thead><tbody>{visibleFiles.map((file) => <tr key={file.id}><td><div className="table-file-name"><FileGlyph file={file} /><span>{file.fileName}</span></div></td><td>{formatDate(file.createdAt)}</td><td>{formatBytes(file.fileSize)}</td><td>{file.contentType || 'Unknown'}</td><td><FileActions busy={busyId === file.id} onDownload={() => download(file)} onDelete={() => remove(file)} onRename={() => setNotice({ type: 'info', text: 'Rename is not available yet: the backend does not expose a rename endpoint.' })} /></td></tr>)}</tbody></table></div>
      )}
      <div className="files-footer"><span><ShieldCheck size={14} /> Files stored on your SyncDrive server</span><span>{files.length} visible</span></div>
    </>
  );
}

function FileCard({ file, index, busy, onDownload, onDelete, onRename }) {
  const [menuOpen, setMenuOpen] = useState(false);
  return (
    <article className="file-card" style={{ '--card-index': index }}>
      <div className="file-card-top"><FileGlyph file={file} large /><button className="icon-button file-more" aria-label={`Actions for ${file.fileName}`} onClick={() => setMenuOpen(!menuOpen)}><MoreHorizontal size={18} /></button>{menuOpen && <FileActionsMenu onDownload={onDownload} onDelete={onDelete} onRename={onRename} onClose={() => setMenuOpen(false)} />}</div>
      <div className="file-card-name" title={file.fileName}>{file.fileName}</div>
      <div className="file-card-meta"><span>{formatBytes(file.fileSize)}</span><span className="meta-dot" /><span>{formatDate(file.createdAt)}</span></div>
      <div className="file-card-bottom"><span className="file-type-label">{file.contentType?.split('/')[1]?.toUpperCase() || file.fileName?.split('.').pop()?.toUpperCase() || 'FILE'}</span><div className="card-actions"><button className="icon-button" disabled={busy} title="Download" onClick={onDownload}>{busy ? <LoaderCircle size={15} className="spin" /> : <Download size={15} />}</button><button className="icon-button" title="More actions" onClick={() => setMenuOpen(!menuOpen)}><MoreHorizontal size={17} /></button></div></div>
    </article>
  );
}

function FileActions({ busy, onDownload, onDelete, onRename }) {
  return <div className="table-actions"><button className="icon-button" title="Download" disabled={busy} onClick={onDownload}>{busy ? <LoaderCircle size={15} className="spin" /> : <Download size={15} />}</button><button className="icon-button" title="Rename (not available)" onClick={onRename}><SlidersHorizontal size={15} /></button><button className="icon-button danger-hover" title="Move to trash" disabled={busy} onClick={onDelete}><Trash2 size={15} /></button></div>;
}

function FileActionsMenu({ onDownload, onDelete, onRename, onClose }) {
  return <div className="file-menu"><button onClick={() => { onDownload(); onClose(); }}><ArrowDownToLine size={15} />Download</button><button onClick={() => { onRename(); onClose(); }}><SlidersHorizontal size={15} />Rename <span className="menu-unavailable">Unavailable</span></button><button className="menu-danger" onClick={() => { onDelete(); onClose(); }}><Trash2 size={15} />Move to trash</button></div>;
}

function FileGlyph({ file, large = false }) {
  const name = (file.fileName || '').toLowerCase();
  const type = (file.contentType || '').toLowerCase();
  let Icon = FileText;
  let color = 'violet';
  if (type.startsWith('image/') || /\.(png|jpe?g|gif|svg|webp)$/.test(name)) { Icon = FileImage; color = 'pink'; }
  else if (type.startsWith('video/') || /\.(mp4|mov|webm)$/.test(name)) { Icon = FileVideo; color = 'blue'; }
  else if (type.startsWith('audio/') || /\.(mp3|wav|flac)$/.test(name)) { Icon = FileAudio; color = 'orange'; }
  else if (/\.(zip|rar|7z|tar|gz)$/.test(name)) { Icon = FileArchive; color = 'yellow'; }
  else if (/\.(pdf|doc|docx|txt|md)$/.test(name)) { Icon = FileText; color = 'violet'; }
  return <span className={`file-glyph glyph-${color} ${large ? 'file-glyph-large' : ''}`}><Icon size={large ? 22 : 17} strokeWidth={1.8} /></span>;
}

function VersionsPage() {
  const { files, loading, error, reload } = useFiles();
  const [selectedId, setSelectedId] = useState('');
  const [uploading, setUploading] = useState(false);
  const [notice, setNotice] = useState(null);
  const inputRef = useRef(null);
  const selectedFile = files.find((file) => file.id === selectedId);

  async function uploadVersion(event) {
    const file = event.target.files?.[0];
    event.target.value = '';
    if (!file || !selectedFile) return;
    setUploading(true);
    setNotice(null);
    try {
      await api.uploadVersion(selectedFile.id, file);
      setNotice({ type: 'success', text: `Uploaded a new version of ${selectedFile.fileName}.` });
      reload();
    } catch (requestError) {
      setNotice({ type: 'error', text: requestError.message });
    } finally {
      setUploading(false);
    }
  }

  return (
    <>
      <PageIntro eyebrow="FILE MANAGEMENT" title="Version history" description="Keep an eye on how your files evolve over time." />
      <div className="feature-notice"><Clock3 size={17} /><div><strong>Version history listing is not available yet</strong><span>The backend accepts new file versions, but does not expose version history or restore endpoints.</span></div><span className="api-tag">API GAP</span></div>
      {notice && <Notice notice={notice} onDismiss={() => setNotice(null)} />}
      {error && <InlineError message={error} onRetry={reload} />}
      <div className="panel version-panel">
        <div className="panel-heading"><div><h3>Upload a new version</h3><p>This uses the existing version upload endpoint.</p></div><span className="version-badge"><Check size={13} /> Available</span></div>
        <div className="version-form-row"><label className="field-label version-select-label">Choose a file<select value={selectedId} onChange={(event) => setSelectedId(event.target.value)} disabled={loading || !files.length}><option value="">{loading ? 'Loading files…' : 'Select a file in your workspace'}</option>{files.map((file) => <option key={file.id} value={file.id}>{file.fileName}</option>)}</select></label><button className="button button-secondary" disabled={!selectedFile || uploading} onClick={() => inputRef.current?.click()}><Upload size={15} />{uploading ? 'Uploading…' : 'Choose replacement file'}</button><input ref={inputRef} className="visually-hidden" type="file" onChange={uploadVersion} /></div>
        {selectedFile && <div className="selected-file-note"><FileGlyph file={selectedFile} /><span>New upload will be saved as a version of <strong>{selectedFile.fileName}</strong>.</span></div>}
      </div>
      <div className="placeholder-box version-placeholder"><div className="placeholder-icon"><Clock3 size={19} /></div><h3>Your version timeline will live here</h3><p>Version list, timestamps, and restore controls need additional backend endpoints. No versions are fabricated or displayed.</p><button className="text-button" onClick={reload}>Refresh files <RefreshCw size={14} /></button></div>
    </>
  );
}

function PlaceholderPage({ kind }) {
  const isTrash = kind === 'trash';
  const title = isTrash ? 'Trash' : 'Sync activity';
  const Icon = isTrash ? Trash2 : Activity;
  return (
    <>
      <PageIntro eyebrow={isTrash ? 'FILE MANAGEMENT' : 'DEVICE SYNC'} title={title} description={isTrash ? 'Deleted items can be restored when the backend exposes a trash listing.' : 'See what your desktop agent is working on, all in one place.'} />
      <div className="feature-notice"><Icon size={17} /><div><strong>{isTrash ? 'Trash listing is not available yet' : 'Desktop agent is not connected'}</strong><span>{isTrash ? 'Files can be soft-deleted, but the API does not provide a way to list deleted files.' : 'Pending, completed, and failed operations will appear once the Java desktop agent and activity API are integrated.'}</span></div><span className="api-tag">{isTrash ? 'API GAP' : 'FUTURE'}</span></div>
      <div className="placeholder-box large-placeholder"><div className="placeholder-illustration"><div className="placeholder-illustration-circle"><Icon size={24} /></div><span className="placeholder-orbit orbit-left" /><span className="placeholder-orbit orbit-right" /></div><div className="section-kicker">{isTrash ? 'NOT CONNECTED TO LISTING API' : 'READY FOR THE DESKTOP AGENT'}</div><h3>{isTrash ? 'No deleted items to show' : 'Your sync feed will appear here'}</h3><p>{isTrash ? 'The current API supports restoring a known file ID, but there is no endpoint to discover what is in the trash.' : 'SyncDrive keeps your local workspace as the primary copy. This web app does not run or simulate a local sync agent.'}</p><div className="placeholder-checks"><span><CheckCircle2 size={15} /> No fake activity</span><span><CheckCircle2 size={15} /> Agent stays outside the web app</span></div></div>
    </>
  );
}

function SettingsPage({ identity }) {
  return (
    <>
      <PageIntro eyebrow="YOUR ACCOUNT" title="Settings" description="Your SyncDrive account and workspace preferences." />
      <div className="settings-grid">
        <div className="panel settings-account"><div className="settings-icon"><UserRound size={18} /></div><div className="settings-section-head"><h3>Account</h3><p>Signed-in account details</p></div><div className="settings-row"><span>Email address</span><strong>{identity.email || 'Not available'}</strong></div><div className="settings-row"><span>Username</span><strong>{identity.username || 'Not provided by login API'}</strong></div><div className="settings-row"><span>Authentication</span><span className="settings-value-ok"><ShieldCheck size={14} /> JWT session</span></div></div>
        <div className="panel settings-account"><div className="settings-icon settings-icon-violet"><SlidersHorizontal size={18} /></div><div className="settings-section-head"><h3>Workspace</h3><p>Local-first sync preferences</p></div><div className="settings-row"><span>Sync agent</span><span className="unavailable-label">Not connected</span></div><div className="settings-row"><span>Storage quota</span><span className="unavailable-label">API unavailable</span></div><div className="settings-row"><span>Profile updates</span><span className="unavailable-label">API unavailable</span></div><p className="settings-footnote">Settings that require backend support are shown as unavailable rather than simulated.</p></div>
      </div>
    </>
  );
}

function PageIntro({ eyebrow, title, description }) {
  return <div className="page-heading"><div><div className="section-kicker">{eyebrow}</div><h1>{title}<span className="heading-period">.</span></h1><p>{description}</p></div></div>;
}

function FileRow({ file }) {
  return <div className="recent-row"><FileGlyph file={file} /><div className="recent-file-copy"><strong>{file.fileName}</strong><span>{formatDate(file.createdAt)}</span></div><span className="recent-file-size">{formatBytes(file.fileSize)}</span><ArrowRight size={14} className="recent-row-arrow" /></div>;
}

function LoadingState({ label }) {
  return <div className="loading-state"><LoaderCircle size={19} className="spin" /><span>{label}…</span></div>;
}

function InlineError({ message, onRetry }) {
  return <div className="inline-error"><AlertCircle size={17} /><span>{message}</span><button onClick={onRetry}>Try again</button></div>;
}

function Notice({ notice, onDismiss }) {
  const Icon = notice.type === 'success' ? CheckCircle2 : notice.type === 'error' ? AlertCircle : CircleHelp;
  return <div className={`inline-notice notice-${notice.type}`}><Icon size={16} /><span>{notice.text}</span><button className="icon-button" aria-label="Dismiss message" onClick={onDismiss}><X size={15} /></button></div>;
}

function EmptyState({ icon: Icon, title, text, action }) {
  return <div className="empty-state"><div className="empty-icon"><Icon size={20} /></div><h3>{title}</h3><p>{text}</p>{action}</div>;
}

export default App;
