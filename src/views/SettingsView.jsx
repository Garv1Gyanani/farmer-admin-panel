import React, { useEffect, useState } from 'react';
import {
  Clock,
  CreditCard,
  Radio,
  Save,
  ShieldCheck,
  Sliders,
  X,
} from 'lucide-react';
import { apiFetch } from '../api';

const DEFAULT_BOOKING_CONFIG = {
  bookingHoursOptions: [2, 4, 6, 8],
  extensionHoursOptions: [1, 2, 4],
  collectPaymentBeforeService: true,
  broadcastToAllProviders: false,
  alternativeServiceCharge: 0,
  providerCommissionPercent: 15,
  agentCommissionPercent: 10,
  defaultTimeSlots: [
    '6:00 AM - 8:00 AM',
    '8:00 AM - 10:00 AM',
    '10:00 AM - 12:00 PM',
    '12:00 PM - 2:00 PM',
    '2:00 PM - 4:00 PM',
    '4:00 PM - 6:00 PM',
  ],
};

export const SettingsView = () => {
  const [bookingConfig, setBookingConfig] = useState(DEFAULT_BOOKING_CONFIG);
  const [newBookingHour, setNewBookingHour] = useState('');
  const [newExtHour, setNewExtHour] = useState('');
  const [newTimeSlot, setNewTimeSlot] = useState('');
  const [loadingBookingCfg, setLoadingBookingCfg] = useState(true);
  const [savingBookingCfg, setSavingBookingCfg] = useState(false);
  const [bookingCfgMsg, setBookingCfgMsg] = useState(null);

  // Razorpay Gateway Settings
  const [keyId, setKeyId] = useState('');
  const [keySecret, setKeySecret] = useState('');
  const [webhookSecret, setWebhookSecret] = useState('');
  const [isLiveMode, setIsLiveMode] = useState(false);
  const [rzpUpdatedAt, setRzpUpdatedAt] = useState(null);
  const [loadingRzp, setLoadingRzp] = useState(true);
  const [savingRzp, setSavingRzp] = useState(false);
  const [rzpMsg, setRzpMsg] = useState(null);

  useEffect(() => {
    loadBookingConfig();
    loadRazorpaySettings();
  }, []);

  const loadBookingConfig = async () => {
    setLoadingBookingCfg(true);
    try {
      const res = await apiFetch('/api/admin/settings/booking-config');
      if (res?.config) {
        setBookingConfig({ ...DEFAULT_BOOKING_CONFIG, ...res.config });
      }
    } catch (err) {
      setBookingCfgMsg({ type: 'error', text: err.message || 'Failed to load settings' });
    } finally {
      setLoadingBookingCfg(false);
    }
  };

  const loadRazorpaySettings = async () => {
    setLoadingRzp(true);
    try {
      const res = await apiFetch('/api/admin/settings/razorpay');
      if (res?.settings) {
        setKeyId(res.settings.keyId || '');
        setKeySecret(res.settings.keySecretMasked || '');
        setWebhookSecret(res.settings.webhookSecret || '');
        setIsLiveMode(Boolean(res.settings.isLiveMode));
        setRzpUpdatedAt(res.settings.updatedAt ? new Date(res.settings.updatedAt).toLocaleString() : null);
      }
    } catch (err) {
      setRzpMsg({ type: 'error', text: err.message || 'Failed to load Razorpay settings' });
    } finally {
      setLoadingRzp(false);
    }
  };

  const handleSaveBookingConfig = async (e) => {
    if (e) e.preventDefault();
    const provComm = Number(bookingConfig.providerCommissionPercent ?? 15);
    const agentComm = Number(bookingConfig.agentCommissionPercent ?? 10);
    if (!Number.isFinite(provComm) || provComm < 0 || provComm > 100) {
      setBookingCfgMsg({ type: 'error', text: 'Service provider commission must be between 0% and 100%.' });
      return;
    }
    if (!Number.isFinite(agentComm) || agentComm < 0 || agentComm > 100) {
      setBookingCfgMsg({ type: 'error', text: 'Field agent commission must be between 0% and 100%.' });
      return;
    }
    if (agentComm > provComm) {
      setBookingCfgMsg({
        type: 'error',
        text: `Agent referral commission (${agentComm}%) cannot exceed Service Provider platform commission (${provComm}%).`,
      });
      return;
    }
    setSavingBookingCfg(true);
    setBookingCfgMsg(null);
    try {
      const res = await apiFetch('/api/admin/settings/booking-config', {
        method: 'PUT',
        body: JSON.stringify(bookingConfig),
      });
      if (res?.config) {
        setBookingConfig({ ...DEFAULT_BOOKING_CONFIG, ...res.config });
      }
      setBookingCfgMsg({ type: 'success', text: res?.message || 'Global booking & dispatch settings saved.' });
      setTimeout(() => setBookingCfgMsg(null), 3000);
    } catch (err) {
      setBookingCfgMsg({ type: 'error', text: err.message || 'Save failed' });
    } finally {
      setSavingBookingCfg(false);
    }
  };

  const handleSaveRazorpay = async (e) => {
    e.preventDefault();
    if (!keyId.trim().startsWith('rzp_')) {
      setRzpMsg({ type: 'error', text: 'Key ID must start with rzp_test_ or rzp_live_' });
      return;
    }
    setSavingRzp(true);
    setRzpMsg(null);
    try {
      const res = await apiFetch('/api/admin/settings/razorpay', {
        method: 'PUT',
        body: JSON.stringify({
          keyId: keyId.trim(),
          keySecret: keySecret.trim(),
          webhookSecret: webhookSecret.trim(),
          isLiveMode,
        }),
      });
      setRzpMsg({ type: 'success', text: res?.message || 'Razorpay gateway settings saved.' });
      await loadRazorpaySettings();
    } catch (err) {
      setRzpMsg({ type: 'error', text: err.message || 'Failed to save Razorpay keys' });
    } finally {
      setSavingRzp(false);
    }
  };

  const addNumberOption = (key, value, clearInput) => {
    const num = Number(value);
    if (!Number.isFinite(num) || num <= 0) return;
    const current = bookingConfig[key] || [];
    if (current.includes(num)) {
      clearInput('');
      return;
    }
    setBookingConfig({
      ...bookingConfig,
      [key]: [...current, num].sort((a, b) => a - b),
    });
    clearInput('');
  };

  const removeNumberOption = (key, val) => {
    setBookingConfig({
      ...bookingConfig,
      [key]: (bookingConfig[key] || []).filter((item) => item !== val),
    });
  };

  const addTimeSlot = () => {
    const trimmed = newTimeSlot.trim();
    if (!trimmed) return;
    const current = bookingConfig.defaultTimeSlots || [];
    if (current.includes(trimmed)) {
      setNewTimeSlot('');
      return;
    }
    setBookingConfig({
      ...bookingConfig,
      defaultTimeSlots: [...current, trimmed],
    });
    setNewTimeSlot('');
  };

  const removeTimeSlot = (slot) => {
    setBookingConfig({
      ...bookingConfig,
      defaultTimeSlots: (bookingConfig.defaultTimeSlots || []).filter((s) => s !== slot),
    });
  };

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: '20px' }}>
      {/* Header */}
      <div className="card" style={{ padding: '18px 22px', display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: '12px' }}>
        <div>
          <div style={{ fontSize: '18px', fontWeight: 800, color: 'var(--text-primary)', display: 'flex', alignItems: 'center', gap: '8px' }}>
            <Sliders size={18} color="var(--primary)" />
            <span>Global Platform Settings</span>
          </div>
          <div style={{ fontSize: '12.5px', color: 'var(--text-muted)', marginTop: '2px' }}>
            Centralized controls for booking hours, service extensions, dispatch visibility, payment policy, and payment gateway keys.
          </div>
        </div>
        <button
          type="button"
          onClick={handleSaveBookingConfig}
          disabled={savingBookingCfg || loadingBookingCfg}
          className="btn btn-primary"
          style={{ display: 'inline-flex', alignItems: 'center', gap: '6px', fontWeight: 700 }}
        >
          <Save size={15} />
          <span>{savingBookingCfg ? 'Saving...' : 'Save Global Policy'}</span>
        </button>
      </div>

      {bookingCfgMsg && (
        <div
          style={{
            padding: '10px 14px',
            borderRadius: '8px',
            fontSize: '12.5px',
            fontWeight: 700,
            backgroundColor: bookingCfgMsg.type === 'success' ? '#dcfce7' : '#fee2e2',
            color: bookingCfgMsg.type === 'success' ? '#166534' : '#991b1b',
            border: `1px solid ${bookingCfgMsg.type === 'success' ? '#86efac' : '#fca5a5'}`,
          }}
        >
          {bookingCfgMsg.text}
        </div>
      )}

      {/* 1. Dispatch & Payment Policies */}
      <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(320px, 1fr))', gap: '16px' }}>
        {/* Dispatch Visibility */}
        <div className="card" style={{ padding: '18px 20px', display: 'flex', flexDirection: 'column', justifyContent: 'space-between', gap: '12px' }}>
          <div>
            <div style={{ fontSize: '14px', fontWeight: 800, color: '#02200c', display: 'flex', alignItems: 'center', gap: '7px', marginBottom: '6px' }}>
              <Radio size={16} color="var(--primary)" />
              <span>Dispatch Visibility & Category Filter</span>
            </div>
            <div style={{ fontSize: '12px', color: 'var(--text-muted)', lineHeight: 1.5 }}>
              Control whether unassigned bookings (<code>pending_broadcast</code>) are filtered strictly by provider category/owned services, or broadcast to all online providers.
            </div>
          </div>
          <label
            style={{
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'space-between',
              padding: '12px',
              borderRadius: '8px',
              backgroundColor: bookingConfig.broadcastToAllProviders ? '#f0fdf4' : '#f8fafc',
              border: `1px solid ${bookingConfig.broadcastToAllProviders ? '#86efac' : 'var(--border-light)'}`,
              cursor: 'pointer',
            }}
          >
            <div>
              <div style={{ fontSize: '13px', fontWeight: 700, color: bookingConfig.broadcastToAllProviders ? '#166534' : 'var(--text-primary)' }}>
                Broadcast Dispatches to All Online Providers
              </div>
              <div style={{ fontSize: '11.5px', color: 'var(--text-muted)' }}>
                {bookingConfig.broadcastToAllProviders
                  ? 'ON — All online providers see & can accept any unassigned booking.'
                  : 'OFF — Providers only see bookings matching their primaryCategory or owned services.'}
              </div>
            </div>
            <input
              type="checkbox"
              checked={Boolean(bookingConfig.broadcastToAllProviders)}
              onChange={(e) => setBookingConfig({ ...bookingConfig, broadcastToAllProviders: e.target.checked })}
              style={{ accentColor: 'var(--primary)', width: '18px', height: '18px', flexShrink: 0 }}
            />
          </label>
        </div>

        {/* Payment Collection Policy */}
        <div className="card" style={{ padding: '18px 20px', display: 'flex', flexDirection: 'column', justifyContent: 'space-between', gap: '12px' }}>
          <div>
            <div style={{ fontSize: '14px', fontWeight: 800, color: '#02200c', display: 'flex', alignItems: 'center', gap: '7px', marginBottom: '6px' }}>
              <ShieldCheck size={16} color="var(--primary)" />
              <span>Payment Collection Policy</span>
            </div>
            <div style={{ fontSize: '12px', color: 'var(--text-muted)', lineHeight: 1.5 }}>
              Decide whether farmers must pay upfront (Wallet / Razorpay) before a booking is dispatched, or can choose Pay After Service. Note: mid-service time extensions are always paid immediately.
            </div>
          </div>
          <div
            style={{
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'space-between',
              padding: '12px',
              borderRadius: '8px',
              backgroundColor: '#f0fdf4',
              border: '1px solid #86efac',
              gap: '10px',
            }}
          >
            <div>
              <div style={{ fontSize: '13px', fontWeight: 700, color: '#166534' }}>
                100% Upfront Admin Escrow Policy
              </div>
              <div style={{ fontSize: '11.5px', color: '#15803d' }}>
                ENFORCED — Farmers pay the full amount before service. Funds stay locked in the Admin Escrow account and auto-refund on cancellation.
              </div>
            </div>
            <span
              style={{
                padding: '4px 10px',
                borderRadius: '999px',
                fontSize: '11px',
                fontWeight: 800,
                backgroundColor: '#dcfce7',
                color: '#166534',
                flexShrink: 0,
              }}
            >
              ACTIVE
            </span>
          </div>
        </div>
      </div>

      {/* 1B. Dynamic Commission & Revenue Split Configuration */}
      {(() => {
        const provComm = Math.min(100, Math.max(0, Number(bookingConfig.providerCommissionPercent ?? 15) || 0));
        const provPayout = Math.max(0, Number((100 - provComm).toFixed(2)));
        const agentComm = Math.min(100, Math.max(0, Number(bookingConfig.agentCommissionPercent ?? 10) || 0));
        const netReferredMargin = Number((provComm - agentComm).toFixed(2));
        const isInvalidSplit = agentComm > provComm;

        return (
          <div className="card" style={{ padding: '18px 20px' }}>
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: '10px', marginBottom: '6px' }}>
              <div style={{ fontSize: '14px', fontWeight: 800, color: '#02200c', display: 'flex', alignItems: 'center', gap: '7px' }}>
                <Sliders size={16} color="var(--primary)" />
                <span>Dynamic Commission & Payout Split (%)</span>
              </div>
              <button
                type="button"
                onClick={handleSaveBookingConfig}
                disabled={savingBookingCfg || isInvalidSplit}
                className="btn btn-primary btn-sm"
                style={{ display: 'flex', alignItems: 'center', gap: '6px' }}
              >
                <Save size={13} />
                <span>{savingBookingCfg ? 'Saving...' : 'Save Commission Rates'}</span>
              </button>
            </div>
            <div style={{ fontSize: '12px', color: 'var(--text-muted)', marginBottom: '14px' }}>
              Dynamically control the platform commission percentage charged on Service Provider bookings and Field Agent referral share across all new orders and service extensions.
            </div>

            <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(260px, 1fr))', gap: '14px', marginBottom: '14px' }}>
              {/* Service Provider Commission (%) */}
              <div style={{ backgroundColor: '#f0fdf4', padding: '14px', borderRadius: '10px', border: '1px solid #bbf7d0' }}>
                <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '6px' }}>
                  <span style={{ fontSize: '12.5px', fontWeight: 800, color: '#14532d' }}>
                    Service Provider Commission (%)
                  </span>
                  <span style={{ fontSize: '11.5px', fontWeight: 700, color: '#15803d', backgroundColor: '#dcfce7', padding: '2px 8px', borderRadius: '999px' }}>
                    Provider Gets {provPayout}%
                  </span>
                </div>
                <div style={{ fontSize: '11.5px', color: '#166534', marginBottom: '10px' }}>
                  Platform commission deducted from booking value before settling provider payout.
                </div>
                <div style={{ display: 'flex', alignItems: 'center', gap: '10px' }}>
                  <input
                    type="range"
                    min="0"
                    max="50"
                    step="0.5"
                    value={Math.min(50, provComm)}
                    onChange={(e) => {
                      const nextProv = Number(e.target.value);
                      setBookingConfig((prev) => ({
                        ...prev,
                        providerCommissionPercent: nextProv,
                        agentCommissionPercent: Math.min(Number(prev.agentCommissionPercent ?? 10), nextProv),
                      }));
                    }}
                    style={{ flex: 1, accentColor: 'var(--primary)' }}
                  />
                  <div style={{ display: 'flex', alignItems: 'center', gap: '4px' }}>
                    <input
                      type="number"
                      min="0"
                      max="100"
                      step="0.5"
                      className="form-control"
                      value={bookingConfig.providerCommissionPercent ?? 15}
                      onChange={(e) =>
                        setBookingConfig({
                          ...bookingConfig,
                          providerCommissionPercent: Math.min(100, Math.max(0, Number(e.target.value) || 0)),
                        })
                      }
                      style={{ width: '78px', height: '34px', fontWeight: 800, fontSize: '13.5px', textAlign: 'right' }}
                    />
                    <span style={{ fontWeight: 800, color: '#14532d' }}>%</span>
                  </div>
                </div>
              </div>

              {/* Field Agent Referral Commission (%) */}
              <div style={{ backgroundColor: '#fffbeb', padding: '14px', borderRadius: '10px', border: '1px solid #fde68a' }}>
                <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '6px' }}>
                  <span style={{ fontSize: '12.5px', fontWeight: 800, color: '#78350f' }}>
                    Field Agent Referral Commission (%)
                  </span>
                  <span style={{ fontSize: '11.5px', fontWeight: 700, color: isInvalidSplit ? '#dc2626' : '#92400e', backgroundColor: '#fef3c7', padding: '2px 8px', borderRadius: '999px' }}>
                    Net Platform: {Math.max(0, netReferredMargin)}%
                  </span>
                </div>
                <div style={{ fontSize: '11.5px', color: '#92400e', marginBottom: '10px' }}>
                  Paid out of platform commission only when the farmer was onboarded by an agent.
                </div>
                <div style={{ display: 'flex', alignItems: 'center', gap: '10px' }}>
                  <input
                    type="range"
                    min="0"
                    max={Math.max(1, provComm)}
                    step="0.5"
                    value={Math.min(provComm, agentComm)}
                    onChange={(e) =>
                      setBookingConfig({
                        ...bookingConfig,
                        agentCommissionPercent: Number(e.target.value),
                      })
                    }
                    style={{ flex: 1, accentColor: '#d97706' }}
                  />
                  <div style={{ display: 'flex', alignItems: 'center', gap: '4px' }}>
                    <input
                      type="number"
                      min="0"
                      max="100"
                      step="0.5"
                      className="form-control"
                      value={bookingConfig.agentCommissionPercent ?? 10}
                      onChange={(e) =>
                        setBookingConfig({
                          ...bookingConfig,
                          agentCommissionPercent: Math.min(100, Math.max(0, Number(e.target.value) || 0)),
                        })
                      }
                      style={{ width: '78px', height: '34px', fontWeight: 800, fontSize: '13.5px', textAlign: 'right' }}
                    />
                    <span style={{ fontWeight: 800, color: '#78350f' }}>%</span>
                  </div>
                </div>
              </div>
            </div>

            {isInvalidSplit && (
              <div style={{ marginBottom: '10px', padding: '8px 12px', borderRadius: '8px', backgroundColor: '#fef2f2', color: '#dc2626', fontSize: '12px', fontWeight: 700 }}>
                Agent commission ({agentComm}%) cannot exceed Service Provider commission ({provComm}%). Lower agent % or raise provider commission %.
              </div>
            )}

            {/* Live Visual Split Bar */}
            <div style={{ backgroundColor: '#f8fafc', padding: '10px 12px', borderRadius: '8px', border: '1px solid var(--border-light)' }}>
              <div style={{ display: 'flex', justifyContent: 'space-between', flexWrap: 'wrap', gap: '8px', fontSize: '11.5px', fontWeight: 700, marginBottom: '6px' }}>
                <span style={{ color: '#059669' }}>● Service Provider Payout: {provPayout}%</span>
                <span style={{ color: '#d97706' }}>● Agent Referral (if referred): {agentComm}%</span>
                <span style={{ color: '#0f172a' }}>
                  ● ProFarmer Net Margin: {Math.max(0, netReferredMargin)}% (referred) / {provComm}% (direct)
                </span>
              </div>
              <div style={{ display: 'flex', height: '10px', borderRadius: '999px', overflow: 'hidden', backgroundColor: '#e2e8f0' }}>
                <div style={{ width: `${provPayout}%`, backgroundColor: '#10b981', transition: 'width 0.2s ease' }} />
                <div style={{ width: `${Math.min(provComm, agentComm)}%`, backgroundColor: '#f59e0b', transition: 'width 0.2s ease' }} />
                <div style={{ width: `${Math.max(0, netReferredMargin)}%`, backgroundColor: '#0f172a', transition: 'width 0.2s ease' }} />
              </div>
            </div>
          </div>
        );
      })()}

      {/* 2. Global Booking Hours, Extension Hours & Default Time Slots */}
      <div className="card" style={{ padding: '18px 20px' }}>
        <div style={{ fontSize: '14px', fontWeight: 800, color: '#02200c', display: 'flex', alignItems: 'center', gap: '7px', marginBottom: '4px' }}>
          <Clock size={16} color="var(--primary)" />
          <span>Booking Hours, Extension Options & Default Slots</span>
        </div>
        <div style={{ fontSize: '12px', color: 'var(--text-muted)', marginBottom: '14px' }}>
          Fallback global presets used whenever a service does not define custom hour packages or custom extension options.
        </div>

        <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(260px, 1fr))', gap: '14px' }}>
          {/* Booking Hours */}
          <div style={{ backgroundColor: '#f8fafc', padding: '12px', borderRadius: '8px', border: '1px solid var(--border-light)' }}>
            <div style={{ fontSize: '12.5px', fontWeight: 700, color: '#02200c', marginBottom: '8px' }}>
              Global Booking Hours
            </div>
            <div style={{ display: 'flex', gap: '6px', flexWrap: 'wrap', marginBottom: '10px' }}>
              {(bookingConfig.bookingHoursOptions || []).map((hr) => (
                <span
                  key={hr}
                  style={{
                    display: 'inline-flex',
                    alignItems: 'center',
                    gap: '4px',
                    backgroundColor: '#e8f5e4',
                    color: '#0e3d16',
                    padding: '4px 10px',
                    borderRadius: '16px',
                    fontSize: '12px',
                    fontWeight: 700,
                  }}
                >
                  {hr} {hr === 1 ? 'Hr' : 'Hrs'}
                  <button
                    type="button"
                    onClick={() => removeNumberOption('bookingHoursOptions', hr)}
                    style={{ border: 'none', background: 'none', cursor: 'pointer', color: '#dc2626', padding: 0, display: 'flex' }}
                  >
                    <X size={12} />
                  </button>
                </span>
              ))}
            </div>
            <div style={{ display: 'flex', gap: '6px' }}>
              <input
                type="number"
                step="0.5"
                min="0.5"
                className="form-control"
                value={newBookingHour}
                onChange={(e) => setNewBookingHour(e.target.value)}
                placeholder="Add hrs (e.g. 2, 10)"
                style={{ height: '32px', fontSize: '12px' }}
              />
              <button
                type="button"
                onClick={() => addNumberOption('bookingHoursOptions', newBookingHour, setNewBookingHour)}
                className="btn btn-secondary btn-sm"
                style={{ height: '32px' }}
              >
                + Add
              </button>
            </div>
          </div>

          {/* Extension Hours */}
          <div style={{ backgroundColor: '#f8fafc', padding: '12px', borderRadius: '8px', border: '1px solid var(--border-light)' }}>
            <div style={{ fontSize: '12.5px', fontWeight: 700, color: '#02200c', marginBottom: '8px' }}>
              Global Service Extension Hours (In-Progress)
            </div>
            <div style={{ display: 'flex', gap: '6px', flexWrap: 'wrap', marginBottom: '10px' }}>
              {(bookingConfig.extensionHoursOptions || []).map((hr) => (
                <span
                  key={hr}
                  style={{
                    display: 'inline-flex',
                    alignItems: 'center',
                    gap: '4px',
                    backgroundColor: '#eff6ff',
                    color: '#1d4ed8',
                    padding: '4px 10px',
                    borderRadius: '16px',
                    fontSize: '12px',
                    fontWeight: 700,
                  }}
                >
                  +{hr} {hr === 1 ? 'Hr' : 'Hrs'}
                  <button
                    type="button"
                    onClick={() => removeNumberOption('extensionHoursOptions', hr)}
                    style={{ border: 'none', background: 'none', cursor: 'pointer', color: '#dc2626', padding: 0, display: 'flex' }}
                  >
                    <X size={12} />
                  </button>
                </span>
              ))}
            </div>
            <div style={{ display: 'flex', gap: '6px' }}>
              <input
                type="number"
                step="0.5"
                min="0.5"
                className="form-control"
                value={newExtHour}
                onChange={(e) => setNewExtHour(e.target.value)}
                placeholder="Add ext hrs (e.g. 0.5, 3)"
                style={{ height: '32px', fontSize: '12px' }}
              />
              <button
                type="button"
                onClick={() => addNumberOption('extensionHoursOptions', newExtHour, setNewExtHour)}
                className="btn btn-secondary btn-sm"
                style={{ height: '32px' }}
              >
                + Add
              </button>
            </div>
          </div>

          {/* Default Time Slots */}
          <div style={{ backgroundColor: '#f8fafc', padding: '12px', borderRadius: '8px', border: '1px solid var(--border-light)' }}>
            <div style={{ fontSize: '12.5px', fontWeight: 700, color: '#02200c', marginBottom: '8px' }}>
              Default Time Slots
            </div>
            <div style={{ display: 'flex', gap: '6px', flexWrap: 'wrap', marginBottom: '10px' }}>
              {(bookingConfig.defaultTimeSlots || []).map((slot) => (
                <span
                  key={slot}
                  style={{
                    display: 'inline-flex',
                    alignItems: 'center',
                    gap: '4px',
                    backgroundColor: '#fef3c7',
                    color: '#92400e',
                    padding: '4px 10px',
                    borderRadius: '16px',
                    fontSize: '11.5px',
                    fontWeight: 700,
                  }}
                >
                  {slot}
                  <button
                    type="button"
                    onClick={() => removeTimeSlot(slot)}
                    style={{ border: 'none', background: 'none', cursor: 'pointer', color: '#dc2626', padding: 0, display: 'flex' }}
                  >
                    <X size={12} />
                  </button>
                </span>
              ))}
            </div>
            <div style={{ display: 'flex', gap: '6px' }}>
              <input
                type="text"
                className="form-control"
                value={newTimeSlot}
                onChange={(e) => setNewTimeSlot(e.target.value)}
                placeholder="e.g. 6:00 PM - 8:00 PM"
                style={{ height: '32px', fontSize: '12px' }}
              />
              <button
                type="button"
                onClick={addTimeSlot}
                className="btn btn-secondary btn-sm"
                style={{ height: '32px' }}
              >
                + Add
              </button>
            </div>
          </div>

          {/* Alternative Service Booking Charge (Machinery Breakdown Dispute) */}
          <div style={{ backgroundColor: '#fffbeb', padding: '12px', borderRadius: '8px', border: '1px solid #fde68a' }}>
            <div style={{ fontSize: '12.5px', fontWeight: 700, color: '#92400e', marginBottom: '4px' }}>
              Alternative Service Booking Charge (₹)
            </div>
            <div style={{ fontSize: '11.5px', color: '#b45309', marginBottom: '8px' }}>
              Charged when a farmer requests a replacement provider after a machinery breakdown. Set to <strong>0</strong> for free replacement dispatch.
            </div>
            <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
              <span style={{ fontWeight: 800, color: '#92400e', fontSize: '14px' }}>₹</span>
              <input
                type="number"
                min="0"
                step="1"
                className="form-control"
                value={bookingConfig.alternativeServiceCharge ?? 0}
                onChange={(e) =>
                  setBookingConfig({
                    ...bookingConfig,
                    alternativeServiceCharge: Math.max(0, Number(e.target.value) || 0),
                  })
                }
                style={{ height: '34px', fontSize: '13px', maxWidth: '140px', fontWeight: 700 }}
              />
              <button
                type="button"
                onClick={() => setBookingConfig({ ...bookingConfig, alternativeServiceCharge: 0 })}
                className="btn btn-secondary btn-sm"
                style={{ height: '34px' }}
              >
                Reset ₹0
              </button>
            </div>
          </div>
        </div>
      </div>

      {/* 3. Razorpay Gateway Settings */}
      <div className="card" style={{ padding: '18px 20px' }}>
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: '10px', marginBottom: '12px' }}>
          <div>
            <div style={{ fontSize: '14px', fontWeight: 800, color: '#02200c', display: 'flex', alignItems: 'center', gap: '7px' }}>
              <CreditCard size={16} color="var(--primary)" />
              <span>Razorpay Payment Gateway Settings</span>
            </div>
            <div style={{ fontSize: '12px', color: 'var(--text-muted)' }}>
              {rzpUpdatedAt ? `Last updated: ${rzpUpdatedAt}` : 'Configure live or test Razorpay API credentials.'}
            </div>
          </div>
          {loadingRzp && <span style={{ fontSize: '12px', color: 'var(--text-muted)' }}>Loading...</span>}
        </div>

        {rzpMsg && (
          <div
            style={{
              padding: '8px 12px',
              borderRadius: '6px',
              marginBottom: '12px',
              fontSize: '12px',
              fontWeight: 700,
              backgroundColor: rzpMsg.type === 'success' ? '#dcfce7' : '#fee2e2',
              color: rzpMsg.type === 'success' ? '#166534' : '#991b1b',
            }}
          >
            {rzpMsg.text}
          </div>
        )}

        <form onSubmit={handleSaveRazorpay} style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(220px, 1fr))', gap: '12px', alignItems: 'end' }}>
          <div>
            <label style={{ display: 'block', fontSize: '12px', fontWeight: 700, marginBottom: '4px' }}>Razorpay Key ID</label>
            <input
              type="text"
              className="form-control"
              value={keyId}
              onChange={(e) => setKeyId(e.target.value)}
              placeholder="rzp_test_..."
            />
          </div>
          <div>
            <label style={{ display: 'block', fontSize: '12px', fontWeight: 700, marginBottom: '4px' }}>Razorpay Key Secret</label>
            <input
              type="password"
              className="form-control"
              value={keySecret}
              onChange={(e) => setKeySecret(e.target.value)}
              placeholder="Enter secret to update"
            />
          </div>
          <div>
            <label style={{ display: 'block', fontSize: '12px', fontWeight: 700, marginBottom: '4px' }}>Webhook Secret</label>
            <input
              type="text"
              className="form-control"
              value={webhookSecret}
              onChange={(e) => setWebhookSecret(e.target.value)}
              placeholder="profarmer_razorpay_webhook_secret_2026"
            />
          </div>
          <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: '10px' }}>
            <label style={{ display: 'flex', alignItems: 'center', gap: '6px', cursor: 'pointer', fontSize: '12.5px', fontWeight: 700 }}>
              <input
                type="checkbox"
                checked={isLiveMode}
                onChange={(e) => setIsLiveMode(e.target.checked)}
                style={{ accentColor: 'var(--primary)', width: '16px', height: '16px' }}
              />
              <span>Live Mode</span>
            </label>
            <button type="submit" disabled={savingRzp} className="btn btn-primary btn-sm" style={{ height: '36px', padding: '0 14px', fontWeight: 700 }}>
              {savingRzp ? 'Saving...' : 'Save Keys'}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
};
