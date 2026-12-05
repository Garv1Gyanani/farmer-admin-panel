import React, { useState, useEffect, useCallback, useMemo } from 'react';
import {
  ScrollText,
  Clock,
  User,
  Shield,
  Search,
  RefreshCw,
  X,
} from 'lucide-react';
import { apiFetch } from '../api';

const ENTITY_OPTIONS = [
  'all',
  'staff',
  'booking',
  'farmer',
  'agent',
  'provider',
  'service',
  'category',
  'payout',
  'system',
];

const formatAuditDetails = (details) => {
  if (!details || typeof details !== 'object') {
    return String(details || '—');
  }
  if (details.before && details.after) {
    const changes = [];
    Object.keys(details.after).forEach((k) => {
      if (k === 'passwordReset') {
        if (details.after.passwordReset) changes.push('Password reset');
        return;
      }
      const bVal = JSON.stringify(details.before[k]);
      const aVal = JSON.stringify(details.after[k]);
      if (bVal !== aVal) {
        changes.push(`${k}: ${details.before[k] ?? '—'} → ${Array.isArray(details.after[k]) ? `[${details.after[k].join(', ')}]` : details.after[k]}`);
      }
    });
    const prefix = details.staffName ? `${details.staffName}: ` : '';
    return changes.length > 0 ? `${prefix}${changes.join(' • ')}` : `${prefix}Updated profile`;
  }

  const parts = [];
  Object.entries(details).forEach(([k, v]) => {
    if (v === undefined || v === null || v === '') return;
    if (typeof v === 'object' && !Array.isArray(v)) {
      const nested = Object.entries(v)
        .filter(([, nv]) => nv !== undefined && nv !== null && nv !== '')
        .map(([nk, nv]) => `${nk}: ${Array.isArray(nv) ? nv.join(', ') : nv}`)
        .join(', ');
      if (nested) parts.push(`${k} (${nested})`);
    } else if (Array.isArray(v)) {
      if (v.length > 0) parts.push(`${k}: [${v.join(', ')}]`);
    } else {
      parts.push(`${k}: ${v}`);
    }
  });
  return parts.length > 0 ? parts.join(' • ') : 'Completed';
};

