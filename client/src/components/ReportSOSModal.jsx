import React, { useState, useEffect } from 'react';
import { X, AlertCircle, MapPin } from 'lucide-react';

const ReportSOSModal = ({ isOpen, onClose, selectedState, onSubmitted }) => {
  const [formData, setFormData] = useState({
    reporter_name: '',
    phone_number: '',
    state: selectedState !== 'All' ? selectedState : 'Telangana',
    district: '',
    incident_type: 'Flood Inundation',
    description: '',
    latitude: '',
    longitude: ''
  });
  const [locating, setLocating] = useState(false);
  const [submitting, setSubmitting] = useState(false);

  useEffect(() => {
    if (selectedState && selectedState !== 'All') {
      setFormData(prev => ({ ...prev, state: selectedState }));
    }
  }, [selectedState]);

  if (!isOpen) return null;

  const attachGps = () => {
    if (!navigator.geolocation) {
      alert('Geolocation is not supported by your browser.');
      return;
    }
    setLocating(true);
    navigator.geolocation.getCurrentPosition(
      (pos) => {
        setFormData(prev => ({
          ...prev,
          latitude: pos.coords.latitude.toFixed(5),
          longitude: pos.coords.longitude.toFixed(5)
        }));
        setLocating(false);
      },
      () => {
        setLocating(false);
        alert('Unable to retrieve GPS coordinates. You can still submit without them.');
      },
      { timeout: 6000 }
    );
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    setSubmitting(true);
    const apiBase = (import.meta.env.VITE_API_URL || '').replace(/\/$/, '');
    const url = apiBase ? `${apiBase}/api/v1/reports` : '/api/v1/reports';

    try {
      let res = await fetch(url, {
        method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(formData)
      }).catch(() => null);

      if (!res || !res.ok) {
        res = await fetch('http://localhost:5000/api/v1/reports', {
          method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(formData)
        });
      }
      if (onSubmitted) onSubmitted(formData);
      alert('SOS Transmitted to Emergency Ops.');
    } catch (err) {
      alert('Failed to submit SOS report: ' + err.message);
    } finally {
      setSubmitting(false);
    }
    onClose();
  };

  return (
    <div style={{ position: 'fixed', inset: 0, background: 'rgba(15,23,42,0.6)', backdropFilter: 'blur(8px)', zIndex: 2000, display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
      <div style={{ background: '#ffffff', width: '460px', maxWidth: '94vw', borderRadius: '20px', padding: '24px', boxShadow: '0 20px 40px rgba(0,0,0,0.25)' }}>
        <div style={{ display: 'flex', justifyContent: 'space-between', marginBottom: '16px' }}>
          <h3 style={{ margin: 0, display: 'flex', gap: '8px', alignItems: 'center' }}><AlertCircle color="#dc2626"/> Submit SOS Incident</h3>
          <button onClick={onClose} style={{ background: 'none', border: 'none', cursor: 'pointer' }}><X size={20}/></button>
        </div>
        <form onSubmit={handleSubmit} style={{ display: 'flex', flexDirection: 'column', gap: '10px' }}>
          <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '8px' }}>
            <input required placeholder="Your Name" value={formData.reporter_name} onChange={e => setFormData({...formData, reporter_name: e.target.value})} style={{ padding: '8px', borderRadius: '8px', border: '1px solid #cbd5e1' }}/>
            <input placeholder="Phone (Optional)" value={formData.phone_number} onChange={e => setFormData({...formData, phone_number: e.target.value})} style={{ padding: '8px', borderRadius: '8px', border: '1px solid #cbd5e1' }}/>
          </div>
          <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '8px' }}>
            <select value={formData.state} onChange={e => setFormData({...formData, state: e.target.value})} style={{ padding: '8px', borderRadius: '8px', border: '1px solid #cbd5e1', fontWeight: 600 }}>
              <option value="Telangana">Telangana</option>
              <option value="Andhra Pradesh">Andhra Pradesh</option>
              <option value="Karnataka">Karnataka</option>
              <option value="Tamil Nadu">Tamil Nadu</option>
              <option value="Kerala">Kerala</option>
            </select>
            <input required placeholder="District / Locality" value={formData.district} onChange={e => setFormData({...formData, district: e.target.value})} style={{ padding: '8px', borderRadius: '8px', border: '1px solid #cbd5e1' }}/>
          </div>
          <select value={formData.incident_type} onChange={e => setFormData({...formData, incident_type: e.target.value})} style={{ padding: '8px', borderRadius: '8px', border: '1px solid #cbd5e1', fontWeight: 600 }}>
            <option value="Flood Inundation">Flood Inundation / Evacuation</option>
            <option value="Landslide / Slope Failure">Landslide / Slope Failure</option>
            <option value="Cyclone / Gale Damage">Cyclone / Gale Damage</option>
            <option value="Medical / Rations Emergency">Medical / Rations Emergency</option>
            <option value="Heatwave Distress">Heatwave Distress</option>
          </select>
          <textarea required rows={3} placeholder="Describe situation, number of people stranded, landmarks..." value={formData.description} onChange={e => setFormData({...formData, description: e.target.value})} style={{ padding: '8px', borderRadius: '8px', border: '1px solid #cbd5e1' }}/>
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: '8px' }}>
            <button type="button" onClick={attachGps} style={{ display: 'flex', alignItems: 'center', gap: '5px', padding: '7px 10px', borderRadius: '8px', border: '1px solid #cbd5e1', background: '#f8fafc', fontSize: '12px', fontWeight: 600, cursor: 'pointer' }}>
              <MapPin size={14} color="#0284c7" /> {locating ? 'Locating...' : 'Attach My GPS Location'}
            </button>
            {formData.latitude && (
              <span style={{ fontSize: '11px', color: '#15803d', fontWeight: 700 }}>
                {formData.latitude}, {formData.longitude}
              </span>
            )}
          </div>
          <button type="submit" disabled={submitting} style={{ background: '#dc2626', color: '#fff', padding: '10px', borderRadius: '8px', border: 'none', fontWeight: 'bold', cursor: 'pointer' }}>
            {submitting ? 'Transmitting...' : 'Transmit Emergency SOS'}
          </button>
        </form>
      </div>
    </div>
  );
};

export default ReportSOSModal;
