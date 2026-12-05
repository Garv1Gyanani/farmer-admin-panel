import React, { useState, useEffect, useCallback } from 'react';
import {
  Shield,
  ShieldCheck,
  UserPlus,
  Users,
  Edit2,
  Trash2,
  Ban,
  CheckCircle,
  Search,
  Key,
  ScrollText,
  RefreshCw,
} from 'lucide-react';
import { Modal } from '../components/Modal';
import { apiFetch } from '../api';
import { useAuth } from '../context/AuthContext';

export const PERMISSION_MODULES = [
  { key: 'dashboard', label: 'Dashboard, Live Radar & Analytics', desc: 'View operational KPIs, live fleet map, and cross-role analytics' },
  { key: 'verification', label: 'KYC Verification Queue', desc: 'Approve or reject Farmer, Agent, and Provider KYC submissions' },
  { key: 'farmers', label: 'Farmer Management', desc: 'Create/edit farmers, farm parcels, and farmer dossiers' },
  { key: 'agents', label: 'Field Agent Network & Referrals', desc: 'Manage field agents, village territory, and referral analytics' },
  { key: 'providers', label: 'Service Provider Management', desc: 'Manage fleet operators, machinery records, and statuses' },
  { key: 'bookings', label: 'Bookings, Dispatch & Disputes', desc: 'Assign providers and resolve machinery breakdown disputes' },
  { key: 'finance', label: 'Wallets, Payouts & Commissions', desc: 'Process payout requests, credit wallets, and trigger vesting' },
  { key: 'catalog', label: 'Service Catalog & Categories', desc: 'Create/edit services, categories, and review provider listings' },
  { key: 'notifications', label: 'Targeted Push Notifications', desc: 'Send location, sector, and role-based push broadcasts' },
  { key: 'settings', label: 'Global Settings & Commission %', desc: 'Modify commission rates, booking config, and Razorpay keys' },
  { key: 'staff_management', label: 'Staff & Access Roles', desc: 'Create/edit console staff accounts and assign permissions' },
  { key: 'audit_logs', label: 'Audit Logs', desc: 'Inspect full trail of changes made by staff and superadmins' },
];

const ROLE_PRESETS = [
  {
    title: 'Operations Dispatcher',
    permissions: ['dashboard', 'bookings', 'providers', 'farmers'],
  },
  {
    title: 'KYC & Compliance Officer',
    permissions: ['dashboard', 'verification', 'farmers', 'agents', 'providers'],
  },
  {
    title: 'Finance & Payouts Controller',
    permissions: ['dashboard', 'finance', 'bookings', 'audit_logs'],
  },
  {
    title: 'Catalog & Growth Manager',
    permissions: ['dashboard', 'catalog', 'notifications', 'agents'],
  },
  {
    title: 'Full Operations Manager',
    permissions: [
      'dashboard',
      'verification',
      'farmers',
      'agents',
      'providers',
      'bookings',
      'finance',
      'catalog',
      'notifications',
      'audit_logs',
    ],
  },
];

const EMPTY_FORM = {
  name: '',
  email: '',
  phone: '',
  password: '',
  staffRoleTitle: 'Operations Dispatcher',
  accessPermissions: ['dashboard', 'bookings', 'providers', 'farmers'],
  status: 'active',
};