export const AuditLogsView = ({
  logs: parentLogs = [],
  initialOperatorId = 'all',
  onClearOperatorFilter,
}) => {
  const [logs, setLogs] = useState(parentLogs);
  const [loading, setLoading] = useState(false);
  const [actorRoleFilter, setActorRoleFilter] = useState('all'); // 'all', 'superadmin', 'staff'
  const [entityFilter, setEntityFilter] = useState('all');
  const [operatorFilter, setOperatorFilter] = useState(initialOperatorId || 'all');
  const [search, setSearch] = useState('');

  useEffect(() => {
    setOperatorFilter(initialOperatorId || 'all');
  }, [initialOperatorId]);

  const fetchLogs = useCallback(async () => {
    setLoading(true);
    try {
      const res = await apiFetch('/api/admin/audit-logs?limit=250');
      if (res?.success && Array.isArray(res.logs)) {
        setLogs(res.logs);
      }
    } catch (_) {
      setLogs(parentLogs);
    } finally {
      setLoading(false);
    }
  }, [parentLogs]);

  useEffect(() => {
    fetchLogs();
  }, [fetchLogs]);

  const operatorOptions = useMemo(() => {
    const map = new Map();
    logs.forEach((l) => {
      const opId = String(l.operatorId || l.adminId?._id || l.adminId || '');
      if (!opId) return;
      if (!map.has(opId)) {
        map.set(opId, {
          id: opId,
          label: `${l.adminName || l.adminEmail || 'Operator'} (${l.actorRole === 'staff' ? l.staffRoleTitle || 'Staff' : 'Superadmin'})`,
        });
      }
    });
    return Array.from(map.values());
  }, [logs]);

  const filteredLogs = useMemo(() => {
    const q = search.trim().toLowerCase();
    return logs.filter((log) => {
      const isStaff = log.actorRole === 'staff';
      if (actorRoleFilter === 'staff' && !isStaff) return false;
      if (actorRoleFilter === 'superadmin' && isStaff) return false;

      if (entityFilter !== 'all' && log.targetType !== entityFilter) return false;

      const opId = String(log.operatorId || log.adminId?._id || log.adminId || '');
      if (operatorFilter !== 'all' && opId !== String(operatorFilter)) return false;

      if (q) {
        const hay = [
          log.action,
          log.adminName,
          log.adminEmail,
          log.staffRoleTitle,
          log.targetType,
          JSON.stringify(log.details || {}),
        ]
          .join(' ')
          .toLowerCase();
        if (!hay.includes(q)) return false;
      }

      return true;
    });
  }, [logs, actorRoleFilter, entityFilter, operatorFilter, search]);

  const handleOperatorSelect = (nextOp) => {
    setOperatorFilter(nextOp);
    if (nextOp === 'all' && onClearOperatorFilter) {
      onClearOperatorFilter();
    }
  };

  return (
    <div>
      {/* Filter Controls */}
      <div className="card" style={{ padding: '16px 20px', marginBottom: '18px' }}>
        <div
          style={{
            display: 'flex',
            justifyContent: 'space-between',
            alignItems: 'center',
            flexWrap: 'wrap',
            gap: '12px',
          }}
        >
          <div className="tabs-container" style={{ marginBottom: 0 }}>
            {[
              { key: 'all', label: 'All Operators' },
              { key: 'superadmin', label: '🛡️ Superadmins' },
              { key: 'staff', label: '👤 Staff Members' },
            ].map((tab) => (
              <button
                key={tab.key}
                type="button"
                className={`tab-btn ${actorRoleFilter === tab.key ? 'active' : ''}`}
                onClick={() => setActorRoleFilter(tab.key)}
              >
                {tab.label}
              </button>
            ))}
          </div>

          <div style={{ display: 'flex', alignItems: 'center', gap: '8px', flexWrap: 'wrap' }}>
            <div className="search-box" style={{ width: '240px' }}>
              <Search size={15} color="#64748b" />
              <input
                type="text"
                placeholder="Search action, staff, change..."
                value={search}
                onChange={(e) => setSearch(e.target.value)}
              />
            </div>

            <select
              className="form-control"
              style={{ width: 'auto', padding: '6px 10px', fontSize: '12.5px' }}
              value={operatorFilter}
              onChange={(e) => handleOperatorSelect(e.target.value)}
            >
              <option value="all">All Staff & Admins</option>
              {operatorOptions.map((op) => (
                <option key={op.id} value={op.id}>
                  {op.label}
                </option>
              ))}
            </select>

            <select
              className="form-control"
              style={{ width: 'auto', padding: '6px 10px', fontSize: '12.5px', textTransform: 'capitalize' }}
              value={entityFilter}
              onChange={(e) => setEntityFilter(e.target.value)}
            >
              {ENTITY_OPTIONS.map((ent) => (
                <option key={ent} value={ent}>
                  {ent === 'all' ? 'All Entities' : ent}
                </option>
              ))}
            </select>

            <button
              type="button"
              onClick={fetchLogs}
              disabled={loading}
              className="btn btn-secondary btn-sm"
              title="Refresh Audit Trail"
            >
              <RefreshCw size={14} className={loading ? 'spin' : ''} />
            </button>
          </div>
        </div>

        {operatorFilter !== 'all' && (
          <div style={{ marginTop: '10px', display: 'flex', alignItems: 'center', gap: '8px', fontSize: '12.5px' }}>
            <span style={{ color: 'var(--text-secondary)' }}>
              Showing changes made by selected operator ({filteredLogs.length} entries)
            </span>
            <button
              type="button"
              onClick={() => handleOperatorSelect('all')}
              className="btn btn-secondary btn-sm"
              style={{ padding: '2px 8px', fontSize: '11.5px' }}
            >
              <X size={12} /> Clear Filter
            </button>
          </div>
        )}
      </div>

      {/* Audit Logs Table */}
      <div className="card">
        <div className="card-header">
          <div className="card-title">
            <ScrollText size={18} color="#02200C" />
            <span>Staff & Superadmin Audit Trail ({filteredLogs.length})</span>
          </div>
        </div>

        <div className="table-responsive">
          <table className="pro-table">
            <thead>
              <tr>
                <th>Timestamp</th>
                <th>Operator & Access Role</th>
                <th>Action Executed</th>
                <th>Entity</th>
                <th>Changes & Operation Details</th>
              </tr>
            </thead>
            <tbody>
              {loading && filteredLogs.length === 0 ? (
                <tr>
                  <td colSpan="5" style={{ textAlign: 'center', padding: '32px', color: 'var(--text-muted)' }}>
                    Loading audit trail...
                  </td>
                </tr>
              ) : filteredLogs.length === 0 ? (
                <tr>
                  <td colSpan="5" style={{ textAlign: 'center', padding: '32px', color: 'var(--text-muted)' }}>
                    No audit log entries matched the current filters.
                  </td>
                </tr>
              ) : (
                filteredLogs.map((log) => {
                  const isStaff = log.actorRole === 'staff';
                  return (
                    <tr key={log._id}>
                      <td style={{ whiteSpace: 'nowrap' }}>
                        <div style={{ fontSize: '12px', color: 'var(--text-primary)', fontWeight: 600, display: 'flex', alignItems: 'center', gap: '4px' }}>
                          <Clock size={12} color="var(--text-muted)" />
                          <span>{new Date(log.createdAt).toLocaleDateString()}</span>
                        </div>
                        <div style={{ fontSize: '11px', color: 'var(--text-muted)', paddingLeft: '16px' }}>
                          {new Date(log.createdAt).toLocaleTimeString()}
                        </div>
                      </td>

                      <td>
                        <div style={{ display: 'flex', alignItems: 'center', gap: '6px', marginBottom: '3px' }}>
                          {isStaff ? (
                            <User size={14} color="#3730a3" />
                          ) : (
                            <Shield size={14} color="#166534" />
                          )}
                          <span style={{ fontWeight: 700, color: 'var(--text-primary)' }}>
                            {log.adminName || log.adminEmail || 'Administrator'}
                          </span>
                          <span
                            style={{
                              fontSize: '10px',
                              fontWeight: 800,
                              padding: '1px 7px',
                              borderRadius: '999px',
                              backgroundColor: isStaff ? '#e0e7ff' : '#dcfce7',
                              color: isStaff ? '#3730a3' : '#166534',
                            }}
                          >
                            {isStaff ? log.staffRoleTitle || 'Staff' : 'Superadmin'}
                          </span>
                        </div>
                        <div style={{ fontSize: '11px', color: 'var(--text-muted)', paddingLeft: '20px' }}>
                          {log.adminEmail || '—'}
                          {log.ipAddress ? ` • IP: ${log.ipAddress}` : ''}
                        </div>
                      </td>

                      <td>
                        <span
                          style={{
                            fontFamily: 'var(--font-mono)',
                            fontSize: '11px',
                            fontWeight: 700,
                            backgroundColor: '#ebefe6',
                            color: '#02200C',
                            padding: '3px 8px',
                            borderRadius: '5px',
                            display: 'inline-block',
                          }}
                        >
                          {log.action}
                        </span>
                      </td>

                      <td>
                        <span style={{ textTransform: 'capitalize', fontWeight: 700, fontSize: '12px' }}>
                          {log.targetType || 'system'}
                        </span>
                      </td>

                      <td style={{ maxWidth: '460px' }}>
                        <div style={{ fontSize: '12.5px', color: 'var(--text-secondary)', lineHeight: 1.45, wordBreak: 'break-word' }}>
                          {formatAuditDetails(log.details)}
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
    </div>
  );
};
