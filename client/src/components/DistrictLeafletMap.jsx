import React, { useState, useEffect } from 'react';
import { MapContainer, TileLayer, Marker, Popup, Circle, useMap } from 'react-leaflet';
import 'leaflet/dist/leaflet.css';
import L from 'leaflet';
import { fetchRainViewerLatestTileUrl } from '../services/liveWeather';
import StateBoundaryLayer from './StateBoundaryLayer';

const STATE_VIEWPORTS = {
  All: { center: [14.2, 78.8], zoom: 6 },
  Telangana: { center: [17.9, 79.1], zoom: 7.2 },
  'Andhra Pradesh': { center: [16.2, 80.8], zoom: 6.8 },
  Karnataka: { center: [14.6, 75.8], zoom: 6.8 },
  'Tamil Nadu': { center: [11.1, 78.6], zoom: 7.0 },
  Kerala: { center: [10.4, 76.5], zoom: 7.3 }
};

function MapFocusController({ focusState }) {
  const map = useMap();
  useEffect(() => {
    const vp = STATE_VIEWPORTS[focusState] || STATE_VIEWPORTS.All;
    map.flyTo(vp.center, vp.zoom, { duration: 0.85 });
  }, [focusState, map]);
  return null;
}

const RELIEF_SHELTERS = [
  { id: 'sh-ts-1', state: 'Telangana', name: 'GHMC Amberpet Relief Center', capacity: 450, lat: 17.3912, lng: 78.5162 },
  { id: 'sh-ts-2', state: 'Telangana', name: 'Bhadrachalam Govt High School Camp', capacity: 600, lat: 17.6688, lng: 80.8936 },
  { id: 'sh-ap-1', state: 'Andhra Pradesh', name: 'Vijayawada Indira Gandhi Stadium Camp', capacity: 1200, lat: 16.5062, lng: 80.6480 },
  { id: 'sh-ap-2', state: 'Andhra Pradesh', name: 'Visakhapatnam Cyclone Shelter #4', capacity: 800, lat: 17.7110, lng: 83.3100 },
  { id: 'sh-ka-1', state: 'Karnataka', name: 'BBMP Bellandur Community Shelter', capacity: 350, lat: 12.9279, lng: 77.6762 },
  { id: 'sh-ka-2', state: 'Karnataka', name: 'Madikeri District Relief Hub', capacity: 500, lat: 12.4244, lng: 75.7382 },
  { id: 'sh-tn-1', state: 'Tamil Nadu', name: 'Velachery GCC Relief School', capacity: 700, lat: 12.9815, lng: 80.2180 },
  { id: 'sh-kl-1', state: 'Kerala', name: 'Meppadi St. Joseph Relief Camp', capacity: 550, lat: 11.5554, lng: 76.1353 },
  { id: 'sh-kl-2', state: 'Kerala', name: 'Kozhencherry Parish Flood Shelter', capacity: 420, lat: 9.3350, lng: 76.7150 }
];

const shelterIcon = L.divIcon({
  className: 'shelter-leaflet-marker',
  html: `<div style="background:#0284c7;color:#fff;width:22px;height:22px;border-radius:6px;display:flex;align-items:center;justify-content:center;font-size:12px;border:2px solid #fff;box-shadow:0 2px 6px rgba(0,0,0,0.35);">🏕️</div>`,
  iconSize: [22, 22],
  iconAnchor: [11, 11],
  popupAnchor: [0, -11]
});

// Custom high-contrast SVG divIcons for crisp rendering without external CDN image latency
const createPulsingIcon = (color) => {
  return L.divIcon({
    className: 'custom-leaflet-marker',
    html: `
      <div style="position: relative; width: 24px; height: 24px; display: flex; align-items: center; justify-content: center;">
        <div style="position: absolute; width: 24px; height: 24px; border-radius: 50%; background: ${color}; opacity: 0.35; animation: ping 1.5s cubic-bezier(0, 0, 0.2, 1) infinite;"></div>
        <div style="position: relative; width: 14px; height: 14px; border-radius: 50%; background: ${color}; border: 2.5px solid #ffffff; box-shadow: 0 2px 6px rgba(0,0,0,0.3);"></div>
      </div>
    `,
    iconSize: [24, 24],
    iconAnchor: [12, 12],
    popupAnchor: [0, -12]
  });
};

const redPin = createPulsingIcon('#dc2626');
const orangePin = createPulsingIcon('#ea580c');
const yellowPin = createPulsingIcon('#ca8a04');
const greenPin = createPulsingIcon('#16a34a');

