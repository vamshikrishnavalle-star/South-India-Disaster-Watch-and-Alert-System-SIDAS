// client/src/services/liveWeather.js
// Fetches live meteorological telemetry from the free Open-Meteo API (no API key required)

export const STATE_ANCHOR_STATIONS = [
  { state: 'Telangana', city: 'Hyderabad', lat: 17.3850, lon: 78.4867 },
  { state: 'Andhra Pradesh', city: 'Visakhapatnam', lat: 17.6868, lon: 83.2185 },
  { state: 'Karnataka', city: 'Bengaluru', lat: 12.9716, lon: 77.5946 },
  { state: 'Tamil Nadu', city: 'Chennai', lat: 13.0827, lon: 80.2707 },
  { state: 'Kerala', city: 'Pathanamthitta', lat: 9.2648, lon: 76.7870 }
];

export async function fetchLiveRegionalWeather(selectedState = 'All') {
  const stations = selectedState === 'All'
    ? STATE_ANCHOR_STATIONS
    : STATE_ANCHOR_STATIONS.filter(s => s.state === selectedState);

  const targetStations = stations.length > 0 ? stations : STATE_ANCHOR_STATIONS;

  const results = await Promise.all(
    targetStations.map(async (st) => {
      try {
        const url = `https://api.open-meteo.com/v1/forecast?latitude=${st.lat}&longitude=${st.lon}&current=temperature_2m,relative_humidity_2m,precipitation,wind_speed_10m&daily=precipitation_sum,temperature_2m_max,wind_speed_10m_max&past_days=3&forecast_days=1&timezone=Asia%2FKolkata`;
        const res = await fetch(url);
        if (!res.ok) throw new Error(`HTTP ${res.status}`);
        const data = await res.json();

        const dailyPrecip = data.daily?.precipitation_sum || [];
        // past_days=3 + today: indices 0,1,2 are past 3 days, 3 is today
        const rain24h = Number((dailyPrecip[3] ?? data.current?.precipitation ?? 0).toFixed(1));
        const rain72h = Number(
          dailyPrecip.slice(0, 4).reduce((acc, v) => acc + (Number(v) || 0), 0).toFixed(1)
        );

        return {
          ...st,
          live: true,
          temp_c: data.current?.temperature_2m ?? null,
          humidity: data.current?.relative_humidity_2m ?? null,
          wind_kmph: data.current?.wind_speed_10m ?? null,
          rain_24h_mm: rain24h,
          rain_72h_mm: rain72h,
          updatedAt: data.current?.time || new Date().toISOString()
        };
      } catch (err) {
        return {
          ...st,
          live: false,
          error: err.message
        };
      }
    })
  );

  const liveStations = results.filter(r => r.live);
  const avgRain24h = liveStations.length > 0
    ? (liveStations.reduce((sum, r) => sum + r.rain_24h_mm, 0) / liveStations.length).toFixed(1)
    : null;

  return {
    isLive: liveStations.length > 0,
    stations: results,
    avgRain24h,
    fetchedAt: new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })
  };
}

export async function fetchRainViewerLatestTileUrl() {
  try {
    const res = await fetch('https://api.rainviewer.com/public/weather-maps.json');
    if (!res.ok) return null;
    const data = await res.json();
    const past = data?.radar?.past;
    if (!past || past.length === 0) return null;
    const latest = past[past.length - 1];
    return `${data.host}${latest.path}/256/{z}/{x}/{y}/2/1_1.png`;
  } catch {
    return null;
  }
}
