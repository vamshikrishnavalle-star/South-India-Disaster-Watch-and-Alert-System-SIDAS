// client/src/components/WhatIfSimulator.jsx
import React, { useState, useMemo } from 'react';
import { Sliders, AlertTriangle, ShieldCheck, RotateCcw } from 'lucide-react';

const STATE_SIM_CONFIGS = {
  Telangana: {
    label: 'Telangana (Godavari & Musi Basin)',
    defaults: { rain24h: 45, rain72h: 110, inflow: 220, tempMax: 34, windSpeed: 22 },
    primaryLabel: 'Upstream Inflow (k Cusecs)',
    primaryMax: 1200,
    primaryStep: 10,
    evaluate: ({ rain24h, rain72h, inflow, tempMax }) => {
      if (inflow > 800 || (rain72h > 200 && inflow > 500)) {
        return { severity: 'Red', hazard: 'Riverine Flood (Godavari / Bhadrachalam)', score: 94, note: 'Exceeds 53 ft 3rd Danger threshold at Bhadrachalam.' };
      }
      if (rain24h > 140) {
        return { severity: 'Red', hazard: 'Urban Flash Flood (Musi / GHMC)', score: 91, note: 'Extreme 24h urban cloudburst threshold exceeded.' };
      }
      if (tempMax > 44) {
        return { severity: 'Red', hazard: 'Severe Heatwave (Ramagundam / Nalgonda)', score: 88, note: 'Dangerous thermal stress (>44°C).' };
      }
      if (rain24h > 100 || inflow > 450 || tempMax > 41.5) {
        return { severity: 'Orange', hazard: tempMax > 41.5 ? 'Heatwave Advisory' : 'Flood Watch', score: 68, note: 'Elevated hydro-meteorological watch active.' };
      }
      if (rain24h > 50 || inflow > 300) {
        return { severity: 'Yellow', hazard: 'Localized Inundation', score: 42, note: 'Monitor low-lying drainage & Musi tributaries.' };
      }
      return { severity: 'Green', hazard: 'Normal Conditions', score: 12, note: 'Within safe operational bounds.' };
    }
  },
  'Andhra Pradesh': {
    label: 'Andhra Pradesh (Delta Barrages & Coast)',
    defaults: { rain24h: 40, rain72h: 95, inflow: 2.5, tempMax: 33, windSpeed: 42 },
    primaryLabel: 'Barrage Discharge (Lakh Cusecs)',
    primaryMax: 25,
    primaryStep: 0.5,
    evaluate: ({ rain24h, inflow, windSpeed }) => {
      if (inflow >= 11.8 || windSpeed >= 85) {
        return { severity: 'Red', hazard: windSpeed >= 85 ? 'Severe Cyclonic Storm' : 'Major Delta Flood (Dowleswaram / Prakasam)', score: 95, note: 'Major barrage release / cyclonic landfall criteria met.' };
      }
      if (inflow >= 5.69 || windSpeed >= 65 || rain24h > 120) {
        return { severity: 'Orange', hazard: windSpeed >= 65 ? 'Deep Depression / Gale Winds' : '2nd Warning Barrage Flood', score: 74, note: 'Alert coastal & delta mandals.' };
      }
      if (inflow >= 3.97 || windSpeed >= 50 || rain24h > 65) {
        return { severity: 'Yellow', hazard: '1st Warning / Coastal Squall', score: 46, note: 'Advisory for fishermen and riverine islands.' };
      }
      return { severity: 'Green', hazard: 'Normal Conditions', score: 14, note: 'Barrage levels and sea state normal.' };
    }
  },
  Karnataka: {
    label: 'Karnataka (KRS / Almatti & Kodagu Ghats)',
    defaults: { rain24h: 55, rain72h: 130, inflow: 75, tempMax: 28, windSpeed: 24 },
    primaryLabel: 'Reservoir Inflow (k Cusecs)',
    primaryMax: 600,
    primaryStep: 10,
    evaluate: ({ rain24h, rain72h, inflow }) => {
      if (rain72h > 200 || rain24h > 140) {
        return { severity: 'Red', hazard: 'Western Ghats Landslide / Ghat Surge (Kodagu)', score: 93, note: 'Soil saturation critical for Kodagu & Charmadi slopes.' };
      }
      if (inflow >= 350) {
        return { severity: 'Red', hazard: 'Upper Krishna Mega Inflow (Almatti)', score: 90, note: 'Danger discharge threshold (>3.5 Lakh Cusecs).' };
      }
      if (inflow >= 120 || rain24h > 100) {
        return { severity: 'Orange', hazard: 'Cauvery / Urban Valley Flood (KRS / BBMP)', score: 70, note: 'Crest gate releases & underpass waterlogging likely.' };
      }
      if (inflow >= 80 || rain24h > 65) {
        return { severity: 'Yellow', hazard: 'Reservoir Watch / Urban Runoff', score: 44, note: 'Monitor BBMP underpasses and Cauvery banks.' };
      }
      return { severity: 'Green', hazard: 'Normal Conditions', score: 15, note: 'Reservoir inflows within normal storage.' };
    }
  },
  'Tamil Nadu': {
    label: 'Tamil Nadu (Chembarambakkam / Mettur & NEM)',
    defaults: { rain24h: 48, rain72h: 120, inflow: 8, tempMax: 32, windSpeed: 38 },
    primaryLabel: 'Reservoir Release (k Cusecs)',
    primaryMax: 200,
    primaryStep: 2,
    evaluate: ({ rain24h, rain72h, inflow, windSpeed }) => {
      if (rain24h >= 250 || inflow >= 150 || windSpeed >= 85) {
        return { severity: 'Red', hazard: 'Extreme Cloudburst / Dam Surge', score: 96, note: 'Critical Adyar / Cauvery / Southern Delta emergency.' };
      }
      if (inflow >= 20 || rain24h >= 120 || windSpeed >= 55) {
        return { severity: 'Orange', hazard: 'Adyar Release / Cyclonic Squall', score: 73, note: 'Chembarambakkam >20k cusecs or heavy NEM spell.' };
      }
      if (inflow >= 8 || rain72h > 150 || rain24h >= 65) {
        return { severity: 'Yellow', hazard: 'Northeast Monsoon Advisory', score: 45, note: 'Monitor Chennai subways & coastal drainage.' };
      }
      return { severity: 'Green', hazard: 'Normal Conditions', score: 13, note: 'Normal NEM conditions.' };
    }
  },
  Kerala: {
    label: 'Kerala (CWC Kozhencherry & Pala Basins)',
    defaults: { rain24h: 52, rain72h: 135, inflow: 40, tempMax: 29, windSpeed: 25 },
    primaryLabel: 'Antecedent Soil Saturation (%)',
    primaryMax: 100,
    primaryStep: 2,
    evaluate: ({ rain24h, rain72h, inflow }) => {
      // Uses empirical clipping bounds from configs/whatif_bounds.json (138.1 - 152.6 mm)
      const clippedRain = Math.min(rain24h, 152.6);
      const composite = (clippedRain / 152.6) * 45 + (Math.min(rain72h, 350) / 350) * 35 + (inflow / 100) * 20;
      const score = Math.min(98, Math.round(composite));
      if (score >= 78 || rain24h >= 138.1) {
        return { severity: 'Red', hazard: 'CWC Danger Level Exceedance (Pamba / Meenachil)', score, note: 'Approaches historical Kallooppara / Kozhencherry danger threshold.' };
      }
      if (score >= 58) {
        return { severity: 'Orange', hazard: 'CWC Warning Level Watch', score, note: 'High antecedent saturation; hillside & river alert.' };
      }
      if (score >= 38) {
        return { severity: 'Yellow', hazard: 'Monsoon Runoff Advisory', score, note: 'Elevated basin moisture.' };
      }
      return { severity: 'Green', hazard: 'Normal Basin Flow', score, note: 'River levels below CWC warning mark.' };
    }
  }
};

