const express = require('express');
const router = express.Router();
const { sosReportLimiter } = require('../middleware/security');
const { getSupabaseClient } = require('../services/supabaseClient');

router.get('/reports', async (req, res) => {
  const { state } = req.query;
  const supabase = getSupabaseClient();
  if (!supabase) {
    return res.status(503).json({ success: false, error: 'Database not configured.' });
  }
  try {
    let q = supabase
      .from('reports')
      .select('id, reporter_name, state, district, type, description, status, created_at')
      .order('created_at', { ascending: false })
      .limit(25);
    if (state && state !== 'All') q = q.eq('state', state);
    const { data, error } = await q;
    if (error) throw error;
    res.json({ success: true, reports: data });
  } catch (err) {
    res.status(500).json({ success: false, error: err.message });
  }
});

router.post('/reports', sosReportLimiter, async (req, res) => {
  const { reporter_name, phone_number, state, district, incident_type, description, latitude, longitude } = req.body || {};

  if (!state || !district || !description) {
    return res.status(400).json({ success: false, error: 'state, district, and description are required.' });
  }

  let parsedLat = null;
  let parsedLon = null;
  if (latitude !== undefined && latitude !== null && latitude !== '') {
    parsedLat = Number(latitude);
    if (!Number.isFinite(parsedLat) || parsedLat < -90 || parsedLat > 90) {
      return res.status(400).json({ success: false, error: 'Invalid latitude value.' });
    }
  }
  if (longitude !== undefined && longitude !== null && longitude !== '') {
    parsedLon = Number(longitude);
    if (!Number.isFinite(parsedLon) || parsedLon < -180 || parsedLon > 180) {
      return res.status(400).json({ success: false, error: 'Invalid longitude value.' });
    }
  }

  const supabase = getSupabaseClient();
  if (!supabase) {
    return res.status(503).json({ success: false, error: 'Database not configured.' });
  }

  try {
    const { data, error } = await supabase.from('reports').insert([{
      reporter_name: reporter_name || 'Anonymous',
      phone_number: phone_number || null,
      state: String(state).trim(),
      district: String(district).trim(),
      type: incident_type || 'General SOS',
      description: String(description).trim(),
      latitude: parsedLat,
      longitude: parsedLon
    }]).select('id');

    if (error) throw error;
    res.status(201).json({ success: true, message: 'SOS logged.', id: data[0].id });
  } catch (err) {
    res.status(500).json({ success: false, error: err.message });
  }
});

module.exports = router;
