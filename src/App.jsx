import React, { useState, useEffect, useCallback } from 'react';
import { io } from 'socket.io-client';
import { AuthProvider, useAuth } from './context/AuthContext';
import { apiFetch, API_BASE_URL } from './api';
import { Sidebar } from './components/Sidebar';
import { TopBar } from './components/TopBar';
import { LoginView } from './views/LoginView';
import { DashboardView } from './views/DashboardView';
import { VerificationQueueView } from './views/VerificationQueueView';
import { FarmersView } from './views/FarmersView';
import { AgentsView } from './views/AgentsView';
import { ProvidersView } from './views/ProvidersView';
import { BookingsView } from './views/BookingsView';
import { FinanceView } from './views/FinanceView';
import { ServicesView } from './views/ServicesView';
import { CategoriesView } from './views/CategoriesView';
import { NotificationsView } from './views/NotificationsView';
import { ReferralsView } from './views/ReferralsView';
import { RoleAnalyticsView } from './views/RoleAnalyticsView';
import { StaffManagementView } from './views/StaffManagementView';
import { AuditLogsView } from './views/AuditLogsView';
import { SettingsView } from './views/SettingsView';
import { LiveMapView } from './views/LiveMapView';
import { AdminProfileModal } from './components/AdminProfileModal';

const VALID_VIEWS = new Set([
  'dashboard',
  'role_analytics',
  'live_map',
  'verification',
  'farmers',
  'agents',
  'referrals',
  'providers',
  'bookings',
  'finance',
  'services',
  'categories',
  'notifications',
  'staff',
  'audit',
  'settings',
]);

const VIEW_PERMISSION_MAP = {
  dashboard: 'dashboard',
  role_analytics: 'dashboard',
  live_map: 'dashboard',
  verification: 'verification',
  farmers: 'farmers',
  agents: 'agents',
  referrals: 'agents',
  providers: 'providers',
  bookings: 'bookings',
  finance: 'finance',
  services: 'catalog',
  categories: 'catalog',
  notifications: 'notifications',
  staff: 'staff_management',
  audit: 'audit_logs',
  settings: 'settings',
};

