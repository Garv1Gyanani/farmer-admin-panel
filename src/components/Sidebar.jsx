import React from 'react';
import {
  LayoutDashboard,
  Shield,
  ShieldCheck,
  Users,
  UserCheck,
  Briefcase,
  Tractor,
  CalendarCheck,
  Wallet,
  Settings,
  ScrollText,
  LogOut,
  Layers,
  Compass,
  FolderTree,
  Bell,
  BarChart3,
} from 'lucide-react';
import { useAuth } from '../context/AuthContext';

export const Sidebar = ({
  currentView,
  onViewChange,
  pendingQueueCount = 0,
  pendingPayoutCount = 0,
  pendingProvidersCount = 0,
  pendingServicesCount = 0,
  openDisputesCount = 0,
  onOpenAdminProfile,
}) => {
  const { admin, logout, hasPermission } = useAuth();

  const navItems = [
    { id: 'dashboard', label: 'Dashboard & Operations', icon: LayoutDashboard, perm: 'dashboard' },
    { id: 'role_analytics', label: 'Role Analytics', icon: BarChart3, perm: 'dashboard' },
    { id: 'live_map', label: 'Live Map & Radar', icon: Compass, perm: 'dashboard' },
    {
      id: 'verification',
      label: 'Verification Queue',
      icon: ShieldCheck,
      badge: pendingQueueCount > 0 ? pendingQueueCount : null,
      badgeColor: 'danger',
      perm: 'verification',
    },
    { id: 'farmers', label: 'Farmer Management', icon: Users, perm: 'farmers' },
    { id: 'agents', label: 'Field Agent Network', icon: Briefcase, perm: 'agents' },
    { id: 'referrals', label: 'Referral Analytics', icon: UserCheck, perm: 'agents' },
    {
      id: 'providers',
      label: 'Service Provider Management',
      icon: Tractor,
      badge: pendingProvidersCount > 0 ? pendingProvidersCount : null,
      badgeColor: 'warning',
      perm: 'providers',
    },
    {
      id: 'bookings',
      label: 'Bookings & Dispatch',
      icon: CalendarCheck,
      badge: openDisputesCount > 0 ? openDisputesCount : null,
      badgeColor: 'danger',
      perm: 'bookings',
    },
    {
      id: 'finance',
      label: 'Wallets & Payouts',
      icon: Wallet,
      badge: pendingPayoutCount > 0 ? pendingPayoutCount : null,
      perm: 'finance',
    },
    {
      id: 'services',
      label: 'Service Catalog',
      icon: Layers,
      badge: pendingServicesCount > 0 ? pendingServicesCount : null,
      badgeColor: 'warning',
      perm: 'catalog',
    },
    { id: 'categories', label: 'Service Categories', icon: FolderTree, perm: 'catalog' },
    { id: 'notifications', label: 'Push Notifications', icon: Bell, perm: 'notifications' },
    { id: 'staff', label: 'Staff & Access Roles', icon: Shield, perm: 'staff_management' },
    { id: 'audit', label: 'Audit Logs', icon: ScrollText, perm: 'audit_logs' },
    { id: 'settings', label: 'Global Settings', icon: Settings, perm: 'settings' },
  ];

  const visibleNavItems = navItems.filter((item) => !item.perm || hasPermission(item.perm));

  return (
    <aside className="sidebar">
      <div className="sidebar-header">
        <div className="brand-badge">
          <div className="brand-icon">
            <Tractor size={22} />
          </div>
          <div>
            <div className="brand-title">ProFarmer</div>
            <div className="brand-subtitle">Console • Operations</div>
          </div>
        </div>
      </div>

      <div className="sidebar-nav">
        <div className="nav-section-title">Core Operations</div>
        {visibleNavItems.map((item) => {
          const Icon = item.icon;
          const isActive = currentView === item.id;
          return (
            <div
              key={item.id}
              className={`nav-item ${isActive ? 'active' : ''}`}
              onClick={() => onViewChange(item.id)}
            >
              <Icon size={18} className="nav-icon" />
              <span>{item.label}</span>
              {item.badge && (
                <span className={`nav-badge ${item.badgeColor || ''}`}>{item.badge}</span>
              )}
            </div>
          );
        })}
      </div>

      <div className="sidebar-footer">
        <div
          className="user-profile-tile"
          onClick={onOpenAdminProfile}
          style={{ cursor: 'pointer' }}
          title="Click to view & edit Admin Profile"
        >
          <img
            src={
              admin?.avatarUrl ||
              'https://images.unsplash.com/photo-1534528741775-53994a69daeb?auto=format&fit=crop&w=400&q=80'
            }
            alt={admin?.name}
            className="user-avatar"
            style={{ flexShrink: 0 }}
          />
          <div className="user-info">
            <div className="user-name" title={admin?.name || 'Administrator'}>
              {admin?.name || 'Administrator'}
            </div>
            <span className="user-role-badge">
              {admin?.role === 'admin'
                ? admin?.staffRoleTitle || 'Super Admin'
                : admin?.staffRoleTitle || 'Staff Operator'}
            </span>
          </div>
          <button
            onClick={(e) => {
              e.stopPropagation();
              logout();
            }}
            className="action-icon-btn"
            title="Log Out"
            style={{ width: '32px', height: '32px', background: 'transparent', border: 'none', color: '#ffb4ab' }}
          >
            <LogOut size={16} />
          </button>
        </div>
      </div>
    </aside>
  );
};
