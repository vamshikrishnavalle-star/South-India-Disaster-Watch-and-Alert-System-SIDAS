import React, { useState, useEffect } from 'react';
import './styles/glass.css';
import SouthIndiaHeroMap from './components/SouthIndiaHeroMap';
import DistrictLeafletMap from './components/DistrictLeafletMap';
import AlertDetailDrawer from './components/AlertDetailDrawer';
import ReportSOSModal from './components/ReportSOSModal';
import AIPredictionPanel from './components/AIPredictionPanel';
import KeralaFloodBasinSection from './components/KeralaFloodBasinSection';
import TelanganaDisasterSection from './components/TelanganaDisasterSection';
import AndhraPradeshDisasterSection from './components/AndhraPradeshDisasterSection';
import KarnatakaDisasterSection from './components/KarnatakaDisasterSection';
import TamilNaduDisasterSection from './components/TamilNaduDisasterSection';
import AnalyticsView from './components/AnalyticsView';
import EmergencyDirectoryView from './components/EmergencyDirectoryView';
import SettingsView from './components/SettingsView';
import { fetchLiveRegionalWeather } from './services/liveWeather';
import { Home, BarChart2, Globe, Settings, Volume2, AlertTriangle, ShieldCheck, AlertOctagon, MapPin, CloudRain, Waves, Zap, Wind, Mountain, Radio, Sun, Moon } from 'lucide-react';

const FALLBACK_SUMMARY = {
  hero: { activeAlerts: 6, delta: "+3 vs last 24 h" },
  kpis: {
    redAlerts: { count: 2, delta: "+1 vs 24h" },
    districtsUnderWatch: { count: 8, delta: "+2 vs 24h" },
    avgRainfall: { value: "58.4 mm", delta: "+14.2% vs 24h" }
  },
  hazardCounts: { Floods: 3, Cyclones: 1, Heatwaves: 1, Landslides: 1 },
  stateSeverities: {
    'Telangana': 'Red',
    'Andhra Pradesh': 'Orange',
    'Tamil Nadu': 'Yellow',
    'Kerala': 'Red'
  }
};

