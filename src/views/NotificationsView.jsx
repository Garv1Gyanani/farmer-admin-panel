import React, { useState, useEffect, useMemo } from 'react';
import {
  Bell,
  Send,
  Users,
  Tractor,
  Briefcase,
  Globe,
  User,
  CheckCircle2,
  AlertCircle,
  Clock,
  Smartphone,
  Search,
  Radio,
  MapPin,
  Layers,
  X,
  CloudSun,
} from 'lucide-react';
import { apiFetch } from '../api';
import { GooglePlacesAutocomplete } from '../components/GooglePlacesAutocomplete';

const PRESET_DISTRICTS = [
  'Jaipur',
  'Ludhiana',
  'Patiala',
  'Bathinda',
  'Amritsar',
  'Ambala',
  'Jodhpur',
  'Alwar',
  'Sikar',
  'Bikaner',
  'Ajmer',
];

export const NotificationsView = ({
  farmers = [],
  agents = [],
  providers = [],
  categories = [],
}) => {
  const [targetType, setTargetType] = useState('segment'); // 'segment', 'role', 'individual', 'all'
  const [targetRole, setTargetRole] = useState('farmer'); // for 'role' & 'individual'
  const [segmentRoles, setSegmentRoles] = useState(['farmer', 'provider', 'agent']);
  const [selectedDistrict, setSelectedDistrict] = useState('all');
  const [selectedVillage, setSelectedVillage] = useState('all');
  const [placeQuery, setPlaceQuery] = useState('');
  const [geoPin, setGeoPin] = useState(null); // { address, lat, lng }
  const [isGeocoding, setIsGeocoding] = useState(false);
  const [radiusKm, setRadiusKm] = useState(25);
  const [selectedSector, setSelectedSector] = useState('all');
  const [farmerSectorMode, setFarmerSectorMode] = useState('all_in_location');
  const [notificationType, setNotificationType] = useState('system_alert');

  const [selectedUserId, setSelectedUserId] = useState('');
  const [title, setTitle] = useState('');
  const [body, setBody] = useState('');
  const [userSearch, setUserSearch] = useState('');
  const [availableUsers, setAvailableUsers] = useState([]);
  const [isLoadingUsers, setIsLoadingUsers] = useState(false);
  const [isSending, setIsSending] = useState(false);
  const [resultMessage, setResultMessage] = useState(null);
  const [history, setHistory] = useState([]);
  const [isLoadingHistory, setIsLoadingHistory] = useState(true);

  const [previewStats, setPreviewStats] = useState(null);
  const [isPreviewLoading, setIsPreviewLoading] = useState(false);

  // Dynamically derive unique Districts from registered farmers & agent clusters + presets
  const districtOptions = useMemo(() => {
    const set = new Set(PRESET_DISTRICTS);
    farmers.forEach((f) => {
      if (f.district && f.district.trim()) set.add(f.district.trim());
    });
    agents.forEach((a) => {
      (a.coverageClusters || []).forEach((c) => {
        if (c.district && c.district.trim()) set.add(c.district.trim());
      });
    });
    return Array.from(set).sort();
  }, [farmers, agents]);

  // Dynamically derive Villages filtered by chosen District
  const villageOptions = useMemo(() => {
    const set = new Set();
    const distLower = selectedDistrict !== 'all' ? selectedDistrict.toLowerCase() : '';
    farmers.forEach((f) => {
      const fDist = (f.district || '').trim().toLowerCase();
      if (!distLower || fDist === distLower) {
        if (f.village && f.village.trim()) set.add(f.village.trim());
      }
    });
    agents.forEach((a) => {
      (a.coverageClusters || []).forEach((c) => {
        const cDist = (c.district || '').trim().toLowerCase();
        if (!distLower || cDist === distLower) {
          if (c.villageName && c.villageName.trim()) set.add(c.villageName.trim());
        }
      });
    });
    return Array.from(set).sort();
  }, [farmers, agents, selectedDistrict]);

  // Dynamically derive Sectors from Service Categories & Provider Categories
  const sectorOptions = useMemo(() => {
    const map = new Map();
    categories.forEach((c) => {
      if (c._id && c.name) {
        map.set(c.name.toLowerCase(), { value: String(c._id), label: c.name });
      }
    });
    providers.forEach((p) => {
      const cat = (p.primaryCategory || '').trim();
      if (cat && !map.has(cat.toLowerCase())) {
        map.set(cat.toLowerCase(), { value: cat, label: cat });
      }
      (p.serviceCategories || []).forEach((sc) => {
        const clean = (sc || '').trim();
        if (clean && !map.has(clean.toLowerCase())) {
          map.set(clean.toLowerCase(), { value: clean, label: clean });
        }
      });
    });
    return Array.from(map.values()).sort((a, b) => a.label.localeCompare(b.label));
  }, [categories, providers]);

  const toggleSegmentRole = (roleKey) => {
    setSegmentRoles((prev) => {
      if (prev.includes(roleKey)) {
        return prev.length > 1 ? prev.filter((r) => r !== roleKey) : prev;
      }
      return [...prev, roleKey];
    });
  };

  // Fetch users for individual targeting
  useEffect(() => {
    if (targetType === 'individual') {
      fetchUsers();
    }
  }, [targetType, targetRole]);

  // Fetch dispatch history
  useEffect(() => {
    fetchHistory();
  }, []);

  // Live Audience Reach Preview for Location & Sector mode
  useEffect(() => {
    if (targetType !== 'segment') return;
    let cancelled = false;
    const timer = setTimeout(async () => {
      setIsPreviewLoading(true);
      try {
        const res = await apiFetch('/api/admin/notifications/preview', {
          method: 'POST',
          body: JSON.stringify({
            roles: segmentRoles,
            district: selectedDistrict,
            village: selectedVillage,
            locationAddress: geoPin?.address || '',
            lat: geoPin?.lat ?? null,
            lng: geoPin?.lng ?? null,
            radiusKm,
            sector: selectedSector,
            farmerSectorMode,
          }),
        });
        if (!cancelled && res?.success) {
          setPreviewStats(res);
        }
      } catch (err) {
        console.warn('Audience preview unavailable:', err.message);
      } finally {
        if (!cancelled) setIsPreviewLoading(false);
      }
    }, 220);

    return () => {
      cancelled = true;
      clearTimeout(timer);
    };
  }, [
    targetType,
    segmentRoles,
    selectedDistrict,
    selectedVillage,
    geoPin,
    radiusKm,
    selectedSector,
    farmerSectorMode,
  ]);

  const handleSelectMapPlace = async (placeItem) => {
    const addressText = placeItem?.description || placeItem?.mainText || placeQuery.trim();
    if (!addressText) return;
    setPlaceQuery(placeItem?.mainText || addressText);
    setIsGeocoding(true);
    try {
      const res = await apiFetch(`/api/maps/geocode?address=${encodeURIComponent(addressText)}`);
      if (res?.success && res?.location) {
        setGeoPin({
          address: res.formattedAddress || addressText,
          lat: res.location.lat,
          lng: res.location.lng,
        });
      } else {
        setGeoPin({ address: addressText, lat: null, lng: null });
      }
    } catch (err) {
      setGeoPin({ address: addressText, lat: null, lng: null });
    } finally {
      setIsGeocoding(false);
    }
  };

  const fetchUsers = async () => {
    setIsLoadingUsers(true);
    try {
      let endpoint = '/api/admin/farmers';
      if (targetRole === 'provider') endpoint = '/api/admin/providers';
      if (targetRole === 'agent') endpoint = '/api/admin/agents';

      const data = await apiFetch(endpoint);
      if (data.success) {
        if (targetRole === 'farmer') setAvailableUsers(data.farmers || []);
        if (targetRole === 'provider') setAvailableUsers(data.providers || []);
        if (targetRole === 'agent') setAvailableUsers(data.agents || []);
      }
    } catch (err) {
      console.error('Error fetching users:', err);
    } finally {
      setIsLoadingUsers(false);
    }
  };

  const fetchHistory = async () => {
    try {
      setIsLoadingHistory(true);
      const data = await apiFetch('/api/admin/notifications/history');
      if (data.success) {
        setHistory(data.notifications || []);
      }
    } catch (err) {
      console.error('Error fetching notification history:', err);
    } finally {
      setIsLoadingHistory(false);
    }
  };

  const handleSend = async (e) => {
    e.preventDefault();
    if (!title.trim() || !body.trim()) {
      alert('Please fill in notification title and message.');
      return;
    }

    if (targetType === 'individual' && !selectedUserId) {
      alert('Please select an individual recipient.');
      return;
    }

    setIsSending(true);
    setResultMessage(null);

    try {
      const chosenSectorObj = sectorOptions.find((s) => s.value === selectedSector);
      const payload =
        targetType === 'segment'
          ? {
              targetType: 'segment',
              roles: segmentRoles,
              district: selectedDistrict,
              village: selectedVillage,
              locationAddress: geoPin?.address || '',
              lat: geoPin?.lat ?? null,
              lng: geoPin?.lng ?? null,
              radiusKm,
              sector: selectedSector,
              sectorLabel: chosenSectorObj?.label || selectedSector,
              farmerSectorMode,
              notificationType,
              title: title.trim(),
              body: body.trim(),
            }
          : {
              targetType,
              targetRole: targetType === 'role' ? targetRole : undefined,
              userId: targetType === 'individual' ? selectedUserId : undefined,
              notificationType,
              title: title.trim(),
              body: body.trim(),
            };

      const res = await apiFetch('/api/admin/notifications/send', {
        method: 'POST',
        body: JSON.stringify(payload),
      });

      if (res.success) {
        setResultMessage({
          type: 'success',
          text: `${res.message} (${res.stats?.recipientsCount || 0} in-app • ${res.stats?.devicesPushed || 0} FCM devices)`,
        });
        setTitle('');
        setBody('');
        fetchHistory();
      }
    } catch (err) {
      setResultMessage({
        type: 'error',
        text: err.message || 'Failed to dispatch push notification.',
      });
    } finally {
      setIsSending(false);
    }
  };

  const filteredUsers = availableUsers.filter((u) => {
    const q = userSearch.toLowerCase();
    const name = (u.name || u.userName || '').toLowerCase();
    const phone = (u.phone || '').toLowerCase();
    return name.includes(q) || phone.includes(q);
  });

  const activeSectorLabel =
    selectedSector !== 'all'
      ? sectorOptions.find((s) => s.value === selectedSector)?.label || selectedSector
      : null;

  return (
    <div>
      {resultMessage && (
        <div
          style={{
            marginBottom: '20px',
            padding: '14px 18px',
            borderRadius: 'var(--radius-md)',
            backgroundColor: resultMessage.type === 'success' ? 'var(--success-bg)' : 'var(--error-bg)',
            color: resultMessage.type === 'success' ? '#065f46' : '#991b1b',
            border: `1px solid ${resultMessage.type === 'success' ? 'var(--success)' : 'var(--error)'}`,
            display: 'flex',
            alignItems: 'center',
            gap: '12px',
            fontSize: '14px',
            fontWeight: 600,
          }}
        >
          {resultMessage.type === 'success' ? <CheckCircle2 size={18} /> : <AlertCircle size={18} />}
          <span>{resultMessage.text}</span>
        </div>
      )}

      <div style={{ display: 'grid', gridTemplateColumns: '1.45fr 1fr', gap: '24px', alignItems: 'start' }}>
        {/* Left Card: Compose & Target */}
        <div className="card" style={{ marginBottom: 0 }}>
          <div className="card-header">
            <div className="card-title">
              <Send size={18} color="var(--primary)" />
              <span>Compose Targeted Push Broadcast</span>
            </div>
            <span
              style={{
                fontSize: '12px',
                fontWeight: 600,
                color: 'var(--primary)',
                backgroundColor: 'var(--primary-fixed)',
                padding: '4px 10px',
                borderRadius: 'var(--radius-full)',
                display: 'inline-flex',
                alignItems: 'center',
                gap: '5px',
              }}
            >
              <Radio size={12} /> Live Socket + FCM
            </span>
          </div>

          <form onSubmit={handleSend}>
            {/* Target Audience Mode Tabs */}
            <div className="form-group">
              <label className="form-label">Targeting Mode</label>
              <div className="tabs-container" style={{ width: '100%', marginBottom: 0, flexWrap: 'wrap' }}>
                <button
                  type="button"
                  className={`tab-btn ${targetType === 'segment' ? 'active' : ''}`}
                  onClick={() => setTargetType('segment')}
                  style={{ flex: 1, display: 'flex', alignItems: 'center', justifyContent: 'center', gap: '6px' }}
                >
                  <MapPin size={15} />
                  <span>Location & Sector</span>
                </button>
                <button
                  type="button"
                  className={`tab-btn ${targetType === 'role' ? 'active' : ''}`}
                  onClick={() => setTargetType('role')}
                  style={{ flex: 1, display: 'flex', alignItems: 'center', justifyContent: 'center', gap: '6px' }}
                >
                  <Users size={15} />
                  <span>By Role</span>
                </button>
                <button
                  type="button"
                  className={`tab-btn ${targetType === 'individual' ? 'active' : ''}`}
                  onClick={() => setTargetType('individual')}
                  style={{ flex: 1, display: 'flex', alignItems: 'center', justifyContent: 'center', gap: '6px' }}
                >
                  <User size={15} />
                  <span>Individual</span>
                </button>
                <button
                  type="button"
                  className={`tab-btn ${targetType === 'all' ? 'active' : ''}`}
                  onClick={() => setTargetType('all')}
                  style={{ flex: 1, display: 'flex', alignItems: 'center', justifyContent: 'center', gap: '6px' }}
                >
                  <Globe size={15} />
                  <span>All Users</span>
                </button>
              </div>
            </div>

            {/* ==================== LOCATION & SECTOR SEGMENT TARGETING ==================== */}
            {targetType === 'segment' && (
              <div
                style={{
                  backgroundColor: '#f8fafc',
                  border: '1px solid var(--border-light)',
                  borderRadius: '12px',
                  padding: '14px',
                  marginBottom: '16px',
                  display: 'flex',
                  flexDirection: 'column',
                  gap: '14px',
                }}
              >
                {/* 1. Roles Multi-Select */}
                <div>
                  <label className="form-label" style={{ marginBottom: '6px' }}>
                    Include User Roles
                  </label>
                  <div style={{ display: 'grid', gridTemplateColumns: 'repeat(3, 1fr)', gap: '8px' }}>
                    {[
                      { key: 'farmer', label: 'Farmers', icon: Users },
                      { key: 'provider', label: 'Providers', icon: Tractor },
                      { key: 'agent', label: 'Field Agents', icon: Briefcase },
                    ].map((r) => {
                      const Icon = r.icon;
                      const active = segmentRoles.includes(r.key);
                      return (
                        <button
                          key={r.key}
                          type="button"
                          onClick={() => toggleSegmentRole(r.key)}
                          className={`btn ${active ? 'btn-primary' : 'btn-secondary'} btn-sm`}
                          style={{ justifyContent: 'center', padding: '8px 10px' }}
                        >
                          <Icon size={14} />
                          <span>{r.label}</span>
                        </button>
                      );
                    })}
                  </div>
                </div>

                {/* 2. Administrative Location (District & Village) */}
                <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '10px' }}>
                  <div>
                    <label className="form-label" style={{ fontSize: '12px', marginBottom: '5px', display: 'flex', alignItems: 'center', gap: '5px' }}>
                      <MapPin size={13} color="var(--primary)" /> District / Region
                    </label>
                    <select
                      className="form-control"
                      value={selectedDistrict}
                      onChange={(e) => {
                        setSelectedDistrict(e.target.value);
                        setSelectedVillage('all');
                      }}
                    >
                      <option value="all">All Districts</option>
                      {districtOptions.map((d) => (
                        <option key={d} value={d}>
                          {d}
                        </option>
                      ))}
                    </select>
                  </div>

                  <div>
                    <label className="form-label" style={{ fontSize: '12px', marginBottom: '5px' }}>
                      Village / Tehsil Cluster
                    </label>
                    <select
                      className="form-control"
                      value={selectedVillage}
                      onChange={(e) => setSelectedVillage(e.target.value)}
                    >
                      <option value="all">
                        {selectedDistrict === 'all' ? 'All Villages' : `All Villages in ${selectedDistrict}`}
                      </option>
                      {villageOptions.map((v) => (
                        <option key={v} value={v}>
                          {v}
                        </option>
                      ))}
                    </select>
                  </div>
                </div>

                {/* 3. Map Pin + Geo-Fence Radius (Optional Precision Targeting) */}
                <div>
                  <label className="form-label" style={{ fontSize: '12px', marginBottom: '5px' }}>
                    Geo-Fence Map Location & Radius (Optional)
                  </label>
                  <GooglePlacesAutocomplete
                    value={placeQuery}
                    onChange={(val) => setPlaceQuery(val)}
                    onSelect={handleSelectMapPlace}
                    placeholder="Search town, mandi, or village pin on Google Maps..."
                  />

                  {isGeocoding && (
                    <div style={{ fontSize: '11.5px', color: 'var(--text-muted)', marginTop: '5px' }}>
                      Resolving map coordinates...
                    </div>
                  )}

                  {geoPin && (
                    <div
                      style={{
                        marginTop: '8px',
                        padding: '10px 12px',
                        borderRadius: '8px',
                        backgroundColor: '#f0fdf4',
                        border: '1px solid #86efac',
                      }}
                    >
                      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: '8px', marginBottom: '8px' }}>
                        <div style={{ fontSize: '12px', color: '#14532d', fontWeight: 700 }}>
                          📍 {geoPin.address}
                          {geoPin.lat != null && (
                            <span style={{ fontWeight: 500, color: '#15803d', marginLeft: '6px', fontFamily: 'var(--font-mono)', fontSize: '11px' }}>
                              ({Number(geoPin.lat).toFixed(3)}, {Number(geoPin.lng).toFixed(3)})
                            </span>
                          )}
                        </div>
                        <button
                          type="button"
                          onClick={() => {
                            setGeoPin(null);
                            setPlaceQuery('');
                          }}
                          style={{ border: 'none', background: 'none', cursor: 'pointer', color: '#dc2626', display: 'flex' }}
                          title="Clear map geo-fence"
                        >
                          <X size={15} />
                        </button>
                      </div>

                      <div style={{ display: 'flex', alignItems: 'center', gap: '10px' }}>
                        <span style={{ fontSize: '11.5px', fontWeight: 700, color: '#166534', whiteSpace: 'nowrap' }}>
                          Radius: {radiusKm} km
                        </span>
                        <input
                          type="range"
                          min="5"
                          max="100"
                          step="5"
                          value={radiusKm}
                          onChange={(e) => setRadiusKm(Number(e.target.value))}
                          style={{ flex: 1, accentColor: '#16a34a' }}
                        />
                      </div>
                    </div>
                  )}
                </div>

                {/* 4. Agricultural / Machinery Sector Filter */}
                <div>
                  <label className="form-label" style={{ fontSize: '12px', marginBottom: '5px', display: 'flex', alignItems: 'center', gap: '5px' }}>
                    <Layers size={13} color="var(--primary)" /> Agricultural / Machinery Sector
                  </label>
                  <select
                    className="form-control"
                    value={selectedSector}
                    onChange={(e) => setSelectedSector(e.target.value)}
                  >
                    <option value="all">All Sectors & Machinery Categories</option>
                    {sectorOptions.map((sec) => (
                      <option key={sec.value} value={sec.value}>
                        {sec.label}
                      </option>
                    ))}
                  </select>

                  {selectedSector !== 'all' && segmentRoles.includes('farmer') && (
                    <div style={{ display: 'flex', gap: '12px', flexWrap: 'wrap', marginTop: '8px', fontSize: '12px' }}>
                      <label style={{ display: 'flex', alignItems: 'center', gap: '6px', cursor: 'pointer' }}>
                        <input
                          type="radio"
                          name="farmerSectorMode"
                          checked={farmerSectorMode === 'all_in_location'}
                          onChange={() => setFarmerSectorMode('all_in_location')}
                        />
                        <span>All farmers in target location (promote sector)</span>
                      </label>
                      <label style={{ display: 'flex', alignItems: 'center', gap: '6px', cursor: 'pointer' }}>
                        <input
                          type="radio"
                          name="farmerSectorMode"
                          checked={farmerSectorMode === 'engaged'}
                          onChange={() => setFarmerSectorMode('engaged')}
                        />
                        <span>Only farmers active in this sector</span>
                      </label>
                    </div>
                  )}
                </div>

                {/* Live Matched Audience Reach Counter */}
                <div
                  style={{
                    padding: '10px 12px',
                    borderRadius: '8px',
                    backgroundColor:
                      previewStats && previewStats.total === 0 ? '#fef2f2' : '#ecfdf5',
                    border: `1px solid ${
                      previewStats && previewStats.total === 0 ? '#fecaca' : '#a7f3d0'
                    }`,
                    display: 'flex',
                    justifyContent: 'space-between',
                    alignItems: 'center',
                    flexWrap: 'wrap',
                    gap: '8px',
                    fontSize: '12.5px',
                  }}
                >
                  <span style={{ fontWeight: 700, color: previewStats?.total === 0 ? '#991b1b' : '#065f46' }}>
                    {isPreviewLoading
                      ? 'Calculating matching audience...'
                      : previewStats
                      ? `Matched Audience: ${previewStats.total} Recipients`
                      : 'Select location & sector filters above'}
                  </span>
                  {previewStats && !isPreviewLoading && (
                    <span style={{ fontSize: '11.5px', color: previewStats.total === 0 ? '#b91c1c' : '#047857', fontWeight: 600 }}>
                      {previewStats.breakdown?.farmers || 0} Farmers •{' '}
                      {previewStats.breakdown?.providers || 0} Providers •{' '}
                      {previewStats.breakdown?.agents || 0} Agents
                    </span>
                  )}
                </div>
              </div>
            )}

            {/* Target Role Filters (for 'role' & 'individual' modes) */}
            {(targetType === 'role' || targetType === 'individual') && (
              <div className="form-group">
                <label className="form-label">
                  {targetType === 'individual' ? 'Filter by User Role' : 'Select Target Role Group'}
                </label>
                <div style={{ display: 'grid', gridTemplateColumns: 'repeat(3, 1fr)', gap: '10px' }}>
                  <button
                    type="button"
                    onClick={() => {
                      setTargetRole('farmer');
                      setSelectedUserId('');
                    }}
                    className={`btn ${targetRole === 'farmer' ? 'btn-primary' : 'btn-secondary'}`}
                    style={{ justifyContent: 'center', padding: '10px 14px', fontSize: '13px' }}
                  >
                    <Users size={15} />
                    <span>Farmers</span>
                  </button>

                  <button
                    type="button"
                    onClick={() => {
                      setTargetRole('provider');
                      setSelectedUserId('');
                    }}
                    className={`btn ${targetRole === 'provider' ? 'btn-primary' : 'btn-secondary'}`}
                    style={{ justifyContent: 'center', padding: '10px 14px', fontSize: '13px' }}
                  >
                    <Tractor size={15} />
                    <span>Providers</span>
                  </button>

                  <button
                    type="button"
                    onClick={() => {
                      setTargetRole('agent');
                      setSelectedUserId('');
                    }}
                    className={`btn ${targetRole === 'agent' ? 'btn-primary' : 'btn-secondary'}`}
                    style={{ justifyContent: 'center', padding: '10px 14px', fontSize: '13px' }}
                  >
                    <Briefcase size={15} />
                    <span>Agents</span>
                  </button>
                </div>
              </div>
            )}

            {/* Individual Dropdown Picker */}
            {targetType === 'individual' && (
              <div className="form-group">
                <label className="form-label">Select Specific {targetRole.toUpperCase()}</label>
                <div style={{ position: 'relative', marginBottom: '8px' }}>
                  <Search size={16} style={{ position: 'absolute', left: '12px', top: '12px', color: 'var(--text-muted)' }} />
                  <input
                    type="text"
                    className="form-control"
                    placeholder="Search by name or phone..."
                    value={userSearch}
                    onChange={(e) => setUserSearch(e.target.value)}
                    style={{ paddingLeft: '36px' }}
                  />
                </div>
                <select
                  className="form-control"
                  value={selectedUserId}
                  onChange={(e) => setSelectedUserId(e.target.value)}
                  disabled={isLoadingUsers}
                >
                  <option value="">
                    {isLoadingUsers ? 'Loading directory...' : `-- Select ${targetRole} recipient (${filteredUsers.length} available) --`}
                  </option>
                  {filteredUsers.map((u) => {
                    const id = u.userId?._id || u.userId || u._id;
                    const name = u.name || u.userName || 'Unnamed';
                    const phone = u.phone || u.userPhone || '';
                    return (
                      <option key={id} value={id}>
                        {name} • {phone}
                      </option>
                    );
                  })}
                </select>
              </div>
            )}

            {/* Notification Category Type */}
            <div className="form-group">
              <label className="form-label">Alert Category</label>
              <div style={{ display: 'grid', gridTemplateColumns: 'repeat(3, 1fr)', gap: '8px' }}>
                {[
                  { key: 'system_alert', label: 'General / Subsidy', icon: Bell },
                  { key: 'weather_alert', label: 'Weather Advisory', icon: CloudSun },
                  { key: 'dispatch_alert', label: 'Machinery / Demand', icon: Tractor },
                ].map((cat) => {
                  const Icon = cat.icon;
                  return (
                    <button
                      key={cat.key}
                      type="button"
                      onClick={() => setNotificationType(cat.key)}
                      className={`btn ${notificationType === cat.key ? 'btn-primary' : 'btn-secondary'} btn-sm`}
                      style={{ justifyContent: 'center', padding: '8px 10px' }}
                    >
                      <Icon size={14} />
                      <span>{cat.label}</span>
                    </button>
                  );
                })}
              </div>
            </div>

            {/* Title Input */}
            <div className="form-group">
              <label className="form-label">Notification Title</label>
              <input
                type="text"
                className="form-control"
                placeholder="e.g. 🚜 Combine Harvester Fleet Available in Amber Tehsil"
                value={title}
                onChange={(e) => setTitle(e.target.value)}
              />
            </div>

            {/* Message Body */}
            <div className="form-group">
              <label className="form-label">Notification Message</label>
              <textarea
                className="form-control"
                rows={4}
                placeholder="Enter location or sector-specific notice for targeted users..."
                value={body}
                onChange={(e) => setBody(e.target.value)}
                style={{ resize: 'vertical' }}
              />
            </div>

            <button
              type="submit"
              disabled={isSending || (targetType === 'segment' && previewStats?.total === 0)}
              className="btn btn-primary"
              style={{
                width: '100%',
                padding: '12px 20px',
                justifyContent: 'center',
                fontSize: '14px',
                fontWeight: 700,
                borderRadius: 'var(--radius-md)',
              }}
            >
              <Send size={16} />
              <span>
                {isSending
                  ? 'Sending Push Notification...'
                  : targetType === 'segment' && previewStats
                  ? `Dispatch to ${previewStats.total} Matched Recipients`
                  : 'Dispatch Notification Now'}
              </span>
            </button>
          </form>
        </div>

        {/* Right Column: Live Device Preview & Broadcast History */}
        <div style={{ display: 'flex', flexDirection: 'column', gap: '24px' }}>
          <div className="card" style={{ marginBottom: 0 }}>
            <div className="card-header">
              <div className="card-title">
                <Smartphone size={18} color="var(--primary)" />
                <span>Device Banner Preview</span>
              </div>
              <span style={{ fontSize: '12px', color: 'var(--text-muted)' }}>Android / iOS</span>
            </div>

            <div
              style={{
                backgroundColor: 'var(--surface-container)',
                border: '1px solid var(--border-light)',
                borderRadius: 'var(--radius-lg)',
                padding: '16px',
                boxShadow: 'var(--shadow-sm)',
              }}
            >
              <div style={{ display: 'flex', alignItems: 'center', gap: '10px', marginBottom: '8px' }}>
                <div
                  style={{
                    width: '26px',
                    height: '26px',
                    borderRadius: 'var(--radius-sm)',
                    backgroundColor: 'var(--primary)',
                    display: 'flex',
                    alignItems: 'center',
                    justifyContent: 'center',
                    color: '#ffffff',
                  }}
                >
                  <Bell size={14} />
                </div>
                <div style={{ flex: 1 }}>
                  <div style={{ fontSize: '13px', fontWeight: 700, color: 'var(--text-primary)' }}>
                    ProFarmer Network
                  </div>
                  <div style={{ fontSize: '11px', color: 'var(--text-muted)' }}>
                    {targetType === 'segment' &&
                    (selectedDistrict !== 'all' || selectedVillage !== 'all' || geoPin || activeSectorLabel)
                      ? [
                          selectedVillage !== 'all' ? selectedVillage : null,
                          selectedDistrict !== 'all' ? selectedDistrict : null,
                          geoPin ? `${radiusKm}km radius` : null,
                          activeSectorLabel,
                        ]
                          .filter(Boolean)
                          .join(' • ')
                      : 'via ProFarmer Mobile App'}
                  </div>
                </div>
                <span style={{ fontSize: '11px', color: 'var(--text-muted)' }}>Just now</span>
              </div>

              <div style={{ paddingLeft: '36px' }}>
                <div style={{ fontSize: '14px', fontWeight: 700, color: 'var(--text-primary)', marginBottom: '4px' }}>
                  {title || 'Location & Sector Dispatch Notice'}
                </div>
                <div style={{ fontSize: '13px', color: 'var(--text-secondary)', lineHeight: '1.45' }}>
                  {body ||
                    'Targeted location and sector alerts appear instantly on matching farmers, providers, and field agents mobile screens.'}
                </div>
              </div>
            </div>
          </div>

          {/* Dispatch History */}
          <div className="card" style={{ marginBottom: 0, flex: 1 }}>
            <div className="card-header">
              <div className="card-title">
                <Clock size={18} color="var(--primary)" />
                <span>Recent System Broadcasts</span>
              </div>
              <span className="pill-count" style={{ marginLeft: 0 }}>
                {history.length}
              </span>
            </div>

            {isLoadingHistory ? (
              <div style={{ padding: '20px', textAlign: 'center', color: 'var(--text-muted)', fontSize: '13px' }}>
                Loading dispatch history...
              </div>
            ) : history.length === 0 ? (
              <div style={{ padding: '20px', textAlign: 'center', color: 'var(--text-muted)', fontSize: '13px' }}>
                No notifications dispatched yet.
              </div>
            ) : (
              <div style={{ maxHeight: '420px', overflowY: 'auto', display: 'flex', flexDirection: 'column', gap: '12px' }}>
                {history.slice(0, 20).map((n) => {
                  const seg = n.data?.segment;
                  return (
                    <div
                      key={n._id}
                      style={{
                        padding: '12px 14px',
                        backgroundColor: 'var(--surface)',
                        border: '1px solid var(--border-light)',
                        borderRadius: 'var(--radius-md)',
                      }}
                    >
                      <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: '8px', marginBottom: '6px' }}>
                        <span style={{ fontSize: '13px', fontWeight: 700, color: 'var(--text-primary)' }}>
                          {n.title}
                        </span>
                        <span
                          style={{
                            fontSize: '11px',
                            fontWeight: 600,
                            padding: '2px 8px',
                            borderRadius: 'var(--radius-full)',
                            backgroundColor: 'var(--primary-fixed)',
                            color: 'var(--primary)',
                            textTransform: 'capitalize',
                            whiteSpace: 'nowrap',
                          }}
                        >
                          {n.data?.recipientsCount > 1
                            ? `${n.data.recipientsCount} Users`
                            : n.recipientRole || 'All'}
                        </span>
                      </div>

                      {seg && (
                        <div style={{ display: 'flex', flexWrap: 'wrap', gap: '6px', marginBottom: '6px' }}>
                          {(seg.village || seg.district || seg.locationAddress) && (
                            <span
                              style={{
                                fontSize: '10.5px',
                                fontWeight: 700,
                                padding: '2px 7px',
                                borderRadius: '6px',
                                backgroundColor: '#ecfdf5',
                                color: '#047857',
                              }}
                            >
                              📍{' '}
                              {[
                                seg.village,
                                seg.district,
                                seg.locationAddress
                                  ? `${seg.locationAddress}${seg.radiusKm ? ` (${seg.radiusKm}km)` : ''}`
                                  : null,
                              ]
                                .filter(Boolean)
                                .join(', ')}
                            </span>
                          )}
                          {seg.sector && (
                            <span
                              style={{
                                fontSize: '10.5px',
                                fontWeight: 700,
                                padding: '2px 7px',
                                borderRadius: '6px',
                                backgroundColor: '#fffbeb',
                                color: '#b45309',
                              }}
                            >
                              🌾 {seg.sector}
                            </span>
                          )}
                        </div>
                      )}

                      <div style={{ fontSize: '12.5px', color: 'var(--text-secondary)', lineHeight: '1.4' }}>
                        {n.body}
                      </div>
                      <div style={{ fontSize: '11px', color: 'var(--text-muted)', marginTop: '6px' }}>
                        {new Date(n.createdAt).toLocaleDateString()} at{' '}
                        {new Date(n.createdAt).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}
                      </div>
                    </div>
                  );
                })}
              </div>
            )}
          </div>
        </div>
      </div>
    </div>
  );
};