const SEVERITY_COLORS = {
  Red: { bg: '#fef2f2', border: '#fecaca', text: '#dc2626', badge: '#dc2626' },
  Orange: { bg: '#fff7ed', border: '#fed7aa', text: '#ea580c', badge: '#ea580c' },
  Yellow: { bg: '#fefce8', border: '#fef08a', text: '#ca8a04', badge: '#ca8a04' },
  Green: { bg: '#f0fdf4', border: '#bbf7d0', text: '#16a34a', badge: '#16a34a' }
};

export default function WhatIfSimulator() {
  const [simState, setSimState] = useState('Kerala');
  const cfg = STATE_SIM_CONFIGS[simState];
  const [inputs, setInputs] = useState(cfg.defaults);

  const handleStateChange = (newState) => {
    setSimState(newState);
    setInputs(STATE_SIM_CONFIGS[newState].defaults);
  };

  const result = useMemo(() => cfg.evaluate(inputs), [cfg, inputs]);
  const palette = SEVERITY_COLORS[result.severity];

  return (
    <div style={{
      background: '#ffffff',
      borderRadius: '16px',
      padding: '24px',
      border: '1px solid #e2e8f0',
      boxShadow: '0 4px 12px rgba(0,0,0,0.03)'
    }}>
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: '12px', marginBottom: '18px' }}>
        <div>
          <h3 style={{ margin: 0, fontSize: '18px', fontWeight: 800, color: '#0f172a', display: 'flex', alignItems: 'center', gap: '8px' }}>
            <Sliders size={20} color="#1f8a4c" /> Interactive "What-If" Risk Simulator
          </h3>
          <p style={{ margin: '4px 0 0 0', fontSize: '12px', color: '#64748b' }}>
            Adjust rainfall, reservoir/barrage discharge, wind, and heat parameters to simulate state ML risk thresholds in real time.
          </p>
        </div>

        <div style={{ display: 'flex', gap: '8px', alignItems: 'center', flexWrap: 'wrap' }}>
          <select
            value={simState}
            onChange={(e) => handleStateChange(e.target.value)}
            style={{ padding: '8px 12px', borderRadius: '10px', border: '1px solid #cbd5e1', fontWeight: 700, fontSize: '13px', background: '#f8fafc' }}
          >
            {Object.keys(STATE_SIM_CONFIGS).map((st) => (
              <option key={st} value={st}>{STATE_SIM_CONFIGS[st].label}</option>
            ))}
          </select>
          <button
            onClick={() => setInputs(cfg.defaults)}
            style={{
              display: 'flex', alignItems: 'center', gap: '5px', padding: '8px 12px',
              borderRadius: '10px', border: '1px solid #e2e8f0', background: '#fff',
              cursor: 'pointer', fontSize: '12px', fontWeight: 600, color: '#475569'
            }}
          >
            <RotateCcw size={14} /> Reset
          </button>
        </div>
      </div>

      <div style={{ display: 'grid', gridTemplateColumns: '1.3fr 1fr', gap: '24px', alignItems: 'center' }}>
        {/* Sliders */}
        <div style={{ display: 'flex', flexDirection: 'column', gap: '14px' }}>
          <div>
            <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: '12px', fontWeight: 700, marginBottom: '4px' }}>
              <span>24h Rainfall (mm)</span>
              <span style={{ color: '#0369a1' }}>{inputs.rain24h} mm</span>
            </div>
            <input type="range" min="0" max="260" step="2" value={inputs.rain24h}
              onChange={(e) => setInputs({ ...inputs, rain24h: Number(e.target.value) })}
              style={{ width: '100%', accentColor: '#1f8a4c' }} />
          </div>

          <div>
            <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: '12px', fontWeight: 700, marginBottom: '4px' }}>
              <span>72h Cumulative Rainfall (mm)</span>
              <span style={{ color: '#0369a1' }}>{inputs.rain72h} mm</span>
            </div>
            <input type="range" min="0" max="450" step="5" value={inputs.rain72h}
              onChange={(e) => setInputs({ ...inputs, rain72h: Number(e.target.value) })}
              style={{ width: '100%', accentColor: '#1f8a4c' }} />
          </div>

          <div>
            <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: '12px', fontWeight: 700, marginBottom: '4px' }}>
              <span>{cfg.primaryLabel}</span>
              <span style={{ color: '#6d28d9' }}>{inputs.inflow}</span>
            </div>
            <input type="range" min="0" max={cfg.primaryMax} step={cfg.primaryStep} value={inputs.inflow}
              onChange={(e) => setInputs({ ...inputs, inflow: Number(e.target.value) })}
              style={{ width: '100%', accentColor: '#6d28d9' }} />
          </div>

          <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '12px' }}>
            <div>
              <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: '12px', fontWeight: 700, marginBottom: '4px' }}>
                <span>Wind Speed (km/h)</span>
                <span style={{ color: '#ea580c' }}>{inputs.windSpeed} km/h</span>
              </div>
              <input type="range" min="0" max="140" step="2" value={inputs.windSpeed}
                onChange={(e) => setInputs({ ...inputs, windSpeed: Number(e.target.value) })}
                style={{ width: '100%', accentColor: '#ea580c' }} />
            </div>

            <div>
              <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: '12px', fontWeight: 700, marginBottom: '4px' }}>
                <span>Max Temp (°C)</span>
                <span style={{ color: '#dc2626' }}>{inputs.tempMax} °C</span>
              </div>
              <input type="range" min="20" max="49" step="0.5" value={inputs.tempMax}
                onChange={(e) => setInputs({ ...inputs, tempMax: Number(e.target.value) })}
                style={{ width: '100%', accentColor: '#dc2626' }} />
            </div>
          </div>
        </div>

        {/* Simulated Output Card */}
        <div style={{
          background: palette.bg,
          border: `2px solid ${palette.border}`,
          borderRadius: '14px',
          padding: '20px',
          display: 'flex',
          flexDirection: 'column',
          gap: '10px'
        }}>
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
            <span style={{ fontSize: '11px', fontWeight: 800, textTransform: 'uppercase', color: palette.text, display: 'flex', alignItems: 'center', gap: '6px' }}>
              {result.severity === 'Green' ? <ShieldCheck size={16} /> : <AlertTriangle size={16} />}
              Simulated Alert Level
            </span>
            <span style={{ background: palette.badge, color: '#fff', padding: '4px 12px', borderRadius: '20px', fontSize: '12px', fontWeight: 800 }}>
              {result.severity.toUpperCase()}
            </span>
          </div>

          <div style={{ fontSize: '36px', fontWeight: 900, color: palette.text, lineHeight: 1.1 }}>
            {result.score}% <span style={{ fontSize: '13px', fontWeight: 600, color: '#475569' }}>Risk Index</span>
          </div>

          <div style={{ fontSize: '14px', fontWeight: 800, color: '#0f172a' }}>
            {result.hazard}
          </div>

          <p style={{ margin: 0, fontSize: '12px', color: '#475569', lineHeight: 1.4 }}>
            {result.note}
          </p>
        </div>
      </div>
    </div>
  );
}