const FALLBACK_ALERTS = [
  {
    id: "alert-ts-1",
    source: "IMD / GHMC Radar",
    state: "Telangana",
    district: "Hyderabad & Medchal",
    hazard: "Flood",
    severity: "Red",
    urgency: "Immediate",
    headline: "RED ALERT: Severe Urban Flash Flood & Inundation Warning",
    description: {
      en: "Extremely heavy rainfall (>140mm) recorded across Musi catchment. Low-lying colonies facing severe inundation.",
      te: "హైదరాబాద్ మరియు మేడ్చల్ పరిధిలో అత్యంత భారీ వర్షాలు. మూసీ నది పరీవాహక ప్రాంతాల ప్రజలు అప్రమత్తంగా ఉండాలి.",
      ta: "ஹைதராபாத்தில் அதி தீவிர கனமழை மற்றும் வெள்ள அபாய எச்சரிக்கை.",
      ml: "ഹൈദരാബാദിൽ അതിശക്തമായ മഴയും നഗര വെള്ളപ്പൊക്ക മുന്നറിയിപ്പും."
    },
    instruction: { en: "Evacuate basement parking and stay indoors. Call GHMC 040-21111111 for rescue." },
    latitude: 17.3850,
    longitude: 78.4867
  },
  {
    id: "alert-ap-1",
    source: "JTWC / IMD Cyclone Watch",
    state: "Andhra Pradesh",
    district: "Visakhapatnam",
    hazard: "Cyclone",
    severity: "Orange",
    urgency: "Expected",
    headline: "ORANGE ALERT: Deep Depression Approaching Coastal Andhra",
    description: {
      en: "Squally winds reaching 65-75 kmph along north Andhra coast. Sea condition rough to very rough.",
      te: "తీర ప్రాంతంలో బలమైన ఈదురు గాలులు (75 కి.మీ/గం). మత్స్యకారులు వేటకు వెళ్ళరాదు.",
      ta: "வடக்கு ஆந்திர கடலோர பகுதியில் பலத்த காற்று எச்சரிக்கை.",
      ml: "ആന്ധ്രാ തീരത്ത് ശക്തമായ കാറ്റും കടലാക്രമണ സാധ്യതയും."
    },
    instruction: { en: "Fishermen advised not to venture into deep sea. Secure outdoor structures." },
    latitude: 17.6868,
    longitude: 83.2185
  },
  {
    id: "alert-kl-1",
    source: "SDMA / CWC Ingestion",
    state: "Kerala",
    district: "Wayanad (Meppadi / Vythiri)",
    hazard: "Landslide",
    severity: "Red",
    urgency: "Immediate",
    headline: "RED ALERT: Severe Landslide & Debris Flow Hazard",
    description: {
      en: "Excess cumulative 48h rainfall (>220mm) saturating high-gradient tea estate slopes. High debris flow risk.",
      te: "వయనాడ్ పర్వత ప్రాంతాల్లో కొండచరియలు విరిగిపడే తీవ్ర ప్రమాదం.",
      ta: "വയനാട് മലയോര മേഖലയിൽ മണ്ണിടിച്ചിൽ സാധ്യത അതീവ ജാഗ്രത.",
      ml: "വയനാട് മലയോര മേഖലയിൽ മണ്ണിടിച്ചിലിന് സാധ്യത. അതീവ ജാഗ്രതാ നിർദ്ദേശം."
    },
    instruction: { en: "Relocate from vulnerable hillsides to designated relief camps immediately." },
    latitude: 11.6103,
    longitude: 76.0827
  },
  {
    id: "alert-tn-1",
    source: "Regional Met Centre Chennai",
    state: "Tamil Nadu",
    district: "Chennai & Kanchipuram",
    hazard: "Flood",
    severity: "Yellow",
    urgency: "Expected",
    headline: "YELLOW ALERT: Moderate to Heavy Monsoon Showers",
    description: {
      en: "Adyar and Cooum basins receiving intermittent heavy spells. Waterlogging expected in low-lying subways.",
      te: "చెన్నై నగరంలో భారీ వర్షాలు. ట్రాఫిక్ మళ్లింపులను గమనించండి.",
      ta: "சென்னையில் பரவலாக கனமழை. தாழ்வான பகுதிகளில் நீர் தேங்க வாய்ப்பு.",
      ml: "ചെന്നൈയിൽ മിതമായ തോതിൽ മഴ തുടരുന്നു.",
      kn: "ಚೆನ್ನೈ ಕರಾವಳಿ ಭಾಗದಲ್ಲಿ ಸಾಧಾರಣದಿಂದ ಭಾರಿ ಮಳೆ."
    },
    instruction: { en: "Plan urban transit carefully and monitor GCC emergency advisories." },
    latitude: 13.0827,
    longitude: 80.2707
  },
  {
    id: "alt-ka-1",
    source: "KSNDMC / IMD Bengaluru",
    external_id: "init-alert-blr-05",
    state: "Karnataka",
    district: "Bengaluru (Urban & Rural)",
    hazard: "Flood",
    severity: "Yellow",
    urgency: "Expected",
    headline: "YELLOW ALERT: Moderate Inundation & Urban Runoff Advisory",
    description: {
      en: "Bellandur and Varthur valley catchment receiving convective spells. Waterlogging expected in underpasses.",
      te: "బెంగళూరు నగరంలో భారీ వర్షాలు. లోతట్టు ప్రాంతాలలో నీటి ముంపు ప్రమాదం.",
      ta: "பெங்களூரு நகரில் பரவலாக மழை. சுரங்கப்பாதைகளில் நீர் தேங்க வாய்ப்பு.",
      ml: "ബെംഗളൂരു നഗരത്തിൽ മിതമായ തോതിൽ മഴ സാധ്യത.",
      kn: "ಬೆಂಗಳೂರು ನಗರ ಮತ್ತು ಸುತ್ತಮುತ್ತ ಸಾಧಾರಣದಿಂದ ಭಾರಿ ಮಳೆ. ತಗ್ಗು ಪ್ರದೇಶಗಳಲ್ಲಿ ನೀರು ನಿಲ್ಲುವ ಎಚ್ಚರಿಕೆ."
    },
    instruction: { en: "Avoid waterlogged underpasses; monitor BBMP flood control advisories." },
    latitude: 12.9716,
    longitude: 77.5946
  }
];

