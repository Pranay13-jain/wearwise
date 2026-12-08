/*
 * WearWise backend (Node 18+, Express).
 * - Serves the frontend from /public
 * - Proxies Open-Meteo weather + air quality with a 10-minute cache
 * - POST /api/plan returns recommendations for a list of stops (usable by a future Android app)
 */
const express = require('express');
const path = require('path');
const R = require('./public/rules.js');

const app = express();
const PORT = process.env.PORT || 3000;
const HOURLY = 'temperature_2m,apparent_temperature,relative_humidity_2m,precipitation_probability,uv_index,wind_speed_10m,weather_code,is_day';
const cache = new Map();
const TTL = 10 * 60 * 1000;

app.use(express.json());
app.use(express.static(path.join(__dirname, 'public')));

async function getJSON(url) {
  const r = await fetch(url);
  if (!r.ok) throw new Error(`Upstream ${r.status}`);
  return r.json();
}

async function conditions(lat, lon) {
  const key = `${Number(lat).toFixed(2)},${Number(lon).toFixed(2)}`;
  const hit = cache.get(key);
  if (hit && Date.now() - hit.at < TTL) return hit.data;
  const [forecast, air] = await Promise.all([
    getJSON(`https://api.open-meteo.com/v1/forecast?latitude=${lat}&longitude=${lon}&hourly=${HOURLY}&current=temperature_2m&timezone=auto&forecast_days=2`),
    getJSON(`https://air-quality-api.open-meteo.com/v1/air-quality?latitude=${lat}&longitude=${lon}&hourly=us_aqi,pm2_5&timezone=auto&forecast_days=2`).catch(() => null),
  ]);
  const data = { forecast, air };
  cache.set(key, { at: Date.now(), data });
  return data;
}

function validCoords(lat, lon) {
  return Number.isFinite(+lat) && Number.isFinite(+lon) && Math.abs(lat) <= 90 && Math.abs(lon) <= 180;
}

app.get('/api/health', (req, res) => res.json({ ok: true, service: 'wearwise' }));

app.get('/api/geocode', async (req, res) => {
  const q = String(req.query.q || '').trim();
  if (!q) return res.status(400).json({ error: 'q is required' });
  try {
    res.json(await getJSON(`https://geocoding-api.open-meteo.com/v1/search?name=${encodeURIComponent(q)}&count=5&language=en&format=json`));
  } catch (e) { res.status(502).json({ error: e.message }); }
});

app.get('/api/conditions', async (req, res) => {
  const { lat, lon } = req.query;
  if (!validCoords(lat, lon)) return res.status(400).json({ error: 'valid lat and lon are required' });
  try { res.json(await conditions(lat, lon)); }
  catch (e) { res.status(502).json({ error: e.message }); }
});

// Body: { stops: [{ label, lat, lon, day: 0|1, time: "HH:MM", occasion, commute }] }
app.post('/api/plan', async (req, res) => {
  const stops = Array.isArray(req.body?.stops) ? req.body.stops : [];
  if (!stops.length) return res.status(400).json({ error: 'stops[] is required' });
  try {
    const results = await Promise.all(stops.map(async (s) => {
      if (!validCoords(s.lat, s.lon) || !/^\d{2}:\d{2}$/.test(s.time || '')) return { ...s, error: 'invalid stop' };
      const { forecast, air } = await conditions(s.lat, s.lon);
      const date = forecast.hourly.time[(s.day || 0) * 24].slice(0, 10);
      const hour = R.pickHour(forecast, air, `${date}T${s.time.slice(0, 2)}:00`);
      if (!hour) return { ...s, error: 'no forecast for that time' };
      return { ...s, conditions: hour, recommendation: R.recommend(hour, s.occasion, s.commute) };
    }));
    const carry = [...new Set(results.flatMap((r) => r.recommendation?.carry || []))];
    res.json({ stops: results, carry });
  } catch (e) { res.status(502).json({ error: e.message }); }
});

app.listen(PORT, () => console.log(`WearWise running at http://localhost:${PORT}`));
