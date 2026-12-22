const express = require('express');
const router = express.Router();
const { getSupabaseClient } = require('../services/supabaseClient');

router.post('/subscribe', async (req, res) => {
  const { channel, endpoint_or_chatid, subscribed_states, min_severity, preferred_language } = req.body || {};
  if (!endpoint_or_chatid) {
    return res.status(400).json({ success: false, error: 'endpoint_or_chatid is required.' });
  }
  const supabase = getSupabaseClient();
  if (!supabase) return res.status(503).json({ success: false, error: 'Database not configured.' });
  try {
    const { error } = await supabase.from('subscriptions').upsert({
      channel: channel || 'WebPush', endpoint_or_chatid,
      subscribed_states: subscribed_states || ['Telangana', 'Andhra Pradesh', 'Tamil Nadu', 'Kerala'],
      min_severity: min_severity || 'Orange', preferred_language: preferred_language || 'en'
    }, { onConflict: 'endpoint_or_chatid' });

    if (error) throw error;
    res.status(201).json({ success: true, message: "Subscribed." });
  } catch (err) {
    res.status(500).json({ success: false, error: err.message });
  }
});

module.exports = router;
