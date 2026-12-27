import { useState } from 'react';
import { NavLink, Outlet, useNavigate } from 'react-router-dom';
import { Activity, CheckSquare2, CircleHelp, Command, LayoutDashboard, LogOut, Menu, X } from 'lucide-react';
import { useAuth } from '../context/AuthContext';

function initials(name = '') {
  return name.trim().split(/\s+/).slice(0, 2).map((part) => part[0]?.toUpperCase()).join('') || 'TF';
}

export default function AppLayout() {
  const { user, signOut } = useAuth();
  const navigate = useNavigate();
  const [menuOpen, setMenuOpen] = useState(false);
  const [helpOpen, setHelpOpen] = useState(false);
  const [loggingOut, setLoggingOut] = useState(false);

  async function logout() {
    setLoggingOut(true);
    try { await signOut(); } catch { /* Local session is already cleared. */ }
    navigate('/login', { replace: true });
  }

  return <div className="app-shell">
    <aside className={`sidebar ${menuOpen ? 'sidebar-open' : ''}`}>
      <div className="brand"><span className="brand-mark"><Command size={19} strokeWidth={2.5} /></span><span>taskflow</span><span className="brand-tag">TEAM</span><button className="mobile-close icon-button" aria-label="Close menu" onClick={() => setMenuOpen(false)}><X size={19} /></button></div>
      <div className="workspace-switch"><span className="workspace-avatar">S</span><span className="workspace-copy"><strong>Studio Workspace</strong><small>Free plan</small></span></div>
      <div className="nav-label">WORKSPACE</div>
      <nav className="main-nav">
        <NavLink to="/dashboard" onClick={() => setMenuOpen(false)}><LayoutDashboard size={18} /><span>Overview</span></NavLink>
        <NavLink to="/tasks" onClick={() => setMenuOpen(false)}><CheckSquare2 size={18} /><span>My tasks</span><span className="nav-badge">Tasks</span></NavLink>
      </nav>
      <div className="sidebar-bottom"><div className="sidebar-tip"><span className="tip-icon"><Activity size={17} /></span><strong>Keep your flow</strong><p>Small steps every day add up to big progress.</p></div><button className="help-link" aria-expanded={helpOpen} onClick={() => setHelpOpen((open) => !open)}><CircleHelp size={17} /> Help &amp; support</button>{helpOpen && <div className="help-popover" role="dialog" aria-labelledby="help-title"><button className="icon-button help-close" aria-label="Close help" onClick={() => setHelpOpen(false)}><X size={15} /></button><strong id="help-title">Need a hand?</strong><p>For account or team access help, contact your workspace administrator.</p></div>}</div>
      <div className="sidebar-user"><span className="avatar avatar-blue">{initials(user?.name)}</span><span className="user-copy"><strong>{user?.name}</strong><small>{user?.email}</small></span><button aria-label="Log out" title="Log out" className="icon-button logout-button" onClick={logout} disabled={loggingOut}><LogOut size={17} /></button></div>
    </aside>
    {menuOpen && <button aria-label="Close navigation" className="mobile-scrim" onClick={() => setMenuOpen(false)} />}
    <main className="main-area">
      <header className="topbar"><button className="mobile-menu icon-button" aria-label="Open menu" onClick={() => setMenuOpen(true)}><Menu size={20} /></button><div className="breadcrumb"><span>Workspace</span><span className="crumb-slash">/</span><strong>My space</strong></div><div className="topbar-right"><span className="today-label">Your focus, made simple</span><span className="top-avatar" title={user?.name}>{initials(user?.name)}</span></div></header>
      <div className="page-content"><Outlet /></div>
    </main>
  </div>;
}
