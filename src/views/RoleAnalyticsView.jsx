import React, { useState, useEffect, useCallback } from 'react';
import {
  BarChart3,
  Users,
  Briefcase,
  Tractor,
  TrendingUp,
  IndianRupee,
  MapPin,
  Star,
  RefreshCw,
  CheckCircle2,
  Clock,
  Award,
  ArrowUpRight,
  Layers,
  Wallet,
  Activity,
} from 'lucide-react';
import { apiFetch } from '../api';

const RANGE_OPTIONS = [
  { key: '7d', label: '7 Days' },
  { key: '30d', label: '30 Days' },
  { key: '90d', label: '90 Days' },
  { key: 'all', label: 'All Time' },
];

const ROLE_TABS = [
  { key: 'overview', label: 'All Roles Overview', icon: BarChart3 },
  { key: 'farmers', label: 'Farmers', icon: Users },
  { key: 'agents', label: 'Field Agents', icon: Briefcase },
  { key: 'providers', label: 'Service Providers', icon: Tractor },
];

const formatCurrency = (val = 0) => `₹${Math.round(Number(val) || 0).toLocaleString('en-IN')}`;

const StatusBadge = ({ status }) => {
  const isPositive = status === 'active' || status === 'approved';
  const isPending = status === 'pending' || status === 'pending_verification';
  return (
    <span
      style={{
        display: 'inline-block',
        padding: '2px 8px',
        borderRadius: '999px',
        fontSize: '11px',
        fontWeight: 700,
        textTransform: 'capitalize',
        backgroundColor: isPositive
          ? 'var(--success-bg)'
          : isPending
          ? 'var(--warning-bg)'
          : 'var(--error-bg)',
        color: isPositive ? '#059669' : isPending ? '#d97706' : '#dc2626',
      }}
    >
      {(status || 'unknown').replace('_', ' ')}
    </span>
  );
};

const ProgressRow = ({ label, value, max, displayValue, color = 'var(--primary)' }) => {
  const pct = max > 0 ? Math.min(100, Math.round((value / max) * 100)) : 0;
  return (
    <div style={{ marginBottom: '12px' }}>
      <div
        style={{
          display: 'flex',
          justifyContent: 'space-between',
          fontSize: '12.5px',
          marginBottom: '5px',
          color: 'var(--text-primary)',
        }}
      >
        <span style={{ fontWeight: 600 }}>{label}</span>
        <span style={{ fontWeight: 700, color: 'var(--text-secondary)' }}>{displayValue}</span>
      </div>
      <div
        style={{
          height: '8px',
          borderRadius: '999px',
          backgroundColor: 'var(--surface-container)',
          overflow: 'hidden',
        }}
      >
        <div
          style={{
            height: '100%',
            width: `${pct}%`,
            backgroundColor: color,
            borderRadius: '999px',
            transition: 'width 0.3s ease',
          }}
        />
      </div>
    </div>
  );
};

const DonutBreakdown = ({ title, subtitle, segments = [], centerLabel, centerValue }) => {
  const total = segments.reduce((sum, s) => sum + (s.value || 0), 0);
  const radius = 52;
  const circumference = 2 * Math.PI * radius;
  let runningOffset = 0;

  return (
    <div className="card" style={{ padding: '20px' }}>
      <div style={{ marginBottom: '14px' }}>
        <h3 style={{ fontSize: '15px', fontWeight: 700, color: 'var(--text-primary)', margin: 0 }}>{title}</h3>
        {subtitle && (
          <p style={{ fontSize: '12px', color: 'var(--text-muted)', margin: '3px 0 0' }}>{subtitle}</p>
        )}
      </div>

      <div style={{ display: 'flex', alignItems: 'center', gap: '20px', flexWrap: 'wrap' }}>
        <div style={{ position: 'relative', width: '132px', height: '132px', flexShrink: 0 }}>
          <svg width="132" height="132" viewBox="0 0 132 132">
            <circle
              cx="66"
              cy="66"
              r={radius}
              fill="transparent"
              stroke="var(--surface-container)"
              strokeWidth="16"
            />
            {total > 0 &&
              segments.map((seg) => {
                const dash = (seg.value / total) * circumference;
                const offset = -runningOffset;
                runningOffset += dash;
                return (
                  <circle
                    key={seg.label}
                    cx="66"
                    cy="66"
                    r={radius}
                    fill="transparent"
                    stroke={seg.color}
                    strokeWidth="16"
                    strokeDasharray={`${dash} ${circumference - dash}`}
                    strokeDashoffset={offset}
                    transform="rotate(-90 66 66)"
                  />
                );
              })}
          </svg>
          <div
            style={{
              position: 'absolute',
              inset: 0,
              display: 'flex',
              flexDirection: 'column',
              alignItems: 'center',
              justifyContent: 'center',
              textAlign: 'center',
            }}
          >
            <span style={{ fontSize: '20px', fontWeight: 800, color: 'var(--text-primary)' }}>
              {centerValue}
            </span>
            <span style={{ fontSize: '10.5px', fontWeight: 600, color: 'var(--text-muted)' }}>
              {centerLabel}
            </span>
          </div>
        </div>

        <div style={{ flex: 1, minWidth: '150px', display: 'flex', flexDirection: 'column', gap: '8px' }}>
          {segments.map((seg) => {
            const pct = total > 0 ? Math.round((seg.value / total) * 100) : 0;
            return (
              <div
                key={seg.label}
                style={{
                  display: 'flex',
                  justifyContent: 'space-between',
                  alignItems: 'center',
                  fontSize: '12.5px',
                }}
              >
                <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
                  <span
                    style={{
                      width: '10px',
                      height: '10px',
                      borderRadius: '3px',
                      backgroundColor: seg.color,
                      display: 'inline-block',
                    }}
                  />
                  <span style={{ color: 'var(--text-secondary)', fontWeight: 600 }}>{seg.label}</span>
                </div>
                <span style={{ fontWeight: 700, color: 'var(--text-primary)' }}>
                  {seg.displayValue ?? seg.value}{' '}
                  <span style={{ color: 'var(--text-muted)', fontWeight: 500 }}>({pct}%)</span>
                </span>
              </div>
            );
          })}
        </div>
      </div>
    </div>
  );
};