const FALLBACK_HELPLINES = [
  { id: "h-ts-1", state: "Telangana", district: "Statewide", name: "Telangana Disaster Control Room", phone_number: "1070" },
  { id: "h-ts-2", state: "Telangana", district: "Hyderabad", name: "GHMC Emergency Control Room", phone_number: "040-21111111" },
  { id: "h-ap-1", state: "Andhra Pradesh", district: "Statewide", name: "AP State Emergency Ops Centre", phone_number: "1070" },
  { id: "h-ap-2", state: "Andhra Pradesh", district: "Visakhapatnam", name: "GVMC Disaster Cell", phone_number: "0891-2869100" },
  { id: "h-tn-1", state: "Tamil Nadu", district: "Statewide", name: "TN State Disaster Management Authority", phone_number: "1070" },
  { id: "h-tn-2", state: "Tamil Nadu", district: "Chennai", name: "GCC Flood Control Room", phone_number: "1913" },
  { id: "h-kl-1", state: "Kerala", district: "Statewide", name: "Kerala State Emergency Operations Centre", phone_number: "1077" },
  { id: "h-kl-2", state: "Kerala", district: "Wayanad", name: "Wayanad Collectorate Emergency Ops", phone_number: "04936-204151" },
  { id: "h-ka-1", state: "Karnataka", district: "Statewide", name: "Karnataka State Disaster Management Authority", phone_number: "1070" },
  { id: "h-ka-2", state: "Karnataka", district: "Bengaluru", name: "BBMP Disaster Control Room", phone_number: "1533" }
];