const getMarkerIcon = (severity) => {
  if (severity === 'Red') return redPin;
  if (severity === 'Orange') return orangePin;
  if (severity === 'Yellow') return yellowPin;
  return greenPin;
};

const getCircleColor = (severity) => {
  if (severity === 'Red') return '#dc2626';
  if (severity === 'Orange') return '#ea580c';
  if (severity === 'Yellow') return '#ca8a04';
  return '#16a34a';
};

const DistrictLeafletMap = ({ alerts = [], onSelectAlert }) => {
  // Center centered on South India (encompassing TS, AP, TN, Kerala)
  const mapCenter = [14.2, 78.8];
  const [showRadar, setShowRadar] = useState(false);
  const [showShelters, setShowShelters] = useState(true);
  const [showBoundaries, setShowBoundaries] = useState(true);
  const [focusState, setFocusState] = useState('All');
  const [radarUrl, setRadarUrl] = useState(null);

  useEffect(() => {
    if (!showRadar || radarUrl) return;
    fetchRainViewerLatestTileUrl().then((url) => {
      if (url) setRadarUrl(url);
    });
  }, [showRadar, radarUrl]);

  return (
    <div className="glass-card" style={{ height: '540px', width: '100%', borderRadius: '20px', overflow: 'hidden', padding: '0', position: 'relative' }}>
      <style>
        {`
          @keyframes ping {
            75%, 100% {
              transform: scale(2.2);
              opacity: 0;
            }
          }
        `}
      </style>

      {/* Floating Interactive State Fly-To Bar (Top-Left) */}
      <div style={{ position: 'absolute', top: '12px', left: '54px', zIndex: 1000, display: 'flex', gap: '4px', flexWrap: 'wrap', maxWidth: '58%' }}>
        {Object.keys(STATE_VIEWPORTS).map((st) => (
          <button
            key={st}
            onClick={() => setFocusState(st)}
            style={{
              padding: '5px 9px', borderRadius: '7px', fontSize: '11px', fontWeight: 600, cursor: 'pointer',
              border: '1px solid ' + (focusState === st ? '#14532d' : 'rgba(203, 213, 225, 0.9)'),
              background: focusState === st ? '#14532d' : 'rgba(255,255,255,0.94)',
              color: focusState === st ? '#fff' : '#0f172a',
              boxShadow: '0 2px 6px rgba(0,0,0,0.1)'
            }}
          >
            {st === 'All' ? 'All South India' : st}
          </button>
        ))}
      </div>

      {/* Floating Overlay Controls */}
      <div style={{ position: 'absolute', top: '12px', right: '12px', zIndex: 1000, display: 'flex', gap: '6px', flexWrap: 'wrap' }}>
        <button
          onClick={() => setShowBoundaries(v => !v)}
          style={{
            padding: '6px 10px', borderRadius: '8px', fontSize: '11px', fontWeight: 700, cursor: 'pointer',
            border: '1px solid ' + (showBoundaries ? '#14532d' : '#cbd5e1'),
            background: showBoundaries ? '#14532d' : 'rgba(255,255,255,0.94)',
            color: showBoundaries ? '#fff' : '#0f172a',
            boxShadow: '0 2px 6px rgba(0,0,0,0.12)'
          }}
        >
          🗺️ {showBoundaries ? 'State Borders ON' : 'State Borders'}
        </button>
        <button
          onClick={() => setShowRadar(v => !v)}
          style={{
            padding: '6px 10px', borderRadius: '8px', fontSize: '11px', fontWeight: 700, cursor: 'pointer',
            border: '1px solid ' + (showRadar ? '#0284c7' : '#cbd5e1'),
            background: showRadar ? '#0284c7' : 'rgba(255,255,255,0.92)',
            color: showRadar ? '#fff' : '#0f172a',
            boxShadow: '0 2px 6px rgba(0,0,0,0.12)'
          }}
        >
          🌧️ {showRadar ? 'Rain Radar ON' : 'Live Rain Radar'}
        </button>
        <button
          onClick={() => setShowShelters(v => !v)}
          style={{
            padding: '6px 10px', borderRadius: '8px', fontSize: '11px', fontWeight: 700, cursor: 'pointer',
            border: '1px solid ' + (showShelters ? '#1f8a4c' : '#cbd5e1'),
            background: showShelters ? '#1f8a4c' : 'rgba(255,255,255,0.92)',
            color: showShelters ? '#fff' : '#0f172a',
            boxShadow: '0 2px 6px rgba(0,0,0,0.12)'
          }}
        >
          🏕️ {showShelters ? 'Shelters ON' : 'Show Shelters'}
        </button>
      </div>

      <MapContainer
        center={mapCenter}
        zoom={6}
        scrollWheelZoom={false}
        style={{ height: '100%', width: '100%', borderRadius: '20px' }}
      >
        <TileLayer
          attribution='&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a> contributors'
          url="https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png"
          maxZoom={19}
        />

        <MapFocusController focusState={focusState} />

        {showBoundaries && (
          <StateBoundaryLayer
            stateName={focusState}
            color="#14532d"
            weight={focusState === 'All' ? 2.4 : 3.2}
            fillOpacity={focusState === 'All' ? 0.05 : 0.09}
            interactive={true}
          />
        )}

        {showRadar && radarUrl && (
          <TileLayer
            attribution='&copy; <a href="https://www.rainviewer.com/">RainViewer</a>'
            url={radarUrl}
            opacity={0.55}
            zIndex={400}
          />
        )}

        {showShelters && RELIEF_SHELTERS.map((sh) => (
          <Marker key={sh.id} position={[sh.lat, sh.lng]} icon={shelterIcon}>
            <Popup>
              <div style={{ minWidth: '180px', fontFamily: 'system-ui, sans-serif' }}>
                <div style={{ fontSize: '10px', fontWeight: 800, color: '#0284c7', textTransform: 'uppercase' }}>
                  🏕️ Relief Shelter ({sh.state})
                </div>
                <div style={{ fontWeight: 700, fontSize: '13px', color: '#0f172a', margin: '3px 0' }}>
                  {sh.name}
                </div>
                <div style={{ fontSize: '11px', color: '#475569', marginBottom: '6px' }}>
                  Capacity: <strong>{sh.capacity} citizens</strong>
                </div>
                <a
                  href={`https://www.google.com/maps/dir/?api=1&destination=${sh.lat},${sh.lng}`}
                  target="_blank"
                  rel="noreferrer"
                  style={{ display: 'inline-block', fontSize: '11px', fontWeight: 700, color: '#1f8a4c', textDecoration: 'none' }}
                >
                  Open Directions →
                </a>
              </div>
            </Popup>
          </Marker>
        ))}

        {alerts.map((a) => {
          if (!a.latitude || !a.longitude) return null;
          const lat = parseFloat(a.latitude);
          const lng = parseFloat(a.longitude);
          const col = getCircleColor(a.severity);

          return (
            <React.Fragment key={a.id || a.external_id || `${lat}-${lng}`}>
              {/* Radar Circle */}
              <Circle
                center={[lat, lng]}
                radius={(a.radius_km || 30) * 1000}
                pathOptions={{
                  color: col,
                  fillColor: col,
                  fillOpacity: a.severity === 'Red' ? 0.25 : 0.15,
                  weight: 2
                }}
              />

              {/* Pin with animated pulse */}
              <Marker position={[lat, lng]} icon={getMarkerIcon(a.severity)}>
                <Popup>
                  <div style={{ minWidth: '190px', fontFamily: 'system-ui, sans-serif' }}>
                    <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '4px' }}>
                      <span style={{ fontSize: '11px', fontWeight: 800, color: col, textTransform: 'uppercase' }}>
                        {a.severity} ALERT
                      </span>
                      <span style={{ fontSize: '10px', background: '#f1f5f9', padding: '2px 6px', borderRadius: '4px', fontWeight: 600 }}>
                        {a.hazard}
                      </span>
                    </div>

                    <div style={{ fontWeight: 700, fontSize: '13px', color: '#0f172a', marginBottom: '4px' }}>
                      {a.district} ({a.state})
                    </div>

                    <p style={{ fontSize: '11px', color: '#475569', margin: '4px 0 8px 0', lineHeight: 1.3 }}>
                      {a.headline}
                    </p>

                    <button
                      onClick={() => onSelectAlert(a)}
                      style={{
                        width: '100%',
                        background: '#1f8a4c',
                        color: '#ffffff',
                        border: 'none',
                        padding: '6px 10px',
                        borderRadius: '6px',
                        fontSize: '11px',
                        fontWeight: 700,
                        cursor: 'pointer'
                      }}
                    >
                      View Helplines & Advisories →
                    </button>
                  </div>
                </Popup>
              </Marker>
            </React.Fragment>
          );
        })}
      </MapContainer>
    </div>
  );
};

export default DistrictLeafletMap;