export const StaffManagementView = ({ onViewOperatorLogs, onRefreshAuditLogs }) => {
  const { admin: currentUser } = useAuth();
  const [staffList, setStaffList] = useState([]);
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState('');
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [editingMember, setEditingMember] = useState(null);
  const [formData, setFormData] = useState(EMPTY_FORM);
  const [isSaving, setIsSaving] = useState(false);
  const [feedback, setFeedback] = useState(null);

  const fetchStaff = useCallback(async () => {
    setLoading(true);
    try {
      const res = await apiFetch('/api/admin/staff');
      if (res?.success) {
        setStaffList(res.staff || []);
      }
    } catch (err) {
      setFeedback({ type: 'error', text: err.message || 'Failed to load staff list.' });
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    fetchStaff();
  }, [fetchStaff]);

  const openCreateModal = () => {
    setEditingMember(null);
    setFormData(EMPTY_FORM);
    setFeedback(null);
    setIsModalOpen(true);
  };

  const openEditModal = (member) => {
    setEditingMember(member);
    setFormData({
      name: member.name || '',
      email: member.email || '',
      phone: member.phone || '',
      password: '',
      staffRoleTitle:
        member.staffRoleTitle ||
        (member.role === 'admin' ? 'Super Administrator' : 'Operations Staff'),
      accessPermissions:
        member.role === 'admin'
          ? PERMISSION_MODULES.map((m) => m.key)
          : Array.isArray(member.accessPermissions) && member.accessPermissions.length > 0
          ? member.accessPermissions
          : ['dashboard'],
      status: member.status || 'active',
    });
    setFeedback(null);
    setIsModalOpen(true);
  };

  const togglePermission = (permKey) => {
    setFormData((prev) => {
      const exists = prev.accessPermissions.includes(permKey);
      const next = exists
        ? prev.accessPermissions.filter((p) => p !== permKey)
        : [...prev.accessPermissions, permKey];
      return {
        ...prev,
        accessPermissions: next.length > 0 ? next : ['dashboard'],
      };
    });
  };

  const applyPreset = (preset) => {
    setFormData((prev) => ({
      ...prev,
      staffRoleTitle: preset.title,
      accessPermissions: [...preset.permissions],
    }));
  };

  const handleSave = async (e) => {
    e.preventDefault();
    setIsSaving(true);
    setFeedback(null);
    try {
      if (editingMember) {
        const res = await apiFetch(`/api/admin/staff/${editingMember._id}`, {
          method: 'PUT',
          body: JSON.stringify({
            name: formData.name,
            email: formData.email,
            phone: formData.phone,
            password: formData.password.trim() ? formData.password.trim() : undefined,
            staffRoleTitle: formData.staffRoleTitle,
            accessPermissions: formData.accessPermissions,
            status: formData.status,
          }),
        });
        setFeedback({ type: 'success', text: res?.message || 'Staff member updated.' });
      } else {
        const res = await apiFetch('/api/admin/staff', {
          method: 'POST',
          body: JSON.stringify(formData),
        });
        setFeedback({ type: 'success', text: res?.message || 'Staff member created.' });
      }
      setIsModalOpen(false);
      await fetchStaff();
      if (onRefreshAuditLogs) onRefreshAuditLogs();
    } catch (err) {
      setFeedback({ type: 'error', text: err.message || 'Failed to save staff member.' });
    } finally {
      setIsSaving(false);
    }
  };

  const handleToggleStatus = async (member) => {
    const nextStatus = member.status === 'suspended' ? 'active' : 'suspended';
    if (
      !window.confirm(
        `${nextStatus === 'suspended' ? 'Suspend' : 'Reactivate'} console access for "${member.name}"?`
      )
    ) {
      return;
    }
    try {
      await apiFetch(`/api/admin/staff/${member._id}`, {
        method: 'PUT',
        body: JSON.stringify({ status: nextStatus }),
      });
      await fetchStaff();
      if (onRefreshAuditLogs) onRefreshAuditLogs();
    } catch (err) {
      alert(err.message || 'Status update failed.');
    }
  };

  const handleDeleteStaff = async (member) => {
    if (!window.confirm(`Permanently remove staff account "${member.name}" (${member.email})?`)) {
      return;
    }
    try {
      await apiFetch(`/api/admin/staff/${member._id}`, { method: 'DELETE' });
      await fetchStaff();
      if (onRefreshAuditLogs) onRefreshAuditLogs();
    } catch (err) {
      alert(err.message || 'Failed to delete staff account.');
    }
  };

  const filteredStaff = staffList.filter((m) => {
    const q = search.toLowerCase().trim();
    if (!q) return true;
    return (
      (m.name || '').toLowerCase().includes(q) ||
      (m.email || '').toLowerCase().includes(q) ||
      (m.phone || '').toLowerCase().includes(q) ||
      (m.staffRoleTitle || '').toLowerCase().includes(q)
    );
  });

  const superadminCount = staffList.filter((m) => m.role === 'admin').length;
  const activeStaffCount = staffList.filter((m) => m.role === 'staff' && m.status === 'active').length;

  return (
    <div>
      {feedback && !isModalOpen && (
        <div
          style={{
            marginBottom: '16px',
            padding: '12px 16px',
            borderRadius: '8px',
            backgroundColor: feedback.type === 'success' ? 'var(--success-bg)' : 'var(--error-bg)',
            color: feedback.type === 'success' ? '#065f46' : '#991b1b',
            fontWeight: 600,
            fontSize: '13.5px',
          }}
        >
          {feedback.text}
        </div>
      )}

      {/* KPI Cards */}
      <div className="kpi-grid" style={{ marginBottom: '20px' }}>
        <div className="kpi-card">
          <div className="kpi-card-header">
            <span className="kpi-title">Console Operators</span>
            <div className="kpi-icon-wrap forest">
              <Users size={18} />
            </div>
          </div>
          <div className="kpi-value">{staffList.length}</div>
          <div className="kpi-footer-metric">
            <span className="kpi-pill forest">
              {superadminCount} Superadmins • {staffList.length - superadminCount} Staff
            </span>
          </div>
        </div>

        <div className="kpi-card">
          <div className="kpi-card-header">
            <span className="kpi-title">Active RBAC Staff</span>
            <div className="kpi-icon-wrap blue">
              <ShieldCheck size={18} />
            </div>
          </div>
          <div className="kpi-value">{activeStaffCount}</div>
          <div className="kpi-footer-metric">
            <span className="kpi-pill blue">Scoped module-level permissions enforced</span>
          </div>
        </div>

        <div className="kpi-card">
          <div className="kpi-card-header">
            <span className="kpi-title">Audit Governance</span>
            <div className="kpi-icon-wrap amber">
              <ScrollText size={18} />
            </div>
          </div>
          <div className="kpi-value">100%</div>
          <div className="kpi-footer-metric">
            <span className="kpi-pill amber">Every staff & superadmin change logged</span>
          </div>
        </div>
      </div>

      {/* Main Directory Card */}
      <div className="card">
        <div
          className="card-header"
          style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: '12px' }}
        >
          <div className="card-title">
            <Shield size={18} color="var(--primary)" />
            <span>Staff & Role-Based Access Control (RBAC)</span>
          </div>

          <div style={{ display: 'flex', gap: '10px', alignItems: 'center', flexWrap: 'wrap' }}>
            <div className="search-box" style={{ width: '260px' }}>
              <Search size={15} color="#64748b" />
              <input
                type="text"
                placeholder="Search staff name, email, role..."
                value={search}
                onChange={(e) => setSearch(e.target.value)}
              />
            </div>

            <button type="button" onClick={fetchStaff} className="btn btn-secondary btn-sm">
              <RefreshCw size={14} className={loading ? 'spin' : ''} />
            </button>

            <button type="button" onClick={openCreateModal} className="btn btn-primary">
              <UserPlus size={15} />
              <span>Create Staff Member</span>
            </button>
          </div>
        </div>

        <div className="table-responsive">
          <table className="pro-table">
            <thead>
              <tr>
                <th>Name & Contact</th>
                <th>Role & Title</th>
                <th>Granted Access Modules</th>
                <th>Last Login</th>
                <th>Status</th>
                <th>Actions</th>
              </tr>
            </thead>
            <tbody>
              {loading ? (
                <tr>
                  <td colSpan="6" style={{ textAlign: 'center', padding: '32px', color: 'var(--text-muted)' }}>
                    Loading console staff directory...
                  </td>
                </tr>
              ) : filteredStaff.length === 0 ? (
                <tr>
                  <td colSpan="6" style={{ textAlign: 'center', padding: '32px', color: 'var(--text-muted)' }}>
                    No staff members matched your search.
                  </td>
                </tr>
              ) : (
                filteredStaff.map((member) => {
                  const isSuper = member.role === 'admin';
                  const isSelf = String(member._id) === String(currentUser?._id);
                  const perms = member.accessPermissions || [];

                  return (
                    <tr key={member._id}>
                      <td>
                        <div style={{ fontWeight: 700, color: 'var(--text-primary)' }}>
                          {member.name} {isSelf && <span style={{ fontSize: '11px', color: 'var(--primary)' }}>(You)</span>}
                        </div>
                        <div style={{ fontSize: '11.5px', color: 'var(--text-muted)' }}>
                          {member.email || 'No email'} • {member.phone}
                        </div>
                      </td>

                      <td>
                        <span
                          style={{
                            display: 'inline-block',
                            padding: '3px 9px',
                            borderRadius: '999px',
                            fontSize: '11px',
                            fontWeight: 800,
                            backgroundColor: isSuper ? '#fef3c7' : '#e0e7ff',
                            color: isSuper ? '#92400e' : '#3730a3',
                          }}
                        >
                          {isSuper ? '🛡️ Superadmin' : `👤 ${member.staffRoleTitle || 'Staff'}`}
                        </span>
                      </td>

                      <td style={{ maxWidth: '360px' }}>
                        {isSuper ? (
                          <span style={{ fontSize: '12px', fontWeight: 700, color: '#059669' }}>
                            All Console Modules (Unrestricted)
                          </span>
                        ) : (
                          <div style={{ display: 'flex', flexWrap: 'wrap', gap: '4px' }}>
                            {perms.map((pKey) => {
                              const mod = PERMISSION_MODULES.find((m) => m.key === pKey);
                              return (
                                <span
                                  key={pKey}
                                  style={{
                                    fontSize: '10.5px',
                                    fontWeight: 700,
                                    padding: '2px 7px',
                                    borderRadius: '6px',
                                    backgroundColor: 'var(--surface-container)',
                                    color: 'var(--text-secondary)',
                                  }}
                                >
                                  {mod ? mod.label.split(',')[0] : pKey}
                                </span>
                              );
                            })}
                          </div>
                        )}
                      </td>

                      <td style={{ fontSize: '12px', color: 'var(--text-muted)' }}>
                        {member.lastLoginAt
                          ? new Date(member.lastLoginAt).toLocaleString()
                          : 'Never logged in'}
                      </td>

                      <td>
                        <span className={`status-pill ${member.status || 'active'}`}>
                          {member.status || 'active'}
                        </span>
                      </td>

                      <td>
                        <div style={{ display: 'flex', gap: '6px', flexWrap: 'wrap' }}>
                          {onViewOperatorLogs && (
                            <button
                              type="button"
                              onClick={() => onViewOperatorLogs(member._id)}
                              className="btn btn-secondary btn-sm"
                              title="View Audit Logs for this operator"
                            >
                              <ScrollText size={13} />
                              <span>Logs</span>
                            </button>
                          )}

                          <button
                            type="button"
                            onClick={() => openEditModal(member)}
                            className="btn btn-secondary btn-sm"
                            title="Edit Details & Access Roles"
                          >
                            <Edit2 size={13} />
                            <span>Edit Access</span>
                          </button>

                          {!isSuper && !isSelf && (
                            <>
                              <button
                                type="button"
                                onClick={() => handleToggleStatus(member)}
                                className="btn btn-secondary btn-sm"
                                title={member.status === 'suspended' ? 'Activate Staff' : 'Suspend Staff'}
                              >
                                {member.status === 'suspended' ? (
                                  <CheckCircle size={13} color="#16a34a" />
                                ) : (
                                  <Ban size={13} color="#d97706" />
                                )}
                              </button>

                              <button
                                type="button"
                                onClick={() => handleDeleteStaff(member)}
                                className="btn btn-secondary btn-sm"
                                style={{ color: '#dc2626' }}
                                title="Delete Staff Account"
                              >
                                <Trash2 size={13} />
                              </button>
                            </>
                          )}
                        </div>
                      </td>
                    </tr>
                  );
                })
              )}
            </tbody>
          </table>
        </div>
      </div>

      {/* Create / Edit Staff & Access Permissions Modal */}
      <Modal
        isOpen={isModalOpen}
        onClose={() => !isSaving && setIsModalOpen(false)}
        title={
          editingMember
            ? `Edit Console Access — ${editingMember.name}`
            : 'Create Staff Member & Assign Access Roles'
        }
        maxWidth="680px"
      >
        <form onSubmit={handleSave} style={{ display: 'flex', flexDirection: 'column', gap: '14px' }}>
          {feedback && (
            <div
              style={{
                padding: '10px 12px',
                borderRadius: '8px',
                backgroundColor: feedback.type === 'error' ? 'var(--error-bg)' : 'var(--success-bg)',
                color: feedback.type === 'error' ? '#991b1b' : '#065f46',
                fontSize: '12.5px',
                fontWeight: 600,
              }}
            >
              {feedback.text}
            </div>
          )}

          <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '12px' }}>
            <div>
              <label className="form-label">Full Name *</label>
              <input
                type="text"
                required
                className="form-control"
                placeholder="e.g. Priya Sharma"
                value={formData.name}
                onChange={(e) => setFormData({ ...formData, name: e.target.value })}
              />
            </div>

            <div>
              <label className="form-label">Role Title / Designation *</label>
              <input
                type="text"
                required
                className="form-control"
                placeholder="e.g. Finance Officer, KYC Specialist"
                value={formData.staffRoleTitle}
                onChange={(e) => setFormData({ ...formData, staffRoleTitle: e.target.value })}
              />
            </div>
          </div>

          <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '12px' }}>
            <div>
              <label className="form-label">Login Email *</label>
              <input
                type="email"
                required
                className="form-control"
                placeholder="staff@profarmer.in"
                value={formData.email}
                onChange={(e) => setFormData({ ...formData, email: e.target.value })}
              />
            </div>

            <div>
              <label className="form-label">Mobile Number *</label>
              <input
                type="text"
                required
                className="form-control"
                placeholder="+919876543210"
                value={formData.phone}
                onChange={(e) => setFormData({ ...formData, phone: e.target.value })}
              />
            </div>
          </div>

          <div>
            <label className="form-label" style={{ display: 'flex', alignItems: 'center', gap: '6px' }}>
              <Key size={13} />
              {editingMember
                ? 'Reset Password (leave blank to keep existing password)'
                : 'Initial Console Password (min 6 chars) *'}
            </label>
            <input
              type="password"
              required={!editingMember}
              minLength={6}
              className="form-control"
              placeholder={editingMember ? '••••••••' : 'Enter login password for this staff member'}
              value={formData.password}
              onChange={(e) => setFormData({ ...formData, password: e.target.value })}
            />
          </div>

          {editingMember?.role === 'admin' ? (
            <div
              style={{
                padding: '12px 14px',
                borderRadius: '10px',
                backgroundColor: '#fef3c7',
                color: '#92400e',
                fontSize: '12.5px',
                fontWeight: 600,
              }}
            >
              Superadmin accounts automatically hold unrestricted access across all modules.
            </div>
          ) : (
            <div>
              {/* Quick Role Templates */}
              <div style={{ marginBottom: '10px' }}>
                <div style={{ fontSize: '12px', fontWeight: 700, color: 'var(--text-secondary)', marginBottom: '6px' }}>
                  Quick Role Templates:
                </div>
                <div style={{ display: 'flex', flexWrap: 'wrap', gap: '6px' }}>
                  {ROLE_PRESETS.map((preset) => (
                    <button
                      key={preset.title}
                      type="button"
                      onClick={() => applyPreset(preset)}
                      className="btn btn-secondary btn-sm"
                      style={{ fontSize: '11.5px', padding: '4px 10px' }}
                    >
                      {preset.title}
                    </button>
                  ))}
                  <button
                    type="button"
                    onClick={() =>
                      setFormData((prev) => ({
                        ...prev,
                        accessPermissions: PERMISSION_MODULES.map((m) => m.key),
                      }))
                    }
                    className="btn btn-secondary btn-sm"
                    style={{ fontSize: '11.5px', padding: '4px 10px' }}
                  >
                    Select All
                  </button>
                </div>
              </div>

              {/* Granular Module Checkboxes */}
              <div style={{ fontSize: '12px', fontWeight: 700, color: 'var(--text-secondary)', marginBottom: '6px' }}>
                Specific Module Access Permissions ({formData.accessPermissions.length} selected):
              </div>
              <div
                style={{
                  display: 'grid',
                  gridTemplateColumns: 'repeat(auto-fit, minmax(260px, 1fr))',
                  gap: '8px',
                  maxHeight: '260px',
                  overflowY: 'auto',
                  padding: '4px',
                }}
              >
                {PERMISSION_MODULES.map((mod) => {
                  const checked = formData.accessPermissions.includes(mod.key);
                  return (
                    <label
                      key={mod.key}
                      style={{
                        display: 'flex',
                        alignItems: 'flex-start',
                        gap: '8px',
                        padding: '9px 10px',
                        borderRadius: '8px',
                        border: checked ? '1.5px solid var(--primary)' : '1px solid var(--border-light)',
                        backgroundColor: checked ? '#f0fdf4' : '#ffffff',
                        cursor: 'pointer',
                      }}
                    >
                      <input
                        type="checkbox"
                        checked={checked}
                        onChange={() => togglePermission(mod.key)}
                        style={{ marginTop: '3px', accentColor: 'var(--primary)' }}
                      />
                      <div>
                        <div style={{ fontSize: '12.5px', fontWeight: 700, color: 'var(--text-primary)' }}>
                          {mod.label}
                        </div>
                        <div style={{ fontSize: '11px', color: 'var(--text-muted)', lineHeight: 1.35 }}>
                          {mod.desc}
                        </div>
                      </div>
                    </label>
                  );
                })}
              </div>
            </div>
          )}

          <div style={{ display: 'flex', justifyContent: 'flex-end', gap: '8px', marginTop: '6px' }}>
            <button
              type="button"
              onClick={() => setIsModalOpen(false)}
              className="btn btn-secondary"
              disabled={isSaving}
            >
              Cancel
            </button>
            <button type="submit" className="btn btn-primary" disabled={isSaving}>
              {isSaving
                ? 'Saving...'
                : editingMember
                ? 'Save Access Changes'
                : 'Create Staff Account'}
            </button>
          </div>
        </form>
      </Modal>
    </div>
  );
};