const parseHashRoute = () => {
  const rawHash = window.location.hash.replace(/^#\/?/, '').trim();
  if (!rawHash) {
    return { view: 'dashboard', subAction: null, targetId: null };
  }
  const parts = rawHash.split('/').filter(Boolean);
  const view = VALID_VIEWS.has(parts[0]) ? parts[0] : 'dashboard';
  const subAction = parts[1] || null;
  const targetId = parts[2] || null;
  return { view, subAction, targetId };
};

const AdminApp = () => {
  const { admin, loading, hasPermission, refreshAuth } = useAuth();
  const [route, setRoute] = useState(parseHashRoute);
  const currentView = route.view;
  const [searchQuery, setSearchQuery] = useState('');
  const [isRefreshing, setIsRefreshing] = useState(false);
  const [isProcessing, setIsProcessing] = useState(false);
  const [isAdminProfileOpen, setIsAdminProfileOpen] = useState(false);

  const navigateTo = useCallback((path) => {
    const normalized = path.startsWith('/') ? path : `/${path}`;
    const targetHash = `#${normalized}`;
    if (window.location.hash !== targetHash) {
      window.location.hash = targetHash;
    } else {
      setRoute(parseHashRoute());
    }
  }, []);

  useEffect(() => {
    if (!window.location.hash) {
      window.location.replace('#/dashboard');
    }
    const handleHashChange = () => {
      setRoute(parseHashRoute());
    };
    window.addEventListener('hashchange', handleHashChange);
    return () => window.removeEventListener('hashchange', handleHashChange);
  }, []);

  useEffect(() => {
    if (loading || !admin) return;
    const reqPerm = VIEW_PERMISSION_MAP[currentView];
    if (reqPerm && !hasPermission(reqPerm)) {
      const firstAllowed = Object.entries(VIEW_PERMISSION_MAP).find(([, perm]) =>
        hasPermission(perm)
      );
      if (firstAllowed && firstAllowed[0] !== currentView) {
        navigateTo(`/${firstAllowed[0]}`);
      }
    }
  }, [loading, admin, currentView, hasPermission, navigateTo]);

  // System Data Stores
  const [dashboardData, setDashboardData] = useState(null);
  const [queueData, setQueueData] = useState(null);
  const [farmers, setFarmers] = useState([]);
  const [agents, setAgents] = useState([]);
  const [providers, setProviders] = useState([]);
  const [bookings, setBookings] = useState([]);
  const [payouts, setPayouts] = useState([]);
  const [transactions, setTransactions] = useState([]);
  const [services, setServices] = useState([]);
  const [categories, setCategories] = useState([]);
  const [auditLogs, setAuditLogs] = useState([]);
  const [commissions, setCommissions] = useState([]);

  // Fetch all core admin datasets
  const fetchAllData = useCallback(async () => {
    if (!admin) return;
    setIsRefreshing(true);
    try {
      const [
        kpiRes,
        queueRes,
        farmersRes,
        agentsRes,
        providersRes,
        bookingsRes,
        payoutsRes,
        txRes,
        servRes,
        catRes,
        auditRes,
        commRes,
      ] = await Promise.all([
        apiFetch('/api/admin/kpis').catch(() => null),
        apiFetch('/api/admin/verification/queue').catch(() => null),
        apiFetch('/api/admin/farmers').catch(() => ({ farmers: [] })),
        apiFetch('/api/admin/agents').catch(() => ({ agents: [] })),
        apiFetch('/api/admin/providers').catch(() => ({ providers: [] })),
        apiFetch('/api/admin/bookings').catch(() => ({ bookings: [] })),
        apiFetch('/api/admin/payouts').catch(() => ({ payouts: [] })),
        apiFetch('/api/admin/transactions').catch(() => ({ transactions: [] })),
        apiFetch('/api/services?all=true').catch(() => ({ services: [] })),
        apiFetch('/api/services/categories').catch(() => ({ categories: [] })),
        apiFetch('/api/admin/audit-logs').catch(() => ({ logs: [] })),
        apiFetch('/api/admin/commissions').catch(() => ({ commissions: [] })),
      ]);

      if (kpiRes) setDashboardData(kpiRes);
      if (queueRes) setQueueData(queueRes);
      if (farmersRes) setFarmers(farmersRes.farmers || []);
      if (agentsRes) setAgents(agentsRes.agents || []);
      if (providersRes) setProviders(providersRes.providers || []);
      if (bookingsRes) setBookings(bookingsRes.bookings || []);
      if (payoutsRes) setPayouts(payoutsRes.payouts || []);
      if (txRes) setTransactions(txRes.transactions || []);
      if (servRes) setServices(servRes.services || []);
      if (catRes) setCategories(catRes.categories || []);
      if (auditRes) setAuditLogs(auditRes.logs || []);
      if (commRes) setCommissions(commRes.commissions || []);
    } catch (err) {
      console.error('Data sync error:', err);
    } finally {
      setIsRefreshing(false);
    }
  }, [admin]);

  // Initial load
  useEffect(() => {
    if (admin) {
      fetchAllData();
    }
  }, [admin, fetchAllData]);

  // Socket.IO real-time subscriptions
  useEffect(() => {
    if (!admin) return;

    const socket = io(API_BASE_URL);

    socket.emit('join_role', 'admin');
    if (admin._id) {
      socket.emit('join_user', admin._id);
    }

    socket.on('new_kyc_submission', () => {
      fetchAllData();
    });

    socket.on('new_payout_request', () => {
      fetchAllData();
    });

    socket.on('new_booking_created', () => {
      fetchAllData();
    });

    socket.on('booking_updated', () => {
      fetchAllData();
    });

    socket.on('booking_dispute_raised', () => {
      fetchAllData();
    });

    socket.on('booking_dispute_updated', () => {
      fetchAllData();
    });

    socket.on('notification', () => {
      fetchAllData();
    });

    return () => {
      socket.disconnect();
    };
  }, [admin, fetchAllData]);

  // Actions
  const handleProcessVerification = async (userRole, targetId, action, reason) => {
    setIsProcessing(true);
    try {
      await apiFetch(`/api/admin/verification/${userRole}/${targetId}`, {
        method: 'PUT',
        body: JSON.stringify({ action, reason }),
      });
      await fetchAllData();
    } catch (err) {
      alert(`Action failed: ${err.message}`);
    } finally {
      setIsProcessing(false);
    }
  };

  const handleToggleUserStatus = async (userId, status, reason) => {
    try {
      await apiFetch(`/api/admin/users/${userId}/status`, {
        method: 'PUT',
        body: JSON.stringify({ status, reason }),
      });
      await fetchAllData();
    } catch (err) {
      alert(`Status toggle failed: ${err.message}`);
    }
  };

  const handleProcessPayout = async (payoutId, action, utrReference, adminNotes) => {
    setIsProcessing(true);
    try {
      await apiFetch(`/api/admin/payouts/${payoutId}`, {
        method: 'PUT',
        body: JSON.stringify({ action, utrReference, adminNotes }),
      });
      await fetchAllData();
    } catch (err) {
      alert(`Payout processing failed: ${err.message}`);
    } finally {
      setIsProcessing(false);
    }
  };

  const handleSaveService = async (serviceId, payload) => {
    setIsProcessing(true);
    try {
      const endpoint = serviceId ? `/api/admin/services/${serviceId}` : '/api/admin/services';
      const method = serviceId ? 'PUT' : 'POST';

      await apiFetch(endpoint, {
        method,
        body: JSON.stringify(payload),
      });
      await fetchAllData();
    } catch (err) {
      alert(`Save service failed: ${err.message}`);
    } finally {
      setIsProcessing(false);
    }
  };

  const handleSaveCategory = async (categoryId, payload) => {
    setIsProcessing(true);
    try {
      const endpoint = categoryId ? `/api/admin/categories/${categoryId}` : '/api/admin/categories';
      const method = categoryId ? 'PUT' : 'POST';

      await apiFetch(endpoint, {
        method,
        body: JSON.stringify(payload),
      });
      await fetchAllData();
    } catch (err) {
      alert(`Save category failed: ${err.message}`);
    } finally {
      setIsProcessing(false);
    }
  };

  const handleDeleteCategory = async (categoryId) => {
    const category = categories.find((c) => c._id === categoryId);
    const categoryName = category ? category.name : 'this category';
    const mappedServices = services.filter(
      (s) => (s.category?._id || s.category) === categoryId
    );

    let cascade = false;
    if (mappedServices.length > 0) {
      const confirmCascade = window.confirm(
        `Category "${categoryName}" has ${mappedServices.length} active service(s) assigned to it.\n\n` +
        `Do you want to delete this category AND remove all ${mappedServices.length} associated service(s)?`
      );
      if (!confirmCascade) return;
      cascade = true;
    } else {
      if (!window.confirm(`Are you sure you want to delete category "${categoryName}"?`)) return;
    }

    setIsProcessing(true);
    try {
      await apiFetch(`/api/admin/categories/${categoryId}${cascade ? '?cascade=true' : ''}`, {
        method: 'DELETE',
      });
      await fetchAllData();
    } catch (err) {
      if (err.message && err.message.toLowerCase().includes('active services')) {
        const forceConfirm = window.confirm(
          `${err.message}\n\nWould you like to force delete this category along with all associated services?`
        );
        if (forceConfirm) {
          try {
            await apiFetch(`/api/admin/categories/${categoryId}?cascade=true`, {
              method: 'DELETE',
            });
            await fetchAllData();
            return;
          } catch (retryErr) {
            alert(`Force delete failed: ${retryErr.message}`);
          }
        }
      } else {
        alert(`Delete category failed: ${err.message}`);
      }
    } finally {
      setIsProcessing(false);
    }
  };

  const handleDeleteService = async (serviceId) => {
    if (!window.confirm('Are you sure you want to delete this service offering?')) return;
    setIsProcessing(true);
    try {
      await apiFetch(`/api/admin/services/${serviceId}`, {
        method: 'DELETE',
      });
      await fetchAllData();
    } catch (err) {
      alert(`Delete service failed: ${err.message}`);
    } finally {
      setIsProcessing(false);
    }
  };

  const handleReviewServiceApproval = async (serviceId, approvalStatus, rejectionReason) => {
    setIsProcessing(true);
    try {
      try {
        await apiFetch(`/api/admin/services/${serviceId}/approval`, {
          method: 'PUT',
          body: JSON.stringify({ approvalStatus, rejectionReason }),
        });
      } catch (err) {
        // Fallback: If aaPanel PM2 hasn't reloaded /approval route yet, update via /api/admin/services/:id
        await apiFetch(`/api/admin/services/${serviceId}`, {
          method: 'PUT',
          body: JSON.stringify({
            approvalStatus,
            rejectionReason: rejectionReason || '',
            isActive: approvalStatus === 'approved',
          }),
        });
      }
      await fetchAllData();
    } catch (err) {
      alert(`Review service failed: ${err.message}`);
    } finally {
      setIsProcessing(false);
    }
  };

  if (loading) {
    return (
      <div
        style={{
          minHeight: '100vh',
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'center',
          background: 'var(--surface)',
        }}
      >
        <div style={{ textAlign: 'center' }}>
          <div className="pulse-beacon" style={{ width: '16px', height: '16px', margin: '0 auto 12px' }}></div>
          <div style={{ fontSize: '14px', fontWeight: 600, color: 'var(--text-secondary)' }}>
            Establishing ProFarmer Admin Link...
          </div>
        </div>
      </div>
    );
  }

  if (!admin) {
    return <LoginView />;
  }

  const getViewTitle = () => {
    switch (currentView) {
      case 'live_map':
        return 'Geospatial Radar & Live Fleet Operations';
      case 'dashboard':
        return 'Operational Command & Radar';
      case 'role_analytics':
        return 'Cross-Role Analytics & Insights';
      case 'verification':
        return 'Verification & KYC Queue';
      case 'farmers':
        return 'Grower & Farm Directory';
      case 'agents':
        return 'Field Agent & Coverage Network';
      case 'referrals':
        return 'Field Agent Referral Analytics';
      case 'providers':
        return 'Service Provider Management & Fleets';
      case 'bookings':
        return 'Field Operations Dispatch Cockpit';
      case 'finance':
        return 'Ecosystem Wallets & Payout Engine';
      case 'services':
        return 'Services & Machinery Catalog';
      case 'categories':
        return 'Service Categories & Taxonomy';
      case 'notifications':
        return 'Push Notification Dispatcher';
      case 'staff':
        return 'Console Staff & Role-Based Access Control';
      case 'audit':
        return 'Administrative Audit Trail';
      case 'settings':
        return 'Global Platform Settings';
      default:
        return 'ProFarmer Console';
    }
  };

  const pendingQueueCount = queueData?.counts?.total || 0;
  const pendingPayoutCount = payouts.filter((p) => p.status === 'pending').length;
  const pendingProvidersCount = providers.filter(
    (p) => p.kycStatus === 'pending' || p.status === 'pending_verification'
  ).length;
  const pendingServicesCount = services.filter((s) => s.approvalStatus === 'pending').length;
  const openDisputesCount = bookings.filter((b) => b.dispute?.status === 'open').length;

  return (
    <div className="app-container">
      <Sidebar
        currentView={currentView}
        onViewChange={(view) => {
          navigateTo(`/${view}`);
          setSearchQuery('');
        }}
        pendingQueueCount={pendingQueueCount}
        pendingPayoutCount={pendingPayoutCount}
        pendingProvidersCount={pendingProvidersCount}
        pendingServicesCount={pendingServicesCount}
        openDisputesCount={openDisputesCount}
        onOpenAdminProfile={() => setIsAdminProfileOpen(true)}
      />

      <div className="main-viewport">
        <TopBar
          title={getViewTitle()}
          onRefresh={fetchAllData}
          isRefreshing={isRefreshing}
          searchQuery={searchQuery}
          onSearchChange={['farmers', 'agents', 'providers', 'bookings'].includes(currentView) ? setSearchQuery : null}
          onOpenAdminProfile={() => setIsAdminProfileOpen(true)}
        />

        <main className="page-content">
          {VIEW_PERMISSION_MAP[currentView] &&
          !hasPermission(VIEW_PERMISSION_MAP[currentView]) ? (
            <div
              className="surface-card"
              style={{
                padding: '48px 32px',
                textAlign: 'center',
                maxWidth: '520px',
                margin: '48px auto',
              }}
            >
              <h3 style={{ margin: '0 0 8px 0', fontSize: '18px' }}>Access Restricted</h3>
              <p style={{ margin: 0, color: 'var(--text-secondary)', fontSize: '14px' }}>
                Your staff role does not have permission to view this module. Contact a Super
                Administrator to request additional access roles.
              </p>
            </div>
          ) : (
            <>
          {currentView === 'dashboard' && (
            <DashboardView
              data={dashboardData}
              onNavigate={(v) => navigateTo(`/${v}`)}
            />
          )}

          {currentView === 'live_map' && (
            <LiveMapView
              bookings={bookings}
              providers={providers}
            />
          )}

          {currentView === 'verification' && (
            <VerificationQueueView
              queueData={queueData}
              agents={agents}
              onProcessVerification={handleProcessVerification}
              isProcessing={isProcessing}
            />
          )}

          {currentView === 'farmers' && (
            <FarmersView
              farmers={farmers}
              agents={agents}
              bookings={bookings}
              searchQuery={searchQuery}
              onToggleUserStatus={handleToggleUserStatus}
              onRefreshData={fetchAllData}
            />
          )}

          {currentView === 'agents' && (
            <AgentsView
              agents={agents}
              onToggleUserStatus={handleToggleUserStatus}
              onRefreshData={fetchAllData}
              onViewAgentReferrals={(agent) => {
                if (agent?._id) {
                  navigateTo(`/referrals/agent/${agent._id}`);
                }
              }}
            />
          )}

          {currentView === 'referrals' && (
            <ReferralsView
              farmers={farmers}
              agents={agents}
              commissions={commissions}
              bookings={bookings}
              onRefreshParent={fetchAllData}
              initialAgentId={
                route.subAction === 'agent' && route.targetId ? route.targetId : 'all'
              }
              onSelectAgentFilter={(agentId) =>
                navigateTo(agentId && agentId !== 'all' ? `/referrals/agent/${agentId}` : '/referrals')
              }
            />
          )}

          {currentView === 'role_analytics' && (
            <RoleAnalyticsView
              initialRole={
                ['overview', 'farmers', 'agents', 'providers'].includes(route.subAction)
                  ? route.subAction
                  : 'overview'
              }
              onSelectRole={(roleKey) =>
                navigateTo(roleKey && roleKey !== 'overview' ? `/role_analytics/${roleKey}` : '/role_analytics')
              }
              onNavigate={navigateTo}
              farmers={farmers}
              agents={agents}
              providers={providers}
              bookings={bookings}
              commissions={commissions}
              payouts={payouts}
            />
          )}

          {currentView === 'providers' && (
            <ProvidersView
              providers={providers}
              onToggleUserStatus={handleToggleUserStatus}
              onProcessVerification={handleProcessVerification}
              onRefreshData={fetchAllData}
            />
          )}

          {currentView === 'bookings' && (
            <BookingsView
              bookings={bookings}
              providers={providers}
              onRefreshData={fetchAllData}
            />
          )}

          {currentView === 'finance' && (
            <FinanceView
              bookings={bookings}
              payouts={payouts}
              transactions={transactions}
              commissions={commissions}
              onProcessPayout={handleProcessPayout}
              isProcessing={isProcessing}
            />
          )}

          {currentView === 'services' && (
            <ServicesView
              services={services}
              categories={categories}
              providers={providers}
              onSaveService={handleSaveService}
              onDeleteService={handleDeleteService}
              onReviewApproval={handleReviewServiceApproval}
              isProcessing={isProcessing}
              routeAction={route.subAction}
              routeId={route.targetId}
              onNavigate={navigateTo}
            />
          )}

          {currentView === 'categories' && (
            <CategoriesView
              categories={categories}
              services={services}
              onSaveCategory={handleSaveCategory}
              onDeleteCategory={handleDeleteCategory}
              onSaveService={handleSaveService}
              onDeleteService={handleDeleteService}
              isProcessing={isProcessing}
              routeAction={route.subAction}
              routeId={route.targetId}
              onNavigate={navigateTo}
            />
          )}

          {currentView === 'notifications' && (
            <NotificationsView
              farmers={farmers}
              agents={agents}
              providers={providers}
              categories={categories}
            />
          )}

          {currentView === 'staff' && (
            <StaffManagementView
              onViewOperatorLogs={(opId) => navigateTo(`/audit/operator/${opId}`)}
              onRefreshAuditLogs={fetchAllData}
            />
          )}

          {currentView === 'audit' && (
            <AuditLogsView
              logs={auditLogs}
              initialOperatorId={
                route.subAction === 'operator' && route.targetId ? route.targetId : 'all'
              }
              onClearOperatorFilter={() => navigateTo('/audit')}
            />
          )}

          {currentView === 'settings' && (
            <SettingsView />
          )}
            </>
          )}
        </main>
      </div>

      <AdminProfileModal
        isOpen={isAdminProfileOpen}
        onClose={() => setIsAdminProfileOpen(false)}
        onProfileUpdated={() => {
          refreshAuth?.();
          fetchAllData();
        }}
      />
    </div>
  );
};

export default function App() {
  return (
    <AuthProvider>
      <AdminApp />
    </AuthProvider>
  );
}
