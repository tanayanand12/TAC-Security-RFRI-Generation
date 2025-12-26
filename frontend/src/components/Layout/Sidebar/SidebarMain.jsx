import { useMemo, useState } from 'react';
import styles from './Sidebar.module.css';

// Asset imports
import Logo from '../../../assets/Logo/TAC.png';
import AskAiIcon from '../../../assets/SidebarIcons/AskAi.svg';
import ModulesIcon from '../../../assets/SidebarIcons/modules.svg';
import ReportsIcon from '../../../assets/SidebarIcons/myReports.svg';
import NotificationsIcon from '../../../assets/SidebarIcons/notifications.svg';
import SettingsIcon from '../../../assets/SidebarIcons/settings.svg';
import TrustCenterIcon from '../../../assets/SidebarIcons/trustCenter.svg';
import ModelsIcon from '../../../assets/SidebarIcons/models.svg';

import { Link, useLocation, useNavigate } from 'react-router-dom';
import { useDispatch } from 'react-redux';
import { authActions } from '../../../Store/slices/authSlice';
import { Database, DatabaseBackup, DatabaseBackupIcon } from 'lucide-react';

const SidebarItem = ({ icon, label, collapsed, active, to }) => {
  return (
    <Link
      className={[
        styles.item,
        active ? styles.itemActive : '',
        collapsed ? styles.itemCollapsed : '',
      ].join(' ').trim()}
      title={collapsed ? label : ''}
      to={to}
    >
      <img src={icon} alt="" className={styles.itemIcon} />
      {!collapsed && <span className={styles.itemLabel}>{label}</span>}
    </Link>
  );
};

const SidebarMain = ({ initialCollapsed = false }) => {
  const [collapsed, setCollapsed] = useState(initialCollapsed);
  const location = useLocation();

  const items = useMemo(
    () => [
      { key: '/ask-ai', label: 'Ask AI', icon: AskAiIcon },
      { key: '/modules', label: 'Modules', icon: ModulesIcon },
      { key: '/models', label: 'Models', icon: ModelsIcon },
      { key: '/upload-documents' , label: 'Upload', icon: ReportsIcon },
      { key: '/dataSources' , label: 'Data Sources', icon: TrustCenterIcon },
      // { key: '/reports', label: 'My Reports', icon: ReportsIcon },
      // { key: '/notifications', label: 'Notifications', icon: NotificationsIcon },
      // { key: '/trust-center', label: 'Trust Center', icon: TrustCenterIcon },
      { key: '/settings', label: 'Settings', icon: SettingsIcon },
    ],
    []
  );
  const activeKey = useMemo(() => {
    const path = location.pathname;
    const found = items.find((i) => path.startsWith(i.key));
    return found ? found.key : '/modules';
  }, [location.pathname, items]);

  return (
    <aside className={[styles.sidebar, collapsed ? styles.collapsed : styles.expanded].join(' ')}>
      <div className={styles.topSection}>
        <div
          className={styles.brandRow}
          onClick={() => setCollapsed((v) => !v)}
          role="button"
          tabIndex={0}
          aria-label={collapsed ? 'Expand sidebar' : 'Collapse sidebar'}
          title={collapsed ? 'Expand' : 'Collapse'}
          style={{ cursor: 'pointer' }}
        >
          <img src={Logo} alt="Logo"  />
          {/* {!collapsed && <span className={styles.brandText}>Intraintel</span>} */}
        </div>

        <div className={styles.menuGroup}>
          {items.map((it) => (
            <SidebarItem
              key={it.key}
              icon={it.icon}
              label={it.label}
              collapsed={collapsed}
              active={activeKey === it.key}
              to={it.key}
            />
          ))}
        </div>
      </div>

      <div className={styles.bottomSection}>
        {/* Logout button at bottom-left */}
        <LogoutButton collapsed={collapsed} />
      </div>
    </aside>
  );
};

export default SidebarMain;

const LogoutButton = ({ collapsed }) => {
  const dispatch = useDispatch();
  const navigate = useNavigate();

  const handleLogout = () => {
    localStorage.removeItem('user');
    localStorage.removeItem('token');
    dispatch(authActions.logout());
    navigate('/login');
  };

  return (
    <div className={styles.logoutWrapper}>
      <button className={styles.logoutBtn} onClick={handleLogout} title="Logout">
        {/* You can replace this with an SVG icon */}
        <svg width="20" height="20" viewBox="0 0 24 24" fill="none" xmlns="http://www.w3.org/2000/svg">
          <path d="M16 17L21 12L16 7" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round"/>
          <path d="M21 12H9" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round"/>
          <path d="M13 5H6C5.44772 5 5 5.44772 5 6V18C5 18.5523 5.44772 19 6 19H13" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round"/>
        </svg>
        {!collapsed && <span className={styles.logoutLabel}>Logout</span>}
      </button>
    </div>
  );
};


