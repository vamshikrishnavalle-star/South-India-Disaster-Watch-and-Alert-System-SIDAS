// client/src/components/SettingsView.jsx
import React, { useState, useEffect } from 'react';
import { Settings, Bell, Volume2, Activity, Globe, Send, CheckCircle2, AlertCircle } from 'lucide-react';

const ALL_STATES = ['Telangana', 'Andhra Pradesh', 'Karnataka', 'Tamil Nadu', 'Kerala'];

export default function SettingsView({ language, setLanguage, triggerAudioSiren, sirenPlaying }) {
  const [healthStatus, setHealthStatus] = useState({ status: 'checking', message: 'Checking backend...' });
  const [notifPermission, setNotifPermission] = useState(
    typeof Notification !== 'undefined' ? Notification.permission : 'unsupported'
  );
  const [swActive, setSwActive] = useState(false);

  // Subscription form state
  const [channel, setChannel] = useState('Telegram');
  const [chatIdOrEndpoint, setChatIdOrEndpoint] = useState('');
  const [minSeverity, setMinSeverity] = useState('Orange');
  const [subStates, setSubStates] = useState(ALL_STATES);
  const [subStatus, setSubStatus] = useState(null);

  useEffect(() => {
    const apiBase = (import.meta.env.VITE_API_URL || '').replace(/\/$/, '');
    const checkHealth = async () => {
      const endpoints = [
        ...(apiBase ? [`${apiBase}/api/v1/health`] : []),
        '/api/v1/health',
        'http://localhost:5000/api/v1/health'
      ];
      for (const url of endpoints) {
        try {
          const r = await fetch(url);
          if (r.ok) {
            const data = await r.json();
            setHealthStatus({ status: 'online', message: `${data.system || 'SIDAS Engine'} (${data.status})`, timestamp: data.timestamp });
            return;
          }
        } catch (_) {}
      }
      setHealthStatus({ status: 'offline', message: 'Backend unreachable — running in resilient offline fallback mode.' });
    };
    checkHealth();

    if ('serviceWorker' in navigator) {
      navigator.serviceWorker.getRegistration().then((reg) => {
        setSwActive(Boolean(reg));
      }).catch(() => {});
    }
  }, []);

  const requestNotifications = async () => {
    if (typeof Notification === 'undefined') return;
    const perm = await Notification.requestPermission();
    setNotifPermission(perm);
    if (perm === 'granted') {
      new Notification('SIDAS Alert System Armed', {
        body: 'You will receive browser alerts for severe South India disaster warnings.'
      });
    }
  };

  const toggleState = (st) => {
    setSubStates((prev) => prev.includes(st) ? prev.filter(s => s !== st) : [...prev, st]);
  };

  const handleSubscribe = async (e) => {
    e.preventDefault();
    setSubStatus({ type: 'loading', text: 'Saving alert subscription...' });
    const apiBase = (import.meta.env.VITE_API_URL || '').replace(/\/$/, '');
    const payload = {
      channel,
      endpoint_or_chatid: chatIdOrEndpoint,
      subscribed_states: subStates,
      min_severity: minSeverity,
      preferred_language: language
    };

    try {
      let res = await fetch(apiBase ? `${apiBase}/api/v1/subscribe` : '/api/v1/subscribe', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(payload)
      }).catch(() => null);

      if (!res || !res.ok) {
        res = await fetch('http://localhost:5000/api/v1/subscribe', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify(payload)
        });
      }

      if (res && res.ok) {
        setSubStatus({ type: 'success', text: 'Subscribed! Alert preferences saved to Supabase.' });
        setChatIdOrEndpoint('');
      } else {
        throw new Error('Subscription endpoint unavailable');
      }
    } catch (err) {
      setSubStatus({ type: 'error', text: `Could not reach backend (${err.message}). Preferences kept locally.` });
    }
  };

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: '24px' }}>
      <div>
        <div style={{ display: 'flex', alignItems: 'center', gap: '10px' }}>
          <div style={{ background: '#1f8a4c', color: '#fff', padding: '8px', borderRadius: '12px', display: 'flex' }}>
            <Settings size={22} />
          </div>
          <div>
            <h1 style={{ margin: 0, fontSize: '24px', fontWeight: 800, color: '#0f172a' }}>
              System Settings & <span style={{ color: '#1f8a4c' }}>Alert Preferences</span>
            </h1>
            <p style={{ margin: '2px 0 0 0', fontSize: '13px', color: '#64748b' }}>
              Configure regional language localization, browser & Telegram alert subscriptions, siren audio, and backend diagnostics.
            </p>
          </div>
        </div>
      </div>

      <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '20px' }}>
        {/* Language, Siren & Browser Notifications */}
        <div style={{ background: '#fff', borderRadius: '16px', padding: '20px', border: '1px solid #e2e8f0', display: 'flex', flexDirection: 'column', gap: '16px' }}>
          <h3 style={{ margin: 0, fontSize: '16px', fontWeight: 800, display: 'flex', alignItems: 'center', gap: '8px' }}>
            <Globe size={18} color="#1f8a4c" /> Localization & Emergency Audio
          </h3>

          <div>
            <label style={{ display: 'block', fontSize: '12px', fontWeight: 700, color: '#475569', marginBottom: '6px' }}>
              Preferred Alert Language
            </label>
            <select
              value={language}
              onChange={(e) => setLanguage(e.target.value)}
              style={{ width: '100%', padding: '10px', borderRadius: '10px', border: '1px solid #cbd5e1', fontWeight: 600 }}
            >
              <option value="en">English (EN)</option>
              <option value="te">తెలుగు (Telugu - TE)</option>
              <option value="ta">தமிழ் (Tamil - TA)</option>
              <option value="ml">മലയാളം (Malayalam - ML)</option>
              <option value="kn">ಕನ್ನಡ (Kannada - KN)</option>
            </select>
          </div>

          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', padding: '12px', background: '#fef2f2', borderRadius: '10px', border: '1px solid #fecaca' }}>
            <div>
              <div style={{ fontSize: '13px', fontWeight: 700, color: '#991b1b' }}>Emergency Audio Siren</div>
              <div style={{ fontSize: '11px', color: '#7f1d1d' }}>Web Audio API sawtooth warning tone</div>
            </div>
            <button
              onClick={triggerAudioSiren}
              style={{
                background: sirenPlaying ? '#991b1b' : '#dc2626',
                color: '#fff', border: 'none', padding: '8px 14px', borderRadius: '8px',
                fontWeight: 700, fontSize: '12px', cursor: 'pointer', display: 'flex', alignItems: 'center', gap: '6px'
              }}
            >
              <Volume2 size={15} /> {sirenPlaying ? 'Playing...' : 'Test Siren'}
            </button>
          </div>

          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', padding: '12px', background: '#f8fafc', borderRadius: '10px', border: '1px solid #e2e8f0' }}>
            <div>
              <div style={{ fontSize: '13px', fontWeight: 700, color: '#0f172a' }}>Browser Push Notifications</div>
              <div style={{ fontSize: '11px', color: '#64748b' }}>Current permission: <strong>{notifPermission}</strong></div>
            </div>
            <button
              onClick={requestNotifications}
              style={{
                background: '#0284c7', color: '#fff', border: 'none', padding: '8px 14px',
                borderRadius: '8px', fontWeight: 700, fontSize: '12px', cursor: 'pointer', display: 'flex', alignItems: 'center', gap: '6px'
              }}
            >
              <Bell size={15} /> Enable Alerts
            </button>
          </div>
        </div>

        {/* Telegram / Alert Subscription */}
        <div style={{ background: '#fff', borderRadius: '16px', padding: '20px', border: '1px solid #e2e8f0' }}>
          <h3 style={{ margin: '0 0 12px 0', fontSize: '16px', fontWeight: 800, display: 'flex', alignItems: 'center', gap: '8px' }}>
            <Send size={18} color="#0284c7" /> Subscribe to Real-Time Alerts
          </h3>
          <form onSubmit={handleSubscribe} style={{ display: 'flex', flexDirection: 'column', gap: '12px' }}>
            <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '10px' }}>
              <select value={channel} onChange={(e) => setChannel(e.target.value)} style={{ padding: '8px', borderRadius: '8px', border: '1px solid #cbd5e1', fontWeight: 600 }}>
                <option value="Telegram">Telegram Bot</option>
                <option value="WebPush">WebPush Endpoint</option>
              </select>
              <select value={minSeverity} onChange={(e) => setMinSeverity(e.target.value)} style={{ padding: '8px', borderRadius: '8px', border: '1px solid #cbd5e1', fontWeight: 600 }}>
                <option value="Yellow">Min: Yellow & Above</option>
                <option value="Orange">Min: Orange & Red</option>
                <option value="Red">Min: Red Alerts Only</option>
              </select>
            </div>

            <input
              required
              placeholder={channel === 'Telegram' ? 'Enter Telegram Chat ID (e.g. 123456789)' : 'Enter WebPush endpoint URL'}
              value={chatIdOrEndpoint}
              onChange={(e) => setChatIdOrEndpoint(e.target.value)}
              style={{ padding: '10px', borderRadius: '8px', border: '1px solid #cbd5e1', fontSize: '13px' }}
            />

            <div style={{ display: 'flex', flexWrap: 'wrap', gap: '6px' }}>
              {ALL_STATES.map((st) => (
                <button
                  type="button"
                  key={st}
                  onClick={() => toggleState(st)}
                  style={{
                    padding: '5px 10px', borderRadius: '8px', fontSize: '11px', fontWeight: 700, cursor: 'pointer',
                    border: '1px solid ' + (subStates.includes(st) ? '#1f8a4c' : '#cbd5e1'),
                    background: subStates.includes(st) ? '#dcfce7' : '#f8fafc',
                    color: subStates.includes(st) ? '#166534' : '#64748b'
                  }}
                >
                  {st}
                </button>
              ))}
            </div>

            <button
              type="submit"
              style={{ background: '#1f8a4c', color: '#fff', border: 'none', padding: '10px', borderRadius: '10px', fontWeight: 700, cursor: 'pointer' }}
            >
              Save Alert Subscription
            </button>

            {subStatus && (
              <div style={{
                fontSize: '12px', padding: '8px 10px', borderRadius: '8px',
                background: subStatus.type === 'success' ? '#dcfce7' : subStatus.type === 'error' ? '#fee2e2' : '#f1f5f9',
                color: subStatus.type === 'success' ? '#166534' : subStatus.type === 'error' ? '#991b1b' : '#334155'
              }}>
                {subStatus.text}
              </div>
            )}
          </form>
        </div>
      </div>

      {/* System Diagnostics */}
      <div style={{ background: '#fff', borderRadius: '16px', padding: '20px', border: '1px solid #e2e8f0' }}>
        <h3 style={{ margin: '0 0 12px 0', fontSize: '16px', fontWeight: 800, display: 'flex', alignItems: 'center', gap: '8px' }}>
          <Activity size={18} color="#6d28d9" /> System & PWA Diagnostics
        </h3>
        <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(240px, 1fr))', gap: '12px' }}>
          <div style={{ padding: '12px', background: '#f8fafc', borderRadius: '10px', border: '1px solid #e2e8f0' }}>
            <div style={{ fontSize: '11px', color: '#64748b', fontWeight: 700 }}>API & Supabase Backend</div>
            <div style={{ fontSize: '13px', fontWeight: 700, marginTop: '4px', display: 'flex', alignItems: 'center', gap: '6px', color: healthStatus.status === 'online' ? '#15803d' : '#b45309' }}>
              {healthStatus.status === 'online' ? <CheckCircle2 size={15} /> : <AlertCircle size={15} />}
              {healthStatus.message}
            </div>
          </div>

          <div style={{ padding: '12px', background: '#f8fafc', borderRadius: '10px', border: '1px solid #e2e8f0' }}>
            <div style={{ fontSize: '11px', color: '#64748b', fontWeight: 700 }}>Offline PWA Service Worker</div>
            <div style={{ fontSize: '13px', fontWeight: 700, marginTop: '4px', color: swActive ? '#15803d' : '#475569' }}>
              {swActive ? 'Registered & Active (sw.js)' : 'Ready on HTTPS / Production Build'}
            </div>
          </div>

          <div style={{ padding: '12px', background: '#f8fafc', borderRadius: '10px', border: '1px solid #e2e8f0' }}>
            <div style={{ fontSize: '11px', color: '#64748b', fontWeight: 700 }}>Live Weather Telemetry Source</div>
            <div style={{ fontSize: '13px', fontWeight: 700, marginTop: '4px', color: '#0369a1' }}>
              Open-Meteo Forecast + RainViewer Radar
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
