import { Link, useLocation } from 'react-router-dom';
import { Menu, Plus } from 'lucide-react';
import { NAV_ITEMS } from './Sidebar';
import { useApp } from '../context/AppContext';

const EXTRA_TITLES = { results: 'Analysis Results' };

export default function Topbar({ onMenu, user, onSignOut }) {
  const { pathname } = useLocation();
  const { health } = useApp();
  const first = pathname.split('/')[1] || '';
  const nav = NAV_ITEMS.find((n) => (n.to === '/' ? first === '' : n.to === `/${first}`));
  const title = nav?.label || EXTRA_TITLES[first] || 'TestPilot AI';

  const pill = { online: 'Backend connected', offline: 'Backend offline', checking: 'Connecting…' }[health.status];

  return (
    <header className="topbar">
      <button type="button" className="icon-btn menu-btn" onClick={onMenu} aria-label="Open menu">
        <Menu size={20} />
      </button>
      <div className="crumbs">
        <span>TestPilot AI</span>
        <span className="sep">/</span>
        <strong>{title}</strong>
      </div>
      <div className="topbar-right">
        <Link to="/settings" className={`status-pill ${health.status}`} title="Open API settings">
          <span className="pulse" />
          {pill}
          {health.latencyMs !== null && health.status === 'online' && <em>{health.latencyMs} ms</em>}
        </Link>
        <Link to="/compare" className="btn primary sm">
          <Plus size={16} /> New comparison
        </Link>
        <span className="account-email">{user?.email}</span>
        <button type="button" className="btn ghost sm" onClick={onSignOut}>Sign out</button>
      </div>
    </header>
  );
}
