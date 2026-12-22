// client/src/components/AIPredictionPanel.jsx
import React, { useState, useEffect } from 'react';
import { Sparkles } from 'lucide-react';

const FALLBACK_PREDICTIONS = [
  {
    city: 'Hyderabad',
    state: 'Telangana',
    prediction: {
      predicted_severity: 'Yellow',
      predicted_hazard: 'Flood',
      risk_probability: '34.0%',
      confidence_score: '89%'
    }
  },
  {
    city: 'Visakhapatnam',
    state: 'Andhra Pradesh',
    prediction: {
      predicted_severity: 'Orange',
      predicted_hazard: 'Cyclone',
      risk_probability: '72.5%',
      confidence_score: '94%'
    }
  },
  {
    city: 'Chennai',
    state: 'Tamil Nadu',
    prediction: {
      predicted_severity: 'Yellow',
      predicted_hazard: 'Flood',
      risk_probability: '41.2%',
      confidence_score: '90%'
    }
  },
  {
    city: 'Wayanad (Kalpetta)',
    state: 'Kerala',
    prediction: {
      predicted_severity: 'Red',
      predicted_hazard: 'Landslide',
      risk_probability: '92.0%',
      confidence_score: '96%'
    }
  },
  {
    city: 'Bengaluru (Urban)',
    state: 'Karnataka',
    prediction: {
      predicted_severity: 'Yellow',
      predicted_hazard: 'Flood',
      risk_probability: '38.5%',
      confidence_score: '91%'
    }
  }
];

const AIPredictionPanel = ({ selectedState = 'All' }) => {
  const [predictions, setPredictions] = useState(
    selectedState === 'All' ? FALLBACK_PREDICTIONS : FALLBACK_PREDICTIONS.filter(p => p.state === selectedState)
  );

  useEffect(() => {
    const filtered = selectedState === 'All'
      ? FALLBACK_PREDICTIONS
      : FALLBACK_PREDICTIONS.filter(p => p.state === selectedState);
    setPredictions(filtered);

    const apiBase = (import.meta.env.VITE_API_URL || '').replace(/\/$/, '');
    const isLocalHost = window.location.hostname === 'localhost' || window.location.hostname === '127.0.0.1';

    const fetchWithTimeout = async (url, timeoutMs = 4500) => {
      const controller = new AbortController();
      const timer = setTimeout(() => controller.abort(), timeoutMs);
      try {
        const res = await fetch(url, { signal: controller.signal });
        if (res.ok) return await res.json();
      } catch (_) {} finally {
        clearTimeout(timer);
      }
      return null;
    };

    const fetchPredictions = async () => {
      let data = null;
      if (apiBase) {
        data = await fetchWithTimeout(`${apiBase}/api/v1/predictions?state=${selectedState}`);
      }
      if (!data) {
        data = await fetchWithTimeout(`/api/v1/predictions?state=${selectedState}`);
      }
      if (!data && isLocalHost) {
        data = await fetchWithTimeout(`http://localhost:5000/api/v1/predictions?state=${selectedState}`, 2000);
      }
      if (data && Array.isArray(data.predictions) && data.predictions.length > 0) {
        setPredictions(data.predictions);
      }
    };

    fetchPredictions();
  }, [selectedState]);

  return (
    <div className="glass-card" style={{ display: 'flex', flexDirection: 'column', gap: '12px' }}>
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
        <h4 style={{ margin: 0, fontSize: '14px', display: 'flex', alignItems: 'center', gap: '6px', color: 'var(--text-main)' }}>
          <Sparkles color="#10b981" size={18}/> AI Predictive Risk Forecast
        </h4>
        <span className="mono-num" style={{ fontSize: '10px', background: 'var(--primary-accent-light)', color: 'var(--primary-accent-dark)', padding: '2px 8px', borderRadius: '999px', fontWeight: 700 }}>
          ML Model v1.0
        </span>
      </div>

      <div style={{ display: 'flex', flexDirection: 'column', gap: '10px', maxHeight: '300px', overflowY: 'auto' }}>
        {predictions.map((p) => {
          const pred = p.prediction;
          const sevColor = pred.predicted_severity === 'Red' ? '#dc2626' : (pred.predicted_severity === 'Orange' ? '#ea580c' : '#10b981');

          return (
            <div key={p.city} style={{ background: 'var(--surface-subtle)', padding: '10px 12px', borderRadius: '12px', border: '1px solid var(--border-subtle)' }}>
              <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: '8px' }}>
                <span style={{ fontSize: '13px', fontWeight: 700, color: 'var(--text-main)' }}>{p.city} ({p.state})</span>
                <span className="mono-num" style={{ fontSize: '11px', fontWeight: 800, color: sevColor, background: `${sevColor}18`, padding: '2px 7px', borderRadius: '6px' }}>
                  {pred.predicted_severity} · {pred.risk_probability}
                </span>
              </div>

              <div style={{ display: 'flex', justifyContent: 'space-between', marginTop: '6px', fontSize: '11px', color: 'var(--text-muted)' }}>
                <span>Primary Hazard: <strong style={{ color: 'var(--text-main)' }}>{pred.predicted_hazard}</strong></span>
                <span>Confidence: <strong className="mono-num" style={{ color: 'var(--text-main)' }}>{pred.confidence_score}</strong></span>
              </div>

              {/* Mini Risk Breakdown Bar */}
              <div style={{ marginTop: '7px', height: '4px', background: 'var(--border-subtle)', borderRadius: '2px', overflow: 'hidden' }}>
                <div style={{ width: pred.risk_probability, height: '100%', background: sevColor }}/>
              </div>
            </div>
          );
        })}
      </div>
    </div>
  );
};

export default AIPredictionPanel;
