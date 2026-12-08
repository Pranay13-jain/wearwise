# 🧥 WearWise: plan your day, dress for outside

**Problem:** When you're inside a house or PG, you can't tell how hot or cold it is outside, or how bad the air is. You only find out once you've stepped out: *"Oh, I should have worn a jacket"*, *"It's so hot, why did I bring this?"*, *"The AQI is terrible and I have no mask."*

![WearWise screenshot](screenshot.png)

**Solution:** WearWise checks the live weather and air quality (AQI) **at every place you're going, at the time you'll be there**, and tells you what to wear and what to carry.

## Features
- 📍 **Outside right now:** set where you're staying (or use GPS) and see temperature, feels-like, rain chance, UV, wind and AQI, plus a one-line "stepping out now?" verdict.
- 🗓️ **Day planner:** add each stop (place, time, occasion, how you'll travel).
- 👕 **Outfit by occasion + weather:** college, office, interview, party, date, wedding/festival, temple, gym, shopping, outdoor trip, hospital.
- 😷 **Mask advice from AQI:** no mask / optional / mask / N95 / stay in. Stricter if you're walking or on a two-wheeler.
- ☔ **Smart carry list:** umbrella or raincoat, sunscreen, sunglasses, cap, water, extra layer if the temperature drops later in the day, plus occasion items (ID card, resume copies…).
- 💾 Plan is saved on your device.

## Tech stack
| Layer | Tech |
|---|---|
| Frontend | HTML, CSS, vanilla JavaScript |
| Backend | Node.js + Express (API proxy, caching, `/api/plan`) |
| Data | [Open-Meteo](https://open-meteo.com) Forecast, Air Quality and Geocoding APIs (free, no API key) |

The frontend works on its own (just open `public/index.html`). When it's served by the backend, it detects `/api/health` and routes all data through the server.

## Run it
```bash
npm install
npm start
# open http://localhost:3000
```
Or, frontend only: open `public/index.html` in a browser.

## API (backend)
| Method | Route | What it does |
|---|---|---|
| GET | `/api/health` | Health check |
| GET | `/api/geocode?q=Bengaluru` | Place search |
| GET | `/api/conditions?lat=..&lon=..` | Hourly weather + AQI for 2 days (cached 10 min) |
| POST | `/api/plan` | Body `{ "stops": [{ "label", "lat", "lon", "day": 0, "time": "09:00", "occasion": "college", "commute": "bike" }] }` → outfit, mask, carry list per stop |

## Project structure
```
public/
  index.html   UI
  style.css    Styles
  rules.js     Recommendation engine (shared by browser and server)
  app.js       Frontend logic
server.js      Express backend
```

## How the recommendations work
- **Clothing** uses the *feels-like* temperature: <10° heavy jacket · 10–16° jacket · 16–22° light layer · 22–28° normal · 28–34° light cotton · 34°+ very light + cap.
- **Mask** uses US AQI: ≤50 none · 51–100 only if commuting in the open · 101–150 mask · 151–200 N95 · 201+ N95 and limit time outside.
- **Rain** ≥40% → umbrella (raincoat if ≥70% or on a two-wheeler). **UV** ≥6 → sunscreen + sunglasses.

## Roadmap (by Friday)
- User accounts and saved plans in a database
- Morning notification: "Leaving at 9? Take a jacket and a mask."
- Indian CPCB AQI scale alongside US AQI
- Wardrobe: suggest from clothes you actually own
- Android app using the same `/api/plan` endpoint

## Team
_Add team name and members here._
