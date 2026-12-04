import { NavLink } from 'react-router-dom';
import { FileText, FlaskConical, GitCompare, History, LayoutDashboard, Settings, ShieldAlert, Sparkles, X, Zap } from 'lucide-react';
import Logo from './Logo';
import { useApp } from '../context/AppContext';

export const NAV_ITEMS = [
  { to: '/', label: 'Dashboard', icon: LayoutDashboard, end: true },
  { to: '/compare', label: 'Compare Projects', icon: GitCompare },
  { to: '/risk', label: 'Risk Analysis', icon: ShieldAlert },
  { to: '/recommendations', label: 'Test Recommendations', icon: FlaskConical },
  { to: '/history', label: 'Analysis History', icon: History },
  { to: '/reports', label: 'Reports', icon: FileText },
  { to: '/settings', label: 'Settings', icon: Settings },
  { to: '/ai-assistant', label: 'AI Code Assistant', icon: Sparkles },
  { to: '/ai-optimizer', label: 'AI Code Optimizer', icon: Zap },
];

const STATUS_TEXT = { online: 'API online', offline: 'API offline', checking: 'Checking API…' };

export default function Sidebar({ open, onClose }) {
  const { health } = useApp();

  return (
    <>
      <div className={`scrim ${open ? 'show' : ''}`} onClick={onClose} />
      <aside className={`sidebar ${open ? 'open' : ''}`} aria-label="Main navigation">
        <div className="brand">
          <Logo />
          <span>
            TestPilot <b>AI</b>
          </span>
          <button type="button" className="icon-btn close-btn" onClick={onClose} aria-label="Close menu">
            <X size={18} />
          </button>
        </div>

        <p className="nav-caption">Workspace</p>
        <nav>
          {NAV_ITEMS.map(({ to, label, icon: Icon, end }) => (
            <NavLink key={to} to={to} end={end} onClick={onClose} className={({ isActive }) => `nav-link ${isActive ? 'active' : ''}`}>
              <Icon size={18} />
              <span>{label}</span>
            </NavLink>
          ))}
        </nav>

        <div className="sidebar-foot">
          <NavLink to="/settings" onClick={onClose} className={`api-chip ${health.status}`}>
            <span className="pulse" />
            <div>
              <strong>{STATUS_TEXT[health.status]}</strong>
              <small>Predictive testing & bug localization</small>
            </div>
          </NavLink>
        </div>
      </aside>
    </>
  );
}