const MonthlyRoleChart = ({ series = [] }) => {
  const maxSignups = Math.max(
    1,
    ...series.flatMap((m) => [m.farmers || 0, m.agents || 0, m.providers || 0, m.bookings || 0])
  );

  return (
    <div className="card" style={{ padding: '20px' }}>
      <div
        style={{
          display: 'flex',
          justifyContent: 'space-between',
          alignItems: 'flex-start',
          gap: '12px',
          flexWrap: 'wrap',
          marginBottom: '16px',
        }}
      >
        <div>
          <h3 style={{ fontSize: '15px', fontWeight: 700, color: 'var(--text-primary)', margin: 0 }}>
            6-Month Role Growth & Bookings Trend
          </h3>
          <p style={{ fontSize: '12px', color: 'var(--text-muted)', margin: '3px 0 0' }}>
            Monthly registrations by role alongside completed/created bookings
          </p>
        </div>

        <div style={{ display: 'flex', gap: '12px', flexWrap: 'wrap', fontSize: '11.5px', fontWeight: 600 }}>
          <span style={{ display: 'flex', alignItems: 'center', gap: '5px' }}>
            <span style={{ width: '9px', height: '9px', borderRadius: '2px', backgroundColor: '#10b981' }} />
            Farmers
          </span>
          <span style={{ display: 'flex', alignItems: 'center', gap: '5px' }}>
            <span style={{ width: '9px', height: '9px', borderRadius: '2px', backgroundColor: '#6366f1' }} />
            Agents
          </span>
          <span style={{ display: 'flex', alignItems: 'center', gap: '5px' }}>
            <span style={{ width: '9px', height: '9px', borderRadius: '2px', backgroundColor: '#f59e0b' }} />
            Providers
          </span>
          <span style={{ display: 'flex', alignItems: 'center', gap: '5px' }}>
            <span style={{ width: '9px', height: '9px', borderRadius: '2px', backgroundColor: '#0ea5e9' }} />
            Bookings
          </span>
        </div>
      </div>

      {series.length === 0 ? (
        <div style={{ padding: '32px', textAlign: 'center', color: 'var(--text-muted)', fontSize: '13px' }}>
          No monthly trend records yet.
        </div>
      ) : (
        <div style={{ display: 'grid', gridTemplateColumns: `repeat(${series.length}, minmax(0, 1fr))`, gap: '10px', alignItems: 'end' }}>
          {series.map((m) => {
            const bars = [
              { label: 'Farmers', val: m.farmers || 0, color: '#10b981' },
              { label: 'Agents', val: m.agents || 0, color: '#6366f1' },
              { label: 'Providers', val: m.providers || 0, color: '#f59e0b' },
              { label: 'Bookings', val: m.bookings || 0, color: '#0ea5e9' },
            ];
            return (
              <div key={m.key} style={{ display: 'flex', flexDirection: 'column', alignItems: 'center', gap: '8px' }}>
                <div
                  style={{
                    height: '130px',
                    width: '100%',
                    display: 'flex',
                    alignItems: 'flex-end',
                    justifyContent: 'center',
                    gap: '4px',
                    padding: '0 4px',
                    borderBottom: '1px solid var(--border-light)',
                  }}
                >
                  {bars.map((b) => {
                    const h = b.val > 0 ? Math.max(8, Math.round((b.val / maxSignups) * 116)) : 3;
                    return (
                      <div
                        key={b.label}
                        title={`${m.label} • ${b.label}: ${b.val}`}
                        style={{
                          width: '12px',
                          height: `${h}px`,
                          backgroundColor: b.val > 0 ? b.color : 'var(--surface-container)',
                          borderRadius: '4px 4px 0 0',
                          transition: 'height 0.25s ease',
                        }}
                      />
                    );
                  })}
                </div>
                <div style={{ textAlign: 'center' }}>
                  <div style={{ fontSize: '11.5px', fontWeight: 700, color: 'var(--text-primary)' }}>{m.label}</div>
                  <div style={{ fontSize: '10.5px', color: 'var(--text-muted)' }}>
                    {formatCurrency(m.gmv || 0)}
                  </div>
                </div>
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
};

export const RoleAnalyticsView = ({
  initialRole = 'overview',
  onSelectRole,
  onNavigate,
  farmers = [],
  agents = [],
  providers = [],
  bookings = [],
  commissions = [],
  payouts = [],
}) => {
  const [activeRole, setActiveRole] = useState(initialRole || 'overview');
  const [range, setRange] = useState('30d');
  const [loading, setLoading] = useState(true);
  const [analytics, setAnalytics] = useState(null);
  const [usingFallback, setUsingFallback] = useState(false);

  useEffect(() => {
    setActiveRole(initialRole || 'overview');
  }, [initialRole]);

  const handleRoleChange = (nextRole) => {
    setActiveRole(nextRole);
    if (onSelectRole) {
      onSelectRole(nextRole);
    }
  };

  const buildFallbackAnalytics = useCallback(() => {
    const completedBookings = bookings.filter((b) => b.status === 'completed');
    const gmv = completedBookings.reduce((sum, b) => sum + (b.pricing?.totalAmount || 0), 0);
    const totalLand = farmers.reduce((sum, f) => sum + (Number(f.totalLandSize) || 0), 0);
    const referredFarmers = farmers.filter((f) => f.referredBy || f.referredByAgentId);
    const totalComms = commissions.reduce((sum, c) => sum + (c.commissionAmount || 0), 0);
    const onlineProviders = providers.filter((p) => p.isOnline).length;
    const machinesCount = providers.reduce(
      (sum, p) => sum + (Array.isArray(p.machineryFleet) ? p.machineryFleet.length : 0),
      0
    );

    const activeOf = (arr) => arr.filter((u) => u.status === 'active').length;
    const pendingOf = (arr) =>
      arr.filter((u) => u.status === 'pending_verification' || u.status === 'pending').length;

    return {
      range,
      overview: {
        users: {
          totalAllRoles: farmers.length + agents.length + providers.length,
          newInRange: 0,
          farmers: { total: farmers.length, active: activeOf(farmers), pending: pendingOf(farmers), newInRange: 0 },
          agents: { total: agents.length, active: activeOf(agents), pending: pendingOf(agents), newInRange: 0 },
          providers: {
            total: providers.length,
            active: activeOf(providers),
            pending: pendingOf(providers),
            newInRange: 0,
            onlineNow: onlineProviders,
          },
        },
        operations: {
          totalBookingsInRange: bookings.length,
          completedBookingsInRange: completedBookings.length,
          totalGmvInRange: gmv,
          platformFeeInRange: completedBookings.reduce((s, b) => s + (b.pricing?.platformFee || 0), 0),
          providerPayoutsGenerated: completedBookings.reduce(
            (s, b) => s + (b.pricing?.providerPayoutAmount || 0),
            0
          ),
          agentCommissionsGenerated: totalComms,
          completionRate: bookings.length > 0 ? Math.round((completedBookings.length / bookings.length) * 100) : 0,
        },
        monthlySeries: [],
      },
      farmers: {
        summary: {
          total: farmers.length,
          active: activeOf(farmers),
          pending: pendingOf(farmers),
          totalLandAcres: Number(totalLand.toFixed(1)),
          avgLandAcres: farmers.length > 0 ? Number((totalLand / farmers.length).toFixed(1)) : 0,
          referredCount: referredFarmers.length,
          directCount: farmers.length - referredFarmers.length,
          referredSharePct: farmers.length > 0 ? Math.round((referredFarmers.length / farmers.length) * 100) : 0,
          totalBookings: bookings.length,
          completedBookings: completedBookings.length,
          farmersWithBookings: farmers.filter((f) => (f.totalBookingsCount || 0) > 0).length,
          repeatFarmersCount: farmers.filter((f) => (f.totalBookingsCount || 0) >= 2).length,
          repeatRatePct: 0,
          totalSpend: gmv,
          avgSpendPerActiveFarmer: 0,
          totalWalletBalance: farmers.reduce((s, f) => s + (f.walletBalance || 0), 0),
          soilReportsInRange: 0,
        },
        byDistrict: [],
        paymentMethods: [],
        leaderboard: [...farmers]
          .sort((a, b) => (b.totalSpent || 0) - (a.totalSpent || 0))
          .slice(0, 10)
          .map((f) => ({
            _id: f._id,
            name: f.name,
            phone: f.phone,
            status: f.status,
            district: f.district || 'N/A',
            village: f.village || 'N/A',
            totalLandSize: f.totalLandSize || 0,
            landUnit: f.landUnit || 'acres',
            isReferred: Boolean(f.referredBy || f.referredByAgentId),
            bookingsCount: f.totalBookingsCount || 0,
            totalSpent: f.totalSpent || 0,
          })),
      },
      agents: {
        summary: {
          total: agents.length,
          active: activeOf(agents),
          pending: pendingOf(agents),
          totalReferredFarmers: referredFarmers.length,
          approvedReferredFarmers: referredFarmers.filter((f) => f.kycStatus === 'approved').length,
          bookedReferredFarmers: referredFarmers.filter((f) => (f.totalBookingsCount || 0) > 0).length,
          approvalConversionPct: 0,
          bookingConversionPct: 0,
          totalClusters: agents.reduce((s, a) => s + (a.coverageClusters?.length || 0), 0),
          visitedClusters: 0,
          clusterVisitPct: 0,
          commissionsTotal: totalComms,
          commissionsPending: commissions
            .filter((c) => c.status === 'pending')
            .reduce((s, c) => s + (c.commissionAmount || 0), 0),
          commissionsVested: commissions
            .filter((c) => c.status === 'vested')
            .reduce((s, c) => s + (c.commissionAmount || 0), 0),
          payoutsProcessed: payouts
            .filter((p) => p.userRole === 'agent' && p.status === 'processed')
            .reduce((s, p) => s + (p.amount || 0), 0),
          payoutsPending: payouts
            .filter((p) => p.userRole === 'agent' && p.status === 'pending')
            .reduce((s, p) => s + (p.amount || 0), 0),
        },
        funnel: [
          { stage: 'Farmers Referred', count: referredFarmers.length },
          {
            stage: 'KYC Approved',
            count: referredFarmers.filter((f) => f.kycStatus === 'approved').length,
          },
          {
            stage: 'Placed ≥1 Booking',
            count: referredFarmers.filter((f) => (f.totalBookingsCount || 0) > 0).length,
          },
        ],
        leaderboard: [...agents]
          .sort((a, b) => (b.totalReferredFarmers || 0) - (a.totalReferredFarmers || 0))
          .slice(0, 10)
          .map((a) => ({
            _id: a._id,
            name: a.name,
            phone: a.phone,
            status: a.status,
            agentCode: a.agentCode,
            clustersCount: a.coverageClusters?.length || 0,
            totalReferrals: a.totalReferredFarmers || 0,
            approvedReferrals: a.activeFarmersCount || 0,
            generatedBookings: 0,
            generatedGmv: 0,
            commissionEarned: a.totalEarned || 0,
            availableBalance: a.availableCommission || 0,
          })),
      },
      providers: {
        summary: {
          total: providers.length,
          active: activeOf(providers),
          pending: pendingOf(providers),
          onlineNow: onlineProviders,
          onlineRatePct:
            activeOf(providers) > 0 ? Math.round((onlineProviders / activeOf(providers)) * 100) : 0,
          totalMachines: machinesCount,
          availableMachines: machinesCount,
          totalJobs: bookings.filter((b) => b.providerId).length,
          completedJobs: completedBookings.length,
          activeJobs: bookings.filter((b) =>
            ['assigned', 'in_progress', 'completion_pending'].includes(b.status)
          ).length,
          cancelledOrRejected: bookings.filter((b) => ['cancelled', 'rejected'].includes(b.status)).length,
          avgRating: null,
          totalReviews: 0,
          totalProviderEarnings: completedBookings.reduce(
            (s, b) => s + (b.pricing?.providerPayoutAmount || 0),
            0
          ),
          payoutsProcessed: payouts
            .filter((p) => p.userRole === 'provider' && p.status === 'processed')
            .reduce((s, p) => s + (p.amount || 0), 0),
          payoutsPending: payouts
            .filter((p) => p.userRole === 'provider' && p.status === 'pending')
            .reduce((s, p) => s + (p.amount || 0), 0),
        },
        jobOutcomes: {
          completed: completedBookings.length,
          active: bookings.filter((b) =>
            ['assigned', 'in_progress', 'completion_pending'].includes(b.status)
          ).length,
          pending: bookings.filter((b) => b.status === 'pending_broadcast').length,
          cancelledOrRejected: bookings.filter((b) => ['cancelled', 'rejected'].includes(b.status)).length,
        },
        ratingDistribution: { 5: 0, 4: 0, 3: 0, 2: 0, 1: 0 },
        byCategory: [],
        leaderboard: providers.slice(0, 10).map((p) => ({
          _id: p._id,
          name: p.name,
          enterpriseName: p.enterpriseName || p.name,
          contractorId: p.contractorId || 'N/A',
          primaryCategory: p.primaryCategory || 'General',
          isOnline: Boolean(p.isOnline),
          status: p.status,
          fleetSize: Array.isArray(p.machineryFleet) ? p.machineryFleet.length : 0,
          totalJobs: 0,
          completedJobs: 0,
          completionRate: null,
          avgRating: null,
          totalReviews: 0,
          earnings: p.earnings?.totalAllTime || 0,
        })),
      },
    };
  }, [farmers, agents, providers, bookings, commissions, payouts, range]);

  const fetchAnalytics = useCallback(async () => {
    setLoading(true);
    setUsingFallback(false);
    try {
      const res = await apiFetch(`/api/admin/analytics/roles?range=${range}`);
      if (res?.success) {
        setAnalytics(res);
      } else {
        setUsingFallback(true);
        setAnalytics(buildFallbackAnalytics());
      }
    } catch (err) {
      console.warn('Failed to fetch /api/admin/analytics/roles, using reactive fallback:', err.message);
      setUsingFallback(true);
      setAnalytics(buildFallbackAnalytics());
    } finally {
      setLoading(false);
    }
  }, [range, buildFallbackAnalytics]);

  useEffect(() => {
    fetchAnalytics();
  }, [fetchAnalytics]);

  const overview = analytics?.overview || {};
  const overviewUsers = overview.users || {};
  const overviewOps = overview.operations || {};
  const farmersData = analytics?.farmers || {};
  const agentsData = analytics?.agents || {};
  const providersData = analytics?.providers || {};

  const fSum = farmersData.summary || {};
  const aSum = agentsData.summary || {};
  const pSum = providersData.summary || {};

  return (
    <div className="view-container">
      {/* Header Controls */}
      <div
        style={{
          display: 'flex',
          justifyContent: 'space-between',
          alignItems: 'center',
          gap: '16px',
          flexWrap: 'wrap',
          marginBottom: '20px',
        }}
      >
        <div>
          <h1
            style={{
              fontSize: '24px',
              fontWeight: 800,
              margin: 0,
              color: 'var(--text-primary)',
              display: 'flex',
              alignItems: 'center',
              gap: '10px',
            }}
          >
            <BarChart3 size={26} style={{ color: 'var(--primary)' }} />
            Role Performance & Ecosystem Analytics
          </h1>
          <p style={{ margin: '4px 0 0', fontSize: '13px', color: 'var(--text-muted)' }}>
            Unified operational, acquisition, conversion, and revenue metrics across Farmers, Field Agents, and Service Providers.
          </p>
        </div>

        <div style={{ display: 'flex', alignItems: 'center', gap: '10px', flexWrap: 'wrap' }}>
          <div className="tabs-container" style={{ marginBottom: 0 }}>
            {RANGE_OPTIONS.map((opt) => (
              <button
                key={opt.key}
                type="button"
                className={`tab-btn ${range === opt.key ? 'active' : ''}`}
                onClick={() => setRange(opt.key)}
              >
                {opt.label}
              </button>
            ))}
          </div>

          <button
            type="button"
            onClick={fetchAnalytics}
            disabled={loading}
            className="btn btn-secondary"
            style={{ display: 'flex', alignItems: 'center', gap: '6px' }}
          >
            <RefreshCw size={15} className={loading ? 'spin' : ''} />
            Refresh
          </button>
        </div>
      </div>

      {/* Role Switcher Tabs */}
      <div className="tabs-container" style={{ marginBottom: '24px', flexWrap: 'wrap' }}>
        {ROLE_TABS.map((tab) => {
          const Icon = tab.icon;
          const isActive = activeRole === tab.key;
          const count =
            tab.key === 'farmers'
              ? fSum.total
              : tab.key === 'agents'
              ? aSum.total
              : tab.key === 'providers'
              ? pSum.total
              : overviewUsers.totalAllRoles;
          return (
            <button
              key={tab.key}
              type="button"
              className={`tab-btn ${isActive ? 'active' : ''}`}
              onClick={() => handleRoleChange(tab.key)}
              style={{ display: 'flex', alignItems: 'center', gap: '6px' }}
            >
              <Icon size={15} />
              <span>{tab.label}</span>
              {typeof count === 'number' && <span className="pill-count">{count}</span>}
            </button>
          );
        })}
      </div>

      {usingFallback && (
        <div
          style={{
            marginBottom: '16px',
            padding: '10px 14px',
            borderRadius: '8px',
            backgroundColor: 'var(--warning-bg)',
            color: '#b45309',
            fontSize: '12.5px',
            fontWeight: 600,
          }}
        >
          Showing locally cached store metrics because live analytics endpoint could not be reached.
        </div>
      )}

      {/* ==================== TAB 1: ALL ROLES OVERVIEW ==================== */}
      {activeRole === 'overview' && (
        <div>
          <div className="kpi-grid" style={{ marginBottom: '24px' }}>
            <div className="kpi-card">
              <div className="kpi-card-header">
                <span className="kpi-title">Ecosystem Users</span>
                <div className="kpi-icon-wrap forest">
                  <Users size={18} />
                </div>
              </div>
              <div className="kpi-value">{overviewUsers.totalAllRoles || 0}</div>
              <div className="kpi-footer-metric">
                <span className="kpi-pill forest">+{overviewUsers.newInRange || 0} joined in range</span>
              </div>
            </div>

            <div className="kpi-card">
              <div className="kpi-card-header">
                <span className="kpi-title">Bookings & Completion</span>
                <div className="kpi-icon-wrap blue">
                  <Activity size={18} />
                </div>
              </div>
              <div className="kpi-value">{overviewOps.totalBookingsInRange || 0}</div>
              <div className="kpi-footer-metric">
                <span className="kpi-pill blue">
                  {overviewOps.completedBookingsInRange || 0} completed ({overviewOps.completionRate || 0}%)
                </span>
              </div>
            </div>

            <div className="kpi-card">
              <div className="kpi-card-header">
                <span className="kpi-title">Completed GMV</span>
                <div className="kpi-icon-wrap emerald">
                  <IndianRupee size={18} />
                </div>
              </div>
              <div className="kpi-value">{formatCurrency(overviewOps.totalGmvInRange || 0)}</div>
              <div className="kpi-footer-metric">
                <span className="kpi-pill forest">
                  Platform Fee: {formatCurrency(overviewOps.platformFeeInRange || 0)}
                </span>
              </div>
            </div>

            <div className="kpi-card">
              <div className="kpi-card-header">
                <span className="kpi-title">Partner Disbursements</span>
                <div className="kpi-icon-wrap amber">
                  <Wallet size={18} />
                </div>
              </div>
              <div className="kpi-value">
                {formatCurrency(
                  (overviewOps.providerPayoutsGenerated || 0) + (overviewOps.agentCommissionsGenerated || 0)
                )}
              </div>
              <div className="kpi-footer-metric">
                <span className="kpi-pill amber">
                  Providers {formatCurrency(overviewOps.providerPayoutsGenerated || 0)} • Agents{' '}
                  {formatCurrency(overviewOps.agentCommissionsGenerated || 0)}
                </span>
              </div>
            </div>
          </div>

          {/* 3 Side-by-Side Role Summary Cards */}
          <div
            style={{
              display: 'grid',
              gridTemplateColumns: 'repeat(auto-fit, minmax(280px, 1fr))',
              gap: '16px',
              marginBottom: '24px',
            }}
          >
            {/* Farmers Card */}
            <div className="card" style={{ padding: '20px' }}>
              <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '12px' }}>
                <div style={{ display: 'flex', alignItems: 'center', gap: '10px' }}>
                  <div className="kpi-icon-wrap forest">
                    <Users size={18} />
                  </div>
                  <div>
                    <h3 style={{ margin: 0, fontSize: '15px', fontWeight: 800 }}>Farmers</h3>
                    <span style={{ fontSize: '11.5px', color: 'var(--text-muted)' }}>Demand Side</span>
                  </div>
                </div>
                <button
                  type="button"
                  onClick={() => handleRoleChange('farmers')}
                  className="btn btn-secondary btn-sm"
                >
                  Details <ArrowUpRight size={13} />
                </button>
              </div>
              <div style={{ display: 'grid', gridTemplateColumns: 'repeat(3, 1fr)', gap: '8px', marginBottom: '14px' }}>
                <div style={{ padding: '8px', borderRadius: '8px', backgroundColor: 'var(--surface-container)', textAlign: 'center' }}>
                  <div style={{ fontSize: '17px', fontWeight: 800 }}>{fSum.total || 0}</div>
                  <div style={{ fontSize: '10.5px', color: 'var(--text-muted)' }}>Total</div>
                </div>
                <div style={{ padding: '8px', borderRadius: '8px', backgroundColor: 'var(--success-bg)', textAlign: 'center' }}>
                  <div style={{ fontSize: '17px', fontWeight: 800, color: '#059669' }}>{fSum.active || 0}</div>
                  <div style={{ fontSize: '10.5px', color: '#059669' }}>Active</div>
                </div>
                <div style={{ padding: '8px', borderRadius: '8px', backgroundColor: 'var(--warning-bg)', textAlign: 'center' }}>
                  <div style={{ fontSize: '17px', fontWeight: 800, color: '#d97706' }}>{fSum.pending || 0}</div>
                  <div style={{ fontSize: '10.5px', color: '#d97706' }}>Pending</div>
                </div>
              </div>
              <div style={{ fontSize: '12.5px', color: 'var(--text-secondary)', display: 'flex', flexDirection: 'column', gap: '6px' }}>
                <div style={{ display: 'flex', justifyContent: 'space-between' }}>
                  <span>Cultivated Land Tracked</span>
                  <strong>{fSum.totalLandAcres || 0} acres</strong>
                </div>
                <div style={{ display: 'flex', justifyContent: 'space-between' }}>
                  <span>Agent-Referred Share</span>
                  <strong>{fSum.referredSharePct || 0}% ({fSum.referredCount || 0})</strong>
                </div>
                <div style={{ display: 'flex', justifyContent: 'space-between' }}>
                  <span>Repeat Booking Rate</span>
                  <strong>{fSum.repeatRatePct || 0}%</strong>
                </div>
              </div>
            </div>

            {/* Agents Card */}
            <div className="card" style={{ padding: '20px' }}>
              <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '12px' }}>
                <div style={{ display: 'flex', alignItems: 'center', gap: '10px' }}>
                  <div className="kpi-icon-wrap blue">
                    <Briefcase size={18} />
                  </div>
                  <div>
                    <h3 style={{ margin: 0, fontSize: '15px', fontWeight: 800 }}>Field Agents</h3>
                    <span style={{ fontSize: '11.5px', color: 'var(--text-muted)' }}>Acquisition & Territory</span>
                  </div>
                </div>
                <button
                  type="button"
                  onClick={() => handleRoleChange('agents')}
                  className="btn btn-secondary btn-sm"
                >
                  Details <ArrowUpRight size={13} />
                </button>
              </div>
              <div style={{ display: 'grid', gridTemplateColumns: 'repeat(3, 1fr)', gap: '8px', marginBottom: '14px' }}>
                <div style={{ padding: '8px', borderRadius: '8px', backgroundColor: 'var(--surface-container)', textAlign: 'center' }}>
                  <div style={{ fontSize: '17px', fontWeight: 800 }}>{aSum.total || 0}</div>
                  <div style={{ fontSize: '10.5px', color: 'var(--text-muted)' }}>Total</div>
                </div>
                <div style={{ padding: '8px', borderRadius: '8px', backgroundColor: 'var(--success-bg)', textAlign: 'center' }}>
                  <div style={{ fontSize: '17px', fontWeight: 800, color: '#059669' }}>{aSum.active || 0}</div>
                  <div style={{ fontSize: '10.5px', color: '#059669' }}>Active</div>
                </div>
                <div style={{ padding: '8px', borderRadius: '8px', backgroundColor: 'var(--warning-bg)', textAlign: 'center' }}>
                  <div style={{ fontSize: '17px', fontWeight: 800, color: '#d97706' }}>{aSum.pending || 0}</div>
                  <div style={{ fontSize: '10.5px', color: '#d97706' }}>Pending</div>
                </div>
              </div>
              <div style={{ fontSize: '12.5px', color: 'var(--text-secondary)', display: 'flex', flexDirection: 'column', gap: '6px' }}>
                <div style={{ display: 'flex', justifyContent: 'space-between' }}>
                  <span>Total Farmers Referred</span>
                  <strong>{aSum.totalReferredFarmers || 0}</strong>
                </div>
                <div style={{ display: 'flex', justifyContent: 'space-between' }}>
                  <span>Referral Approval Rate</span>
                  <strong>{aSum.approvalConversionPct || 0}%</strong>
                </div>
                <div style={{ display: 'flex', justifyContent: 'space-between' }}>
                  <span>Commissions Generated</span>
                  <strong>{formatCurrency(aSum.commissionsTotal || 0)}</strong>
                </div>
              </div>
            </div>

            {/* Providers Card */}
            <div className="card" style={{ padding: '20px' }}>
              <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '12px' }}>
                <div style={{ display: 'flex', alignItems: 'center', gap: '10px' }}>
                  <div className="kpi-icon-wrap amber">
                    <Tractor size={18} />
                  </div>
                  <div>
                    <h3 style={{ margin: 0, fontSize: '15px', fontWeight: 800 }}>Service Providers</h3>
                    <span style={{ fontSize: '11.5px', color: 'var(--text-muted)' }}>Supply & Fulfillment</span>
                  </div>
                </div>
                <button
                  type="button"
                  onClick={() => handleRoleChange('providers')}
                  className="btn btn-secondary btn-sm"
                >
                  Details <ArrowUpRight size={13} />
                </button>
              </div>
              <div style={{ display: 'grid', gridTemplateColumns: 'repeat(3, 1fr)', gap: '8px', marginBottom: '14px' }}>
                <div style={{ padding: '8px', borderRadius: '8px', backgroundColor: 'var(--surface-container)', textAlign: 'center' }}>
                  <div style={{ fontSize: '17px', fontWeight: 800 }}>{pSum.total || 0}</div>
                  <div style={{ fontSize: '10.5px', color: 'var(--text-muted)' }}>Total</div>
                </div>
                <div style={{ padding: '8px', borderRadius: '8px', backgroundColor: 'var(--success-bg)', textAlign: 'center' }}>
                  <div style={{ fontSize: '17px', fontWeight: 800, color: '#059669' }}>{pSum.onlineNow || 0}</div>
                  <div style={{ fontSize: '10.5px', color: '#059669' }}>Online Now</div>
                </div>
                <div style={{ padding: '8px', borderRadius: '8px', backgroundColor: 'var(--warning-bg)', textAlign: 'center' }}>
                  <div style={{ fontSize: '17px', fontWeight: 800, color: '#d97706' }}>{pSum.pending || 0}</div>
                  <div style={{ fontSize: '10.5px', color: '#d97706' }}>Pending</div>
                </div>
              </div>
              <div style={{ fontSize: '12.5px', color: 'var(--text-secondary)', display: 'flex', flexDirection: 'column', gap: '6px' }}>
                <div style={{ display: 'flex', justifyContent: 'space-between' }}>
                  <span>Machinery Fleet Units</span>
                  <strong>{pSum.totalMachines || 0} units</strong>
                </div>
                <div style={{ display: 'flex', justifyContent: 'space-between' }}>
                  <span>Completed Jobs</span>
                  <strong>{pSum.completedJobs || 0}</strong>
                </div>
                <div style={{ display: 'flex', justifyContent: 'space-between' }}>
                  <span>Average Farmer Rating</span>
                  <strong>
                    {pSum.avgRating !== null && pSum.avgRating !== undefined
                      ? `${pSum.avgRating} ★ (${pSum.totalReviews})`
                      : 'No reviews yet'}
                  </strong>
                </div>
              </div>
            </div>
          </div>

          {/* Trend Chart + Role Composition Ring */}
          <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(340px, 1fr))', gap: '16px' }}>
            <MonthlyRoleChart series={overview.monthlySeries || []} />
            <DonutBreakdown
              title="Platform Role Composition"
              subtitle="Distribution of registered accounts across the 3 user roles"
              centerValue={overviewUsers.totalAllRoles || 0}
              centerLabel="Total Accounts"
              segments={[
                { label: 'Farmers', value: fSum.total || 0, color: '#10b981' },
                { label: 'Field Agents', value: aSum.total || 0, color: '#6366f1' },
                { label: 'Service Providers', value: pSum.total || 0, color: '#f59e0b' },
              ]}
            />
          </div>
        </div>
      )}

      {/* ==================== TAB 2: FARMERS ANALYTICS ==================== */}
      {activeRole === 'farmers' && (
        <div>
          <div className="kpi-grid" style={{ marginBottom: '24px' }}>
            <div className="kpi-card">
              <div className="kpi-card-header">
                <span className="kpi-title">Registered Farmers</span>
                <div className="kpi-icon-wrap forest">
                  <Users size={18} />
                </div>
              </div>
              <div className="kpi-value">{fSum.total || 0}</div>
              <div className="kpi-footer-metric">
                <span className="kpi-pill forest">
                  {fSum.active || 0} active • {fSum.pending || 0} pending KYC
                </span>
              </div>
            </div>

            <div className="kpi-card">
              <div className="kpi-card-header">
                <span className="kpi-title">Farm Land Tracked</span>
                <div className="kpi-icon-wrap emerald">
                  <MapPin size={18} />
                </div>
              </div>
              <div className="kpi-value">{fSum.totalLandAcres || 0} ac</div>
              <div className="kpi-footer-metric">
                <span className="kpi-pill forest">Avg {fSum.avgLandAcres || 0} acres / farmer</span>
              </div>
            </div>

            <div className="kpi-card">
              <div className="kpi-card-header">
                <span className="kpi-title">Booking Engagement</span>
                <div className="kpi-icon-wrap blue">
                  <TrendingUp size={18} />
                </div>
              </div>
              <div className="kpi-value">{fSum.totalBookings || 0}</div>
              <div className="kpi-footer-metric">
                <span className="kpi-pill blue">
                  {fSum.repeatFarmersCount || 0} repeat farmers ({fSum.repeatRatePct || 0}%)
                </span>
              </div>
            </div>

            <div className="kpi-card">
              <div className="kpi-card-header">
                <span className="kpi-title">Farmer Spend & Wallets</span>
                <div className="kpi-icon-wrap amber">
                  <IndianRupee size={18} />
                </div>
              </div>
              <div className="kpi-value">{formatCurrency(fSum.totalSpend || 0)}</div>
              <div className="kpi-footer-metric">
                <span className="kpi-pill amber">
                  Wallets: {formatCurrency(fSum.totalWalletBalance || 0)} • {fSum.soilReportsInRange || 0} soil tests
                </span>
              </div>
            </div>
          </div>

          <div
            style={{
              display: 'grid',
              gridTemplateColumns: 'repeat(auto-fit, minmax(300px, 1fr))',
              gap: '16px',
              marginBottom: '24px',
            }}
          >
            <DonutBreakdown
              title="Farmer Acquisition Source"
              subtitle="Agent-assisted onboarding vs direct mobile app signups"
              centerValue={fSum.total || 0}
              centerLabel="Farmers"
              segments={[
                { label: 'Agent Referred', value: fSum.referredCount || 0, color: '#6366f1' },
                { label: 'Direct Organic', value: fSum.directCount || 0, color: '#10b981' },
              ]}
            />

            <div className="card" style={{ padding: '20px' }}>
              <h3 style={{ fontSize: '15px', fontWeight: 700, margin: '0 0 4px' }}>Payment Methods</h3>
              <p style={{ fontSize: '12px', color: 'var(--text-muted)', margin: '0 0 14px' }}>
                Booking payment channel preferences in selected range
              </p>
              {(farmersData.paymentMethods || []).length === 0 ? (
                <div style={{ color: 'var(--text-muted)', fontSize: '13px' }}>No bookings in this range.</div>
              ) : (
                farmersData.paymentMethods.map((pm) => (
                  <ProgressRow
                    key={pm.method}
                    label={pm.method.replace(/_/g, ' ').toUpperCase()}
                    value={pm.count}
                    max={Math.max(1, fSum.totalBookings || 1)}
                    displayValue={`${pm.count} bookings (${formatCurrency(pm.amount)})`}
                    color="#0ea5e9"
                  />
                ))
              )}
            </div>

            <div className="card" style={{ padding: '20px' }}>
              <h3 style={{ fontSize: '15px', fontWeight: 700, margin: '0 0 4px' }}>Top Districts</h3>
              <p style={{ fontSize: '12px', color: 'var(--text-muted)', margin: '0 0 14px' }}>
                Farmer concentration and land holding by district
              </p>
              {(farmersData.byDistrict || []).length === 0 ? (
                <div style={{ color: 'var(--text-muted)', fontSize: '13px' }}>No district data available.</div>
              ) : (
                farmersData.byDistrict.map((d) => (
                  <ProgressRow
                    key={d.district}
                    label={d.district}
                    value={d.farmers}
                    max={Math.max(1, farmersData.byDistrict[0]?.farmers || 1)}
                    displayValue={`${d.farmers} farmers • ${Math.round(d.acres)} ac`}
                    color="#10b981"
                  />
                ))
              )}
            </div>
          </div>

          {/* Top Farmers Table */}
          <div className="card" style={{ padding: '20px' }}>
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '14px' }}>
              <h3 style={{ fontSize: '16px', fontWeight: 800, margin: 0 }}>Top Farmers by Activity & Spend</h3>
              <button type="button" onClick={() => onNavigate?.('/farmers')} className="btn btn-secondary btn-sm">
                Open Farmers Directory →
              </button>
            </div>
            <div style={{ overflowX: 'auto' }}>
              <table className="pro-table">
                <thead>
                  <tr>
                    <th>Farmer</th>
                    <th>Village / District</th>
                    <th>Land Size</th>
                    <th>Source</th>
                    <th>Bookings</th>
                    <th>Total Spend</th>
                    <th>Status</th>
                  </tr>
                </thead>
                <tbody>
                  {(farmersData.leaderboard || []).length === 0 ? (
                    <tr>
                      <td colSpan="7" style={{ textAlign: 'center', padding: '28px', color: 'var(--text-muted)' }}>
                        No farmer records found.
                      </td>
                    </tr>
                  ) : (
                    farmersData.leaderboard.map((f) => (
                      <tr key={f._id}>
                        <td>
                          <div style={{ fontWeight: 700 }}>{f.name}</div>
                          <div style={{ fontSize: '11.5px', color: 'var(--text-muted)' }}>{f.phone}</div>
                        </td>
                        <td>
                          <div>{f.village}</div>
                          <div style={{ fontSize: '11.5px', color: 'var(--text-muted)' }}>{f.district}</div>
                        </td>
                        <td>
                          <strong>{f.totalLandSize}</strong> {f.landUnit}
                        </td>
                        <td>{f.isReferred ? 'Agent Referred' : 'Direct'}</td>
                        <td>
                          <strong>{f.bookingsCount}</strong>
                        </td>
                        <td style={{ fontWeight: 700 }}>{formatCurrency(f.totalSpent)}</td>
                        <td>
                          <StatusBadge status={f.status} />
                        </td>
                      </tr>
                    ))
                  )}
                </tbody>
              </table>
            </div>
          </div>
        </div>
      )}

      {/* ==================== TAB 3: FIELD AGENTS ANALYTICS ==================== */}
      {activeRole === 'agents' && (
        <div>
          <div className="kpi-grid" style={{ marginBottom: '24px' }}>
            <div className="kpi-card">
              <div className="kpi-card-header">
                <span className="kpi-title">Field Agent Network</span>
                <div className="kpi-icon-wrap blue">
                  <Briefcase size={18} />
                </div>
              </div>
              <div className="kpi-value">{aSum.total || 0}</div>
              <div className="kpi-footer-metric">
                <span className="kpi-pill blue">
                  {aSum.active || 0} active • {aSum.pending || 0} pending KYC
                </span>
              </div>
            </div>

            <div className="kpi-card">
              <div className="kpi-card-header">
                <span className="kpi-title">Referral Funnel Output</span>
                <div className="kpi-icon-wrap forest">
                  <CheckCircle2 size={18} />
                </div>
              </div>
              <div className="kpi-value">{aSum.totalReferredFarmers || 0}</div>
              <div className="kpi-footer-metric">
                <span className="kpi-pill forest">
                  {aSum.approvalConversionPct || 0}% KYC approved • {aSum.bookingConversionPct || 0}% booked
                </span>
              </div>
            </div>

            <div className="kpi-card">
              <div className="kpi-card-header">
                <span className="kpi-title">Commissions Earned</span>
                <div className="kpi-icon-wrap emerald">
                  <IndianRupee size={18} />
                </div>
              </div>
              <div className="kpi-value">{formatCurrency(aSum.commissionsTotal || 0)}</div>
              <div className="kpi-footer-metric">
                <span className="kpi-pill forest">
                  Vested {formatCurrency(aSum.commissionsVested || 0)} • Pending {formatCurrency(aSum.commissionsPending || 0)}
                </span>
              </div>
            </div>

            <div className="kpi-card">
              <div className="kpi-card-header">
                <span className="kpi-title">Cluster Territory Coverage</span>
                <div className="kpi-icon-wrap amber">
                  <MapPin size={18} />
                </div>
              </div>
              <div className="kpi-value">{aSum.totalClusters || 0}</div>
              <div className="kpi-footer-metric">
                <span className="kpi-pill amber">
                  {aSum.visitedClusters || 0} visited ({aSum.clusterVisitPct || 0}%)
                </span>
              </div>
            </div>
          </div>

          <div
            style={{
              display: 'grid',
              gridTemplateColumns: 'repeat(auto-fit, minmax(320px, 1fr))',
              gap: '16px',
              marginBottom: '24px',
            }}
          >
            <div className="card" style={{ padding: '20px' }}>
              <h3 style={{ fontSize: '15px', fontWeight: 700, margin: '0 0 4px' }}>Referral Conversion Funnel</h3>
              <p style={{ fontSize: '12px', color: 'var(--text-muted)', margin: '0 0 16px' }}>
                Drop-off from agent farmer intake through KYC approval to first paid booking
              </p>
              {(agentsData.funnel || []).map((stage, idx) => {
                const top = Math.max(1, agentsData.funnel?.[0]?.count || 1);
                const colors = ['#6366f1', '#10b981', '#0ea5e9'];
                const pct = agentsData.funnel?.[0]?.count > 0 ? Math.round((stage.count / top) * 100) : 0;
                return (
                  <ProgressRow
                    key={stage.stage}
                    label={stage.stage}
                    value={stage.count}
                    max={top}
                    displayValue={`${stage.count} (${pct}%)`}
                    color={colors[idx % colors.length]}
                  />
                );
              })}
            </div>

            <DonutBreakdown
              title="Commission & Payout Health"
              subtitle={`Processed payouts: ${formatCurrency(aSum.payoutsProcessed || 0)} • Pending requests: ${formatCurrency(aSum.payoutsPending || 0)}`}
              centerValue={formatCurrency(aSum.commissionsTotal || 0)}
              centerLabel="Commissions"
              segments={[
                {
                  label: 'Vested',
                  value: aSum.commissionsVested || 0,
                  displayValue: formatCurrency(aSum.commissionsVested || 0),
                  color: '#10b981',
                },
                {
                  label: 'Pending Vesting',
                  value: aSum.commissionsPending || 0,
                  displayValue: formatCurrency(aSum.commissionsPending || 0),
                  color: '#f59e0b',
                },
              ]}
            />
          </div>

          {/* Agent Leaderboard */}
          <div className="card" style={{ padding: '20px' }}>
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '14px' }}>
              <h3 style={{ fontSize: '16px', fontWeight: 800, margin: 0 }}>Top Performing Field Agents</h3>
              <button type="button" onClick={() => onNavigate?.('/agents')} className="btn btn-secondary btn-sm">
                Open Agents Network →
              </button>
            </div>
            <div style={{ overflowX: 'auto' }}>
              <table className="pro-table">
                <thead>
                  <tr>
                    <th>Agent</th>
                    <th>Code</th>
                    <th>Referred</th>
                    <th>Approved</th>
                    <th>Bookings Generated</th>
                    <th>Generated GMV</th>
                    <th>Commission</th>
                    <th>Action</th>
                  </tr>
                </thead>
                <tbody>
                  {(agentsData.leaderboard || []).length === 0 ? (
                    <tr>
                      <td colSpan="8" style={{ textAlign: 'center', padding: '28px', color: 'var(--text-muted)' }}>
                        No field agent records found.
                      </td>
                    </tr>
                  ) : (
                    agentsData.leaderboard.map((a) => (
                      <tr key={a._id}>
                        <td>
                          <div style={{ fontWeight: 700 }}>{a.name}</div>
                          <div style={{ fontSize: '11.5px', color: 'var(--text-muted)' }}>{a.phone}</div>
                        </td>
                        <td>
                          <span style={{ fontFamily: 'monospace', fontWeight: 700 }}>{a.agentCode}</span>
                        </td>
                        <td>
                          <strong>{a.totalReferrals}</strong>
                        </td>
                        <td style={{ color: '#059669', fontWeight: 700 }}>{a.approvedReferrals}</td>
                        <td>{a.generatedBookings}</td>
                        <td>{formatCurrency(a.generatedGmv)}</td>
                        <td style={{ fontWeight: 700 }}>{formatCurrency(a.commissionEarned)}</td>
                        <td>
                          <button
                            type="button"
                            className="btn btn-secondary btn-sm"
                            onClick={() => onNavigate?.(`/referrals/agent/${a._id}`)}
                          >
                            View Referrals →
                          </button>
                        </td>
                      </tr>
                    ))
                  )}
                </tbody>
              </table>
            </div>
          </div>
        </div>
      )}

      {/* ==================== TAB 4: SERVICE PROVIDERS ANALYTICS ==================== */}
      {activeRole === 'providers' && (
        <div>
          <div className="kpi-grid" style={{ marginBottom: '24px' }}>
            <div className="kpi-card">
              <div className="kpi-card-header">
                <span className="kpi-title">Registered Providers</span>
                <div className="kpi-icon-wrap amber">
                  <Tractor size={18} />
                </div>
              </div>
              <div className="kpi-value">{pSum.total || 0}</div>
              <div className="kpi-footer-metric">
                <span className="kpi-pill forest">
                  {pSum.onlineNow || 0} online now ({pSum.onlineRatePct || 0}% of active)
                </span>
              </div>
            </div>

            <div className="kpi-card">
              <div className="kpi-card-header">
                <span className="kpi-title">Machinery Fleet Supply</span>
                <div className="kpi-icon-wrap blue">
                  <Layers size={18} />
                </div>
              </div>
              <div className="kpi-value">{pSum.totalMachines || 0}</div>
              <div className="kpi-footer-metric">
                <span className="kpi-pill blue">{pSum.availableMachines || 0} available units</span>
              </div>
            </div>

            <div className="kpi-card">
              <div className="kpi-card-header">
                <span className="kpi-title">Job Fulfillment</span>
                <div className="kpi-icon-wrap emerald">
                  <Award size={18} />
                </div>
              </div>
              <div className="kpi-value">{pSum.completedJobs || 0}</div>
              <div className="kpi-footer-metric">
                <span className="kpi-pill forest">
                  {pSum.activeJobs || 0} active • {formatCurrency(pSum.totalProviderEarnings || 0)} earned
                </span>
              </div>
            </div>

            <div className="kpi-card">
              <div className="kpi-card-header">
                <span className="kpi-title">Verified Farmer Rating</span>
                <div className="kpi-icon-wrap forest">
                  <Star size={18} />
                </div>
              </div>
              <div className="kpi-value">
                {pSum.avgRating !== null && pSum.avgRating !== undefined ? `${pSum.avgRating} ★` : '—'}
              </div>
              <div className="kpi-footer-metric">
                <span className="kpi-pill amber">
                  {pSum.totalReviews > 0 ? `Across ${pSum.totalReviews} rated jobs` : 'No reviews submitted yet'}
                </span>
              </div>
            </div>
          </div>

          <div
            style={{
              display: 'grid',
              gridTemplateColumns: 'repeat(auto-fit, minmax(300px, 1fr))',
              gap: '16px',
              marginBottom: '24px',
            }}
          >
            <DonutBreakdown
              title="Booking Outcomes"
              subtitle="Lifecycle distribution of jobs in selected range"
              centerValue={
                (providersData.jobOutcomes?.completed || 0) +
                (providersData.jobOutcomes?.active || 0) +
                (providersData.jobOutcomes?.pending || 0) +
                (providersData.jobOutcomes?.cancelledOrRejected || 0)
              }
              centerLabel="Bookings"
              segments={[
                { label: 'Completed', value: providersData.jobOutcomes?.completed || 0, color: '#10b981' },
                { label: 'In Progress / Assigned', value: providersData.jobOutcomes?.active || 0, color: '#0ea5e9' },
                { label: 'Broadcast Queue', value: providersData.jobOutcomes?.pending || 0, color: '#f59e0b' },
                {
                  label: 'Cancelled / Rejected',
                  value: providersData.jobOutcomes?.cancelledOrRejected || 0,
                  color: '#ef4444',
                },
              ]}
            />

            <div className="card" style={{ padding: '20px' }}>
              <h3 style={{ fontSize: '15px', fontWeight: 700, margin: '0 0 4px' }}>Rating Distribution</h3>
              <p style={{ fontSize: '12px', color: 'var(--text-muted)', margin: '0 0 14px' }}>
                Verified farmer ratings submitted on completed jobs
              </p>
              {[5, 4, 3, 2, 1].map((stars) => {
                const count = providersData.ratingDistribution?.[stars] || 0;
                return (
                  <ProgressRow
                    key={stars}
                    label={`${stars} Star${stars > 1 ? 's' : ''}`}
                    value={count}
                    max={Math.max(1, pSum.totalReviews || 1)}
                    displayValue={`${count} review${count === 1 ? '' : 's'}`}
                    color={stars >= 4 ? '#10b981' : stars === 3 ? '#f59e0b' : '#ef4444'}
                  />
                );
              })}
            </div>

            <div className="card" style={{ padding: '20px' }}>
              <h3 style={{ fontSize: '15px', fontWeight: 700, margin: '0 0 4px' }}>Supply by Category</h3>
              <p style={{ fontSize: '12px', color: 'var(--text-muted)', margin: '0 0 14px' }}>
                Fleet providers & completed volume across machinery categories
              </p>
              {(providersData.byCategory || []).length === 0 ? (
                <div style={{ color: 'var(--text-muted)', fontSize: '13px' }}>No category data available.</div>
              ) : (
                providersData.byCategory.slice(0, 6).map((c) => (
                  <ProgressRow
                    key={c.category}
                    label={c.category}
                    value={c.providers}
                    max={Math.max(1, pSum.total || 1)}
                    displayValue={`${c.providers} fleets • ${c.completedJobs} jobs`}
                    color="#6366f1"
                  />
                ))
              )}
            </div>
          </div>

          {/* Provider Leaderboard */}
          <div className="card" style={{ padding: '20px' }}>
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '14px' }}>
              <h3 style={{ fontSize: '16px', fontWeight: 800, margin: 0 }}>Top Performing Service Providers</h3>
              <button type="button" onClick={() => onNavigate?.('/providers')} className="btn btn-secondary btn-sm">
                Open Providers Directory →
              </button>
            </div>
            <div style={{ overflowX: 'auto' }}>
              <table className="pro-table">
                <thead>
                  <tr>
                    <th>Provider / Enterprise</th>
                    <th>Category</th>
                    <th>Online</th>
                    <th>Fleet</th>
                    <th>Completed Jobs</th>
                    <th>Completion %</th>
                    <th>Rating</th>
                    <th>Earnings</th>
                  </tr>
                </thead>
                <tbody>
                  {(providersData.leaderboard || []).length === 0 ? (
                    <tr>
                      <td colSpan="8" style={{ textAlign: 'center', padding: '28px', color: 'var(--text-muted)' }}>
                        No service provider records found.
                      </td>
                    </tr>
                  ) : (
                    providersData.leaderboard.map((p) => (
                      <tr key={p._id}>
                        <td>
                          <div style={{ fontWeight: 700 }}>{p.enterpriseName}</div>
                          <div style={{ fontSize: '11.5px', color: 'var(--text-muted)' }}>
                            {p.name} • {p.contractorId}
                          </div>
                        </td>
                        <td>{p.primaryCategory}</td>
                        <td>
                          <span
                            style={{
                              fontSize: '11.5px',
                              fontWeight: 700,
                              color: p.isOnline ? '#059669' : 'var(--text-muted)',
                            }}
                          >
                            {p.isOnline ? '● Online' : 'Offline'}
                          </span>
                        </td>
                        <td>{p.fleetSize} units</td>
                        <td>
                          <strong>{p.completedJobs}</strong> / {p.totalJobs}
                        </td>
                        <td>{p.completionRate !== null ? `${p.completionRate}%` : '—'}</td>
                        <td>
                          {p.avgRating !== null ? (
                            <strong>
                              {p.avgRating} ★ <span style={{ fontWeight: 500, color: 'var(--text-muted)' }}>({p.totalReviews})</span>
                            </strong>
                          ) : (
                            <span style={{ color: 'var(--text-muted)' }}>No reviews</span>
                          )}
                        </td>
                        <td style={{ fontWeight: 700 }}>{formatCurrency(p.earnings)}</td>
                      </tr>
                    ))
                  )}
                </tbody>
              </table>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