function App() {
  const [activeNavTab, setActiveNavTab] = useState('home'); // 'home' | 'analytics' | 'directory' | 'settings'
  const [selectedState, setSelectedState] = useState('All');
  const [language, setLanguage] = useState('en');
  const [mapMode, setMapMode] = useState('leaflet');
  const [summary, setSummary] = useState(FALLBACK_SUMMARY);
  const [alerts, setAlerts] = useState(FALLBACK_ALERTS);
  const [helplines, setHelplines] = useState(FALLBACK_HELPLINES);
  const [selectedAlert, setSelectedAlert] = useState(null);
  const [isSosOpen, setIsSosOpen] = useState(false);
  const [sirenPlaying, setSirenPlaying] = useState(false);
  const [liveWeather, setLiveWeather] = useState(null);
  const [isBackendLive, setIsBackendLive] = useState(false);
  const [isSyncing, setIsSyncing] = useState(true);
  const [sosRefreshKey, setSosRefreshKey] = useState(0);
  const [theme, setTheme] = useState('light');

  useEffect(() => {
    document.documentElement.setAttribute('data-theme', theme);
  }, [theme]);

  // Synthesized Web Audio Siren for Red Alerts
  const triggerAudioSiren = () => {
    try {
      const audioCtx = new (window.AudioContext || window.webkitAudioContext)();
      const osc = audioCtx.createOscillator();
      const gain = audioCtx.createGain();

      osc.type = 'sawtooth';
      const now = audioCtx.currentTime;
      osc.frequency.setValueAtTime(520, now);
      osc.frequency.linearRampToValueAtTime(940, now + 0.4);
      osc.frequency.linearRampToValueAtTime(520, now + 0.8);
      osc.frequency.linearRampToValueAtTime(940, now + 1.2);
      osc.frequency.linearRampToValueAtTime(520, now + 1.6);

      gain.gain.setValueAtTime(0.12, now);
      gain.gain.linearRampToValueAtTime(0, now + 1.8);

      osc.connect(gain);
      gain.connect(audioCtx.destination);
      osc.start(now);
      osc.stop(now + 1.8);

      setSirenPlaying(true);
      setTimeout(() => setSirenPlaying(false), 1800);
    } catch (e) {
      console.warn("Web audio unavailable", e);
    }
  };

  const handleJumpToState = (stateName, sectionId) => {
    setSelectedState(stateName);
    if (activeNavTab !== 'home') {
      setActiveNavTab('home');
    }
    setTimeout(() => {
      const el = document.getElementById(sectionId);
      if (el) el.scrollIntoView({ behavior: 'smooth', block: 'start' });
    }, 100);
  };

  useEffect(() => {
    const apiBase = (import.meta.env.VITE_API_URL || '').replace(/\/$/, '');
    const isLocalHost = window.location.hostname === 'localhost' || window.location.hostname === '127.0.0.1';

    // Immediately update UI with state-filtered fallback while live backend wakes up
    if (selectedState === 'All') {
      setSummary(FALLBACK_SUMMARY);
      setAlerts(FALLBACK_ALERTS);
      setHelplines(FALLBACK_HELPLINES);
    } else {
      const stateAlerts = FALLBACK_ALERTS.filter(a => a.state === selectedState);
      setSummary({
        ...FALLBACK_SUMMARY,
        hero: { activeAlerts: stateAlerts.length, delta: "+1 vs 24h" },
        kpis: {
          redAlerts: { count: stateAlerts.filter(a => a.severity === 'Red').length, delta: "+0 vs 24h" },
          districtsUnderWatch: { count: stateAlerts.length, delta: "+1 vs 24h" },
          avgRainfall: { value: "42.0 mm", delta: "+8.5% vs 24h" }
        }
      });
      setAlerts(stateAlerts);
      setHelplines(FALLBACK_HELPLINES.filter(h => h.state === selectedState));
    }

    const fetchWithTimeout = async (url, timeoutMs = 4500) => {
      const controller = new AbortController();
      const timer = setTimeout(() => controller.abort(), timeoutMs);
      try {
        const r = await fetch(url, { signal: controller.signal });
        if (r.ok) return await r.json();
      } catch (_) {} finally {
        clearTimeout(timer);
      }
      return null;
    };

    const fetchEndpoint = async (path) => {
      if (apiBase) {
        const data = await fetchWithTimeout(`${apiBase}${path}`);
        if (data) return data;
      }
      const sameOrigin = await fetchWithTimeout(path);
      if (sameOrigin) return sameOrigin;

      if (isLocalHost) {
        return await fetchWithTimeout(`http://localhost:5000${path}`, 2000);
      }
      return null;
    };

    const load = async () => {
      setIsSyncing(true);
      try {
        const [sRes, aRes, hRes, wRes] = await Promise.allSettled([
          fetchEndpoint(`/api/v1/summary?state=${selectedState}`),
          fetchEndpoint(`/api/v1/alerts?state=${selectedState}`),
          fetchEndpoint(`/api/v1/helplines?state=${selectedState}`),
          fetchLiveRegionalWeather(selectedState)
        ]);

        const sData = sRes.status === 'fulfilled' ? sRes.value : null;
        if (sData && sData.success) {
          setSummary(sData);
          setIsBackendLive(true);
        } else {
          setIsBackendLive(false);
        }

        const aData = aRes.status === 'fulfilled' ? aRes.value : null;
        if (aData && aData.alerts && aData.alerts.length > 0) {
          setAlerts(aData.alerts);
        }

        const hData = hRes.status === 'fulfilled' ? hRes.value : null;
        if (hData && hData.helplines && hData.helplines.length > 0) {
          setHelplines(hData.helplines);
        }

        const wData = wRes.status === 'fulfilled' ? wRes.value : null;
        if (wData && wData.isLive) {
          setLiveWeather(wData);
        }
      } finally {
        setIsSyncing(false);
      }
    };

    load();
    if (selectedState === 'Telangana') {
      const el = document.getElementById('section-telangana');
      if (el) el.scrollIntoView({ behavior: 'smooth', block: 'start' });
    } else if (selectedState === 'Andhra Pradesh') {
      const el = document.getElementById('section-andhra');
      if (el) el.scrollIntoView({ behavior: 'smooth', block: 'start' });
    } else if (selectedState === 'Karnataka') {
      const el = document.getElementById('section-karnataka');
      if (el) el.scrollIntoView({ behavior: 'smooth', block: 'start' });
    } else if (selectedState === 'Tamil Nadu') {
      const el = document.getElementById('section-tamilnadu');
      if (el) el.scrollIntoView({ behavior: 'smooth', block: 'start' });
    } else if (selectedState === 'Kerala') {
      const el = document.getElementById('section-kerala');
      if (el) el.scrollIntoView({ behavior: 'smooth', block: 'start' });
    }
  }, [selectedState]);

  return (
    <div className="glass-container">
      <aside className="sidas-sidebar" aria-label="Primary Navigation">
        <div style={{ display: 'flex', flexDirection: 'column', gap: '14px', alignItems: 'center' }}>
          <div style={{ width: '44px', height: '44px', background: 'linear-gradient(135deg, #1f8a4c, #16a34a)', borderRadius: '14px', display: 'flex', alignItems: 'center', justifyContent: 'center', color: '#fff', boxShadow: '0 6px 14px rgba(31, 138, 76, 0.28)' }} title="SIDAS South India">
            <ShieldCheck size={22} />
          </div>
          <button
            onClick={() => setActiveNavTab('home')}
            title="Dashboard (Home)"
            aria-label="Dashboard Home"
            className={`sidas-nav-btn ${activeNavTab === 'home' ? 'active' : ''}`}
          >
            <Home size={20}/>
          </button>
          <button
            onClick={() => setActiveNavTab('analytics')}
            title="Analytics & ML Simulator"
            aria-label="Analytics and ML Models"
            className={`sidas-nav-btn ${activeNavTab === 'analytics' ? 'active' : ''}`}
          >
            <BarChart2 size={20}/>
          </button>
          <button
            onClick={() => setActiveNavTab('directory')}
            title="Emergency Directory & Citizen SOS"
            aria-label="Emergency Directory and Citizen SOS"
            className={`sidas-nav-btn ${activeNavTab === 'directory' ? 'active' : ''}`}
          >
            <Globe size={20}/>
          </button>
        </div>
        <div style={{ display: 'flex', flexDirection: 'column', gap: '10px', alignItems: 'center' }}>
          <button
            onClick={() => setTheme(t => (t === 'light' ? 'dark' : 'light'))}
            title={theme === 'light' ? 'Switch to Obsidian Dark Mode' : 'Switch to Executive Light Mode'}
            aria-label="Toggle Color Theme"
            className="sidas-nav-btn"
          >
            {theme === 'light' ? <Moon size={19}/> : <Sun size={19}/>}
          </button>
          <button
            onClick={() => setActiveNavTab('settings')}
            title="Settings & Alert Preferences"
            aria-label="System Settings"
            className={`sidas-nav-btn ${activeNavTab === 'settings' ? 'active' : ''}`}
          >
            <Settings size={20}/>
          </button>
        </div>
      </aside>

      <div className="sidas-main">
        <header style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: '14px', paddingBottom: '16px', borderBottom: '1px solid var(--border-subtle)' }}>
          <div>
            <div style={{ display: 'flex', alignItems: 'center', gap: '10px', flexWrap: 'wrap' }}>
              <h1 style={{ margin: 0, fontSize: '25px', fontWeight: 800, color: 'var(--text-main)' }}>
                South India Disaster <span style={{ color: '#10b981' }}>Command Center</span>
              </h1>
              <span className="mono-num" style={{ fontSize: '11px', background: 'rgba(14, 165, 233, 0.14)', color: '#0284c7', padding: '3px 10px', borderRadius: '999px', fontWeight: 700 }}>SIDAS v2.0</span>
              <span style={{
                fontSize: '11px',
                background: (isBackendLive || liveWeather?.isLive) ? 'rgba(16, 185, 129, 0.14)' : 'rgba(245, 158, 11, 0.14)',
                color: (isBackendLive || liveWeather?.isLive) ? '#059669' : '#b45309',
                padding: '3px 10px',
                borderRadius: '999px',
                fontWeight: 700,
                display: 'inline-flex',
                alignItems: 'center',
                gap: '5px'
              }}>
                <Radio size={12} />
                {liveWeather?.isLive ? `Live Open-Meteo (${liveWeather.fetchedAt})` : isBackendLive ? 'Live API' : isSyncing ? 'Syncing Live Telemetry...' : 'Offline Fallback'}
              </span>
            </div>
            <span style={{ fontSize: '12px', color: 'var(--text-muted)', display: 'block', marginTop: '4px', fontWeight: 500 }}>
              Telangana • Andhra Pradesh • Tamil Nadu • Kerala • Karnataka
            </span>
          </div>

          <div style={{ display: 'flex', gap: '8px', alignItems: 'center', flexWrap: 'wrap' }}>
            <button
              onClick={() => setTheme(t => (t === 'light' ? 'dark' : 'light'))}
              className="sidas-control-select"
              style={{ display: 'inline-flex', alignItems: 'center', gap: '6px' }}
              title="Toggle Executive Light / Obsidian Dark Theme"
            >
              {theme === 'light' ? <Moon size={14}/> : <Sun size={14}/>}
              {theme === 'light' ? 'Dark' : 'Light'}
            </button>

            <button 
              onClick={triggerAudioSiren}
              style={{
                background: sirenPlaying ? '#991b1b' : 'rgba(220, 38, 38, 0.1)',
                color: sirenPlaying ? '#fff' : '#dc2626',
                border: '1px solid rgba(220, 38, 38, 0.25)',
                padding: '8px 12px',
                borderRadius: '10px',
                fontWeight: 700,
                cursor: 'pointer',
                display: 'flex',
                alignItems: 'center',
                gap: '6px',
                fontSize: '12px',
                transition: 'all 0.2s ease'
              }}
              title="Test Emergency Audio Siren"
            >
              <Volume2 size={16}/> {sirenPlaying ? 'Siren Active!' : 'Test Siren'}
            </button>

            <button onClick={() => setIsSosOpen(true)} style={{ background: 'linear-gradient(135deg, #dc2626, #b91c1c)', color: '#fff', border: 'none', padding: '8px 14px', borderRadius: '10px', fontWeight: 700, cursor: 'pointer', display: 'flex', alignItems: 'center', gap: '6px', fontSize: '12px', boxShadow: '0 4px 12px rgba(220, 38, 38, 0.28)' }}>
              <AlertOctagon size={15} /> SOS Report
            </button>

            <select aria-label="Filter by State" value={selectedState} onChange={e => setSelectedState(e.target.value)} className="sidas-control-select">
              <option value="All">All South States (5)</option>
              <option value="Telangana">Telangana</option>
              <option value="Andhra Pradesh">Andhra Pradesh</option>
              <option value="Tamil Nadu">Tamil Nadu</option>
              <option value="Kerala">Kerala</option>
              <option value="Karnataka">Karnataka</option>
            </select>

            <select aria-label="Select Language" value={language} onChange={e => setLanguage(e.target.value)} className="sidas-control-select">
              <option value="en">English (EN)</option>
              <option value="te">తెలుగు (TE)</option>
              <option value="ta">தமிழ் (TA)</option>
              <option value="ml">മലയാളം (ML)</option>
              <option value="kn">ಕನ್ನಡ (KN)</option>
            </select>
          </div>
        </header>

        {activeNavTab === 'home' && (
          <>
            {/* Top Executive 4-Card KPI Strip */}
            <div className="sidas-kpi-strip">
              <div className="glass-card kpi-card" style={{ borderTop: '3px solid #10b981' }}>
                <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                  <span style={{ fontSize: '12px', fontWeight: 700, color: 'var(--text-muted)' }}>Active Regional Alerts</span>
                  <AlertTriangle size={16} color="#ea580c" />
                </div>
                <div style={{ display: 'flex', alignItems: 'baseline', justifyContent: 'space-between', gap: '8px' }}>
                  <div className="mono-num" style={{ fontSize: '34px', fontWeight: 800, lineHeight: 1.1 }}>{summary.hero.activeAlerts}</div>
                  <span className="delta-chip red">↑ {summary.hero.delta}</span>
                </div>
              </div>

              <div className="glass-card kpi-card" style={{ borderTop: '3px solid #dc2626' }}>
                <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                  <span style={{ fontSize: '12px', fontWeight: 700, color: 'var(--text-muted)' }}>Red Alerts (Severe)</span>
                  <AlertOctagon size={16} color="#dc2626" />
                </div>
                <div style={{ display: 'flex', alignItems: 'baseline', justifyContent: 'space-between' }}>
                  <div className="mono-num" style={{ fontSize: '32px', fontWeight: 800, color: '#dc2626', lineHeight: 1.1 }}>{summary.kpis.redAlerts.count}</div>
                  <span style={{ fontSize: '11px', color: 'var(--text-muted)', fontWeight: 600 }}>Immediate Action</span>
                </div>
              </div>

              <div className="glass-card kpi-card" style={{ borderTop: '3px solid #d97706' }}>
                <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                  <span style={{ fontSize: '12px', fontWeight: 700, color: 'var(--text-muted)' }}>Districts Under Watch</span>
                  <MapPin size={16} color="#d97706" />
                </div>
                <div style={{ display: 'flex', alignItems: 'baseline', justifyContent: 'space-between' }}>
                  <div className="mono-num" style={{ fontSize: '32px', fontWeight: 800, lineHeight: 1.1 }}>{summary.kpis.districtsUnderWatch.count}</div>
                  <span style={{ fontSize: '11px', color: 'var(--text-muted)', fontWeight: 600 }}>5 States Tracked</span>
                </div>
              </div>

              <div className="glass-card kpi-card" style={{ borderTop: '3px solid #0284c7' }}>
                <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                  <span style={{ fontSize: '12px', fontWeight: 700, color: 'var(--text-muted)' }}>Average 24h Rainfall</span>
                  <CloudRain size={16} color="#0284c7" />
                </div>
                <div style={{ display: 'flex', alignItems: 'baseline', justifyContent: 'space-between' }}>
                  <div className="mono-num" style={{ fontSize: '28px', fontWeight: 800, color: '#0284c7', lineHeight: 1.1 }}>
                    {liveWeather?.isLive && liveWeather.avgRain24h !== null
                      ? `${liveWeather.avgRain24h} mm`
                      : summary.kpis.avgRainfall.value}
                  </div>
                  {liveWeather?.isLive && (
                    <span style={{ fontSize: '10px', color: '#10b981', fontWeight: 700 }}>Open-Meteo Live</span>
                  )}
                </div>
              </div>
            </div>

            {/* Commanding 2-Column Hero: Leaflet District Radar + AI Risk & Hazard Breakdown */}
            <div className="sidas-hero-grid">

              <div>
                <div style={{ display: 'flex', justifyContent: 'flex-end', gap: '8px', marginBottom: '8px' }}>
                  <button onClick={() => setMapMode('leaflet')} style={{ padding: '5px 12px', borderRadius: '8px', background: mapMode==='leaflet'?'#1f8a4c':'#fff', color: mapMode==='leaflet'?'#fff':'#333', border: '1px solid ' + (mapMode==='leaflet'?'#1f8a4c':'#e2e8f0'), cursor: 'pointer', fontSize: '11px', fontWeight: 700, boxShadow: '0 1px 3px rgba(0,0,0,0.06)' }}>Leaflet District Radar (Primary)</button>
                  <button onClick={() => setMapMode('hero')} style={{ padding: '5px 12px', borderRadius: '8px', background: mapMode==='hero'?'#1f8a4c':'#fff', color: mapMode==='hero'?'#fff':'#333', border: '1px solid ' + (mapMode==='hero'?'#1f8a4c':'#e2e8f0'), cursor: 'pointer', fontSize: '11px', fontWeight: 600, boxShadow: '0 1px 3px rgba(0,0,0,0.06)' }}>SVG Regional Map</button>
                </div>
                {mapMode === 'hero' ? <SouthIndiaHeroMap alerts={alerts} stateSeverities={summary.stateSeverities} onSelectAlert={setSelectedAlert}/> : <DistrictLeafletMap alerts={alerts} onSelectAlert={setSelectedAlert}/>}
              </div>

              <div style={{ display: 'flex', flexDirection: 'column', gap: '16px' }}>
                <AIPredictionPanel selectedState={selectedState} />

                <div className="glass-card">
                  <h4 style={{ margin: '0 0 10px 0', fontSize: '14px', display: 'flex', alignItems: 'center', gap: '6px' }}>
                    <AlertTriangle size={16} color="#ea580c"/> Hazard Breakdown
                  </h4>
                  {Object.entries(summary.hazardCounts).map(([h, c]) => (
                    <div key={h} style={{ marginBottom: '8px', fontSize: '12px' }}>
                      <div style={{ display: 'flex', justifyContent: 'space-between' }}>
                        <span style={{ color: '#475569' }}>{h}</span>
                        <strong style={{ color: c > 0 ? '#0f172a' : '#94a3b8' }}>{c} active</strong>
                      </div>
                    </div>
                  ))}
                </div>
              </div>
            </div>

            {/* Dedicated State Deep-Dive Intelligence Sections (Stacked Sequentially) */}
            <div style={{ marginTop: '28px', borderTop: '2px solid #e2e8f0', paddingTop: '24px', display: 'flex', flexDirection: 'column', gap: '32px' }}>
              <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: '12px' }}>
                <div>
                  <h3 style={{ margin: 0, fontSize: '20px', fontWeight: 800, color: '#0f172a' }}>
                    State-Specific Disaster Intelligence Deep-Dives
                  </h3>
                  <p style={{ margin: '4px 0 0 0', fontSize: '13px', color: '#64748b' }}>
                    Dedicated hydrological gauge networks, ML risk models & historical telemetry for each state (One under one)
                  </p>
                </div>
                
                {/* Quick-Jump Section Navigation Bar for All 5 States */}
                <div style={{ display: 'flex', gap: '8px', flexWrap: 'wrap', alignItems: 'center' }}>
                  <button
                    onClick={() => handleJumpToState('Kerala', 'section-kerala')}
                    className="state-pill-btn"
                    style={{
                      border: selectedState === 'Kerala' ? '1px solid #059669' : '1px solid #cbd5e1',
                      background: selectedState === 'Kerala' ? '#059669' : '#fff',
                      color: selectedState === 'Kerala' ? '#fff' : '#1e293b'
                    }}
                  >
                    <Waves size={14} /> Kerala River Basins
                  </button>

                  <button
                    onClick={() => handleJumpToState('Telangana', 'section-telangana')}
                    className="state-pill-btn"
                    style={{
                      border: selectedState === 'Telangana' ? '1px solid #7c3aed' : '1px solid #cbd5e1',
                      background: selectedState === 'Telangana' ? '#7c3aed' : '#fff',
                      color: selectedState === 'Telangana' ? '#fff' : '#1e293b'
                    }}
                  >
                    <Zap size={14} /> Telangana Disaster Watch
                  </button>

                  <button
                    onClick={() => handleJumpToState('Andhra Pradesh', 'section-andhra')}
                    className="state-pill-btn"
                    style={{
                      border: selectedState === 'Andhra Pradesh' ? '1px solid #ea580c' : '1px solid #cbd5e1',
                      background: selectedState === 'Andhra Pradesh' ? '#ea580c' : '#fff',
                      color: selectedState === 'Andhra Pradesh' ? '#fff' : '#1e293b'
                    }}
                  >
                    <Wind size={14} /> Andhra Pradesh Delta &amp; Cyclone
                  </button>

                  <button
                    onClick={() => handleJumpToState('Karnataka', 'section-karnataka')}
                    className="state-pill-btn"
                    style={{
                      border: selectedState === 'Karnataka' ? '1px solid #d97706' : '1px solid #cbd5e1',
                      background: selectedState === 'Karnataka' ? '#d97706' : '#fff',
                      color: selectedState === 'Karnataka' ? '#fff' : '#1e293b'
                    }}
                  >
                    <Mountain size={14} /> Karnataka Reservoir &amp; Ghats
                  </button>

                  <button
                    onClick={() => handleJumpToState('Tamil Nadu', 'section-tamilnadu')}
                    className="state-pill-btn"
                    style={{
                      border: selectedState === 'Tamil Nadu' ? '1px solid #0284c7' : '1px solid #cbd5e1',
                      background: selectedState === 'Tamil Nadu' ? '#0284c7' : '#fff',
                      color: selectedState === 'Tamil Nadu' ? '#fff' : '#1e293b'
                    }}
                  >
                    <CloudRain size={14} /> Tamil Nadu Monsoon &amp; Delta
                  </button>
                </div>
              </div>

              {/* Section 1: Kerala */}
              <div id="section-kerala" style={{ scrollMarginTop: '20px' }}>
                <KeralaFloodBasinSection />
              </div>

              <div style={{ height: '1px', background: '#e2e8f0', margin: '8px 0' }} />

              {/* Section 2: Telangana */}
              <div id="section-telangana" style={{ scrollMarginTop: '20px' }}>
                <TelanganaDisasterSection />
              </div>

              <div style={{ height: '1px', background: '#e2e8f0', margin: '8px 0' }} />

              {/* Section 3: Andhra Pradesh */}
              <div id="section-andhra" style={{ scrollMarginTop: '20px' }}>
                <AndhraPradeshDisasterSection />
              </div>

              <div style={{ height: '1px', background: '#e2e8f0', margin: '8px 0' }} />

              {/* Section 4: Karnataka */}
              <div id="section-karnataka" style={{ scrollMarginTop: '20px' }}>
                <KarnatakaDisasterSection />
              </div>

              <div style={{ height: '1px', background: '#e2e8f0', margin: '8px 0' }} />

              {/* Section 5: Tamil Nadu */}
              <div id="section-tamilnadu" style={{ scrollMarginTop: '20px' }}>
                <TamilNaduDisasterSection />
              </div>
            </div>
          </>
        )}

        {activeNavTab === 'analytics' && (
          <AnalyticsView />
        )}

        {activeNavTab === 'directory' && (
          <EmergencyDirectoryView onOpenSos={() => setIsSosOpen(true)} sosRefreshKey={sosRefreshKey} />
        )}

        {activeNavTab === 'settings' && (
          <SettingsView
            language={language}
            setLanguage={setLanguage}
            triggerAudioSiren={triggerAudioSiren}
            sirenPlaying={sirenPlaying}
          />
        )}
      </div>

      <AlertDetailDrawer alert={selectedAlert} language={language} onClose={() => setSelectedAlert(null)} helplines={helplines} />
      <ReportSOSModal
        isOpen={isSosOpen}
        onClose={() => setIsSosOpen(false)}
        selectedState={selectedState}
        onSubmitted={() => setSosRefreshKey(k => k + 1)}
      />
    </div>
  );
}

export default App;
