# Kerala River Basin Flood Risk Early Warning System
## Comprehensive Technical Project Document & Architecture Specification

**System Version:** 2.0.0  
**Model Version:** `v2.0-single_score_on_warning` (`models/scorer_v2.json`)  
**Hydrological Basins:** Pamba River Basin (Pathanamthitta) & Meenachil River Basin (Kottayam)  
**Primary Stack:** Python 3.11, FastAPI, Streamlit, PyDeck, NumPy, Pandas, SQLite, APScheduler, Pytest  
**Deployment:** Dual Render Web Services (FastAPI Backend + Streamlit Frontend)  

---

## 1. Executive Summary & Problem Statement

Flooding in the Western Ghats river basins of Kerala poses critical threats to life, agriculture, and civil infrastructure. Traditional hydrological warning systems often suffer from either coarse regional precipitation warnings without local river gauge calibration or complex hydraulic models that cannot run in real-time edge environments.

This project implements an **operational, empirically validated AI-powered river basin flood risk early warning system** for Kerala. The system processes daily hydrometeorological observations (multi-scale antecedent precipitation sums and multi-layer soil moisture) and predicts whether downstream Central Water Commission (CWC) river gauges will breach designated **Warning Level** or **Danger Level** thresholds.

### Core Architectural Principles
1. **Strict Temporal Causality:** Predictions at Day 0 use hydrometeorological features strictly through yesterday ($t-1$), ensuring zero lookahead leakage.
2. **Pure JSON Inference:** The model is fully serialized into a zero-dependency JSON artifact (`models/scorer_v2.json`), eliminating pickling risks and enabling fast, auditable evaluation in pure Python/NumPy.
3. **Rigorous Empirical Governance:** Zero unvalidated claims. Monitored zones without sufficient hydrological gauge records (e.g., Wayanad, Idukki) are restricted to weather-only display and never output a flood risk score. Kottayam includes an automated provisional low-sample disclaimer.
4. **Complete Dual-Service Deployment:** The system is structured for deployment on Render as two decoupled Web Services: a resilient FastAPI backend and a Streamlit operational dashboard.

---

## 2. End-to-End System Architecture

```mermaid
flowchart TD
    subgraph Data Sources
        CWC[CWC WRIS Telemetry Gauges\nKallooppara & Kidangoor] -->|Historical Water Levels| DL[Data Ingestion Pipeline\nscripts/download_v3_resumable.py]
        OM[Open-Meteo ERA5 / Forecast API] -->|Daily Rain & Soil Moisture| DL
    end

    subgraph Feature Engineering & Training
        DL --> DS[Dataset Assembly & Labelling\nscripts/build_labels.py\n2000-2024, 12,129 rows]
        DS --> TRAIN[Model Training 2000-2018\nClippedLogisticRegression\nscripts/train_and_evaluate.py]
        TRAIN --> EXP[Scorer Export\nscripts/export_scorer.py]
        EXP --> JSON_ART[(models/scorer_v2.json)]
    end

    subgraph FastAPI Backend Service
        JSON_ART --> INF[Inference Engine\nsrc/models/inference.py]
        OM_LIVE[Open-Meteo Live API] -->|past_days=92| INF
        INF --> API[FastAPI Application\nsrc/api/main.py]
        API --> SQLITE[(SQLite predictions_log.db)]
    end

    subgraph Operational Frontend
        API -->|REST API / JSON| DASH[Streamlit Dashboard\nsrc/dashboard/app.py]
    end
```

---

## 3. Phase-by-Phase Technical Implementation

### Phase 1: Ingestion & Hydro-Meteorological Telemetry
- **Hydrological Ground Truth:** Daily water levels sourced from Central Water Commission (CWC) telemetry stations:
  - *Kallooppara Station* (Station Code: `007-CDTRK`, Pamba River Basin, Pathanamthitta District): Warning Level = 5.00 m, Danger Level = 6.00 m. Active 2000–2024.
  - *Kidangoor Station* (Station Code: `008-MDTRK`, Meenachil River Basin, Kottayam District): Warning Level = 8.00 m, Danger Level = 9.00 m. Active June 2015–2024.
- **Meteorological Data:** Open-Meteo ERA5 reanalysis and operational forecast API providing daily precipitation sum ($mm$) and two volumetric soil moisture layers: $0\text{--}7\text{ cm}$ and $7\text{--}28\text{ cm}$.
- **Causal Alignment:** All features for prediction date $T$ are aggregated strictly up to $T-1$.

### Phase 2: Feature Engineering & Dataset Construction
- **Dataset Size:** 12,129 total daily records spanning 25 years (2000-01-01 to 2024-12-31) across Pathanamthitta and Kottayam.
- **Evaluated Valid Feature Rows:** 12,099 rows (30 initial rows dropped due to the 30-day antecedent rolling rainfall window).
- **9 Causal Input Features:**
  1. `rain_1d`: Daily rainfall at $t-1$ ($mm$)
  2. `rain_3d`: 3-day cumulative rainfall sum ($t-3$ to $t-1$) ($mm$)
  3. `rain_7d`: 7-day cumulative rainfall sum ($t-7$ to $t-1$) ($mm$)
  4. `rain_14d`: 14-day cumulative rainfall sum ($t-14$ to $t-1$) ($mm$)
  5. `rain_30d`: 30-day cumulative rainfall sum ($t-30$ to $t-1$) ($mm$)
  6. `soil_0_7_t1`: Topsoil volumetric moisture ($0\text{--}7\text{ cm}$) at $t-1$ ($m^3/m^3$)
  7. `soil_7_28_t1`: Root-zone volumetric moisture ($7\text{--}28\text{ cm}$) at $t-1$ ($m^3/m^3$)
  8. `sin_doy`: Cyclical day-of-year sine encoding ($\sin(2\pi \cdot \text{DOY} / 365.25)$)
  9. `cos_doy`: Cyclical day-of-year cosine encoding ($\cos(2\pi \cdot \text{DOY} / 365.25)$)

### Phase 3: Model Architecture & Training Protocol
- **Model Family:** `ClippedLogisticRegression` with `class_weight='balanced'`.
- **Temporal Splitting Protocol:**
  - **Training Set:** 2000-01-01 to 2018-12-31 (19 years)
  - **Out-of-Sample Holdout Test Set:** 2019-01-01 to 2024-12-31 (6 years, 3,983 valid feature rows)
- **Input Clamping:** Robust min-max clipping thresholds derived strictly from the training distribution prevent runaway predictions during extreme out-of-distribution sensor anomalies.

### Phase 4: Standalone Pure-JSON Model Export (`models/scorer_v2.json`)
To achieve zero-dependency deployment and eliminate Python binary pickling vulnerabilities:
- Model parameters (means, scales, standardized coefficients, standardized intercept, clipping bounds, thresholds) were exported to `models/scorer_v2.json`.
- **Parity Verification:** Verified via [`scripts/test_json_scorer.py`](file:///c:/Users/vamshi%20krishna/OneDrive/Desktop/AI-Powered%20Disaster%20Prediction%20and%20Emergency%20Response%20System/scripts/test_json_scorer.py).
  - Maximum absolute risk score difference vs. joblib artifact across all 12,099 rows: **`0.00e+00`** ($< 10^{-9}$ machine precision).
  - Concordance on Warning flags: **100.00%** (0 mismatches).
  - Concordance on Danger flags: **100.00%** (0 mismatches).

### Phase 5: FastAPI Production Backend
The FastAPI backend (`src/api/main.py`) provides high-performance REST endpoints:
- `GET /api/health`: Lightweight smoke test and container liveness probe.
- `GET /api/status`: System status, uptime, model version, and data freshness tracking.
- `GET /api/zones`: Metadata, coordinates, and validation status across all 7 monitored Kerala zones.
- `GET /api/predict/{zone_slug}`: Real-time Day 0 flood risk prediction, warning/danger flags, causal feature breakdowns, and experimental Days 1–3 outlook.
- `GET /api/metrics`: Official empirical evaluation metrics loaded directly from committed CSVs.
- `GET /api/whatif`: Interactive rainfall sensitivity simulation bounded by historical upper limits.
- `GET /api/history`: Chronological audit log of live predictions stored in SQLite (`predictions_log.db`).
- **Background Scheduler:** APScheduler automatically refreshes live weather forecasts every 45 minutes.

### Phase 6: Streamlit Operational Dashboard
The dashboard (`src/dashboard/app.py`) provides an intuitive monitoring interface:
1. **Live Operations Center:** Interactive Leaflet/PyDeck risk map, zone status cards, alert level badges (`NORMAL`, `WARNING`, `DANGER`), and causal feature cards.
2. **What-If Scenario Simulator:** Interactive extra-rainfall slider bounded dynamically by `min(training_max, historical_max)` to prevent unrealistic extrapolation.
3. **Empirical Evaluation Matrix:** Transparent precision, recall, and false alarm rate tables sourced directly from committed holdout test records.
4. **Historical Prediction Log:** Tabular audit trail of recent inference runs with status and latency tracking.

---

## 4. Empirical Performance & Evaluation

The system was evaluated on the untouched **2019–2024 temporal holdout** dataset. All metrics are cited directly from [`docs/step0/precision_recall_audit.csv`](file:///c:/Users/vamshi%20krishna/OneDrive/Desktop/AI-Powered%20Disaster%20Prediction%20and%20Emergency%20Response%20System/docs/step0/precision_recall_audit.csv).

### Operational Holdout Evaluation (2019–2024)

| Basin / Zone | Target Level | Total Events | Caught Events | Event Recall | Episode Precision | False Alarm Days / Year | Lead Time |
| :--- | :--- | :---: | :---: | :---: | :---: | :---: | :---: |
| **Pathanamthitta** (Pamba) | **Warning** | 10 | 10 | **100.0%** | 62.5% | 2.5 days/yr | 1 Day ($t-1$) |
| **Pathanamthitta** (Pamba) | **Danger** | 3 | 3 | **100.0%** | 60.0% | 1.3 days/yr | 1 Day ($t-1$) |
| **Kottayam** (Meenachil)* | **Warning** | 2 | 2 | **100.0%** | 22.2% | 4.3 days/yr | 1 Day ($t-1$) |
| **Kottayam** (Meenachil)* | **Danger** | 1 | 1 | **100.0%** | 14.3% | 3.5 days/yr | 1 Day ($t-1$) |

*\*Note on Kottayam:* Ground-truth CWC telemetry at Kidangoor began only in June 2015. The holdout period contains only 1 danger event. The system automatically attaches a provisional low-sample disclaimer to all Kottayam predictions.

---

## 5. Deployment Architecture & Multi-Platform Topologies

The system supports three production deployment topologies:

### Topology A: Declarative PaaS Blueprint (Render)
Managed declaratively via [`render.yaml`](file:///c:/Users/vamshi%20krishna/OneDrive/Desktop/AI-Powered%20Disaster%20Prediction%20and%20Emergency%20Response%20System/render.yaml) as two decoupled Render Web Services:

1. **FastAPI Backend (`kerala-flood-watch-api`)**
   - **Runtime:** Python 3.11 (`env: python`)
   - **Build Command:** `pip install --upgrade pip && pip install -r requirements.txt`
   - **Start Command:** `uvicorn src.api.main:app --host 0.0.0.0 --port $PORT`
   - **Health Check Path:** `/api/health`
   - **Environment Variables:** `PYTHON_VERSION=3.11.8`, `ENABLE_SCHEDULER=true`, `PYTHONUNBUFFERED=1`

2. **Streamlit Operational Dashboard (`kerala-flood-watch-dashboard`)**
   - **Runtime:** Python 3.11 (`env: python`)
   - **Build Command:** `pip install --upgrade pip && pip install -r requirements.txt`
   - **Start Command:** `streamlit run src/dashboard/app.py --server.port $PORT --server.address 0.0.0.0 --server.headless true`
   - **Health Check Path:** `/_stcore/health`
   - **Environment Variables:** `PYTHON_VERSION=3.11.8`, `API_BASE_URL=https://kerala-flood-watch-api.onrender.com`, `STREAMLIT_SERVER_HEADLESS=true`, `STREAMLIT_BROWSER_GATHER_USAGE_STATS=false`

### Topology B: Hybrid Cloud Deployment (Vercel CDN + Render Backend)
- **Frontend (React 18 + Vite + TypeScript):** Hosted on Vercel's global edge network via [`vercel.json`](file:///c:/Users/vamshi%20krishna/OneDrive/Desktop/AI-Powered%20Disaster%20Prediction%20and%20Emergency%20Response%20System/vercel.json).
  - Build output: `web/dist`
  - Automated API reverse-proxy routing: `/api/:path*` $\rightarrow$ `https://kerala-flood-watch.onrender.com/api/:path*` (eliminating cross-origin CORS overhead).
  - Immutable asset caching: `Cache-Control: public, max-age=31536000, immutable`.
- **Backend:** FastAPI service on Render or any container orchestrator.

### Topology C: Containerized Deployment (Docker & Docker Compose)
Configured via [`docker-compose.yml`](file:///c:/Users/vamshi%20krishna/OneDrive/Desktop/AI-Powered%20Disaster%20Prediction%20and%20Emergency%20Response%20System/docker-compose.yml) and [`Dockerfile.backend`](file:///c:/Users/vamshi%20krishna/OneDrive/Desktop/AI-Powered%20Disaster%20Prediction%20and%20Emergency%20Response%20System/Dockerfile.backend):
- **Backend Container:** Runs on port `8000`, health-checked every 30s via `/api/status`.
- **Frontend Container:** Runs on port `3000` (Nginx serving compiled React bundle).
- **Persistent Volume:** `sqlite_data` mapped to `/app/data` to preserve chronological prediction logs across container restarts.

### Environment Configuration Matrix

| Service | Variable Name | Production Value | Description |
| :--- | :--- | :--- | :--- |
| **Backend** | `PYTHON_VERSION` | `3.11.8` | Enforces exact CPython runtime version. |
| **Backend** | `ENABLE_SCHEDULER` | `true` | Activates APScheduler to refresh weather forecasts every 45 mins. |
| **Backend** | `PYTHONUNBUFFERED` | `1` | Ensures real-time streaming of container logs to stdout/stderr. |
| **Backend** | `PORT` | `8000` / `$PORT` | Bound web listener port. |
| **Streamlit** | `API_BASE_URL` | `https://kerala-flood-watch-api.onrender.com` | Target backend REST endpoint for live data ingestion. |
| **Streamlit** | `STREAMLIT_SERVER_HEADLESS` | `true` | Prevents interactive browser popups on headless servers. |
| **Streamlit** | `STREAMLIT_BROWSER_GATHER_USAGE_STATS` | `false` | Disables telemetry to optimize startup latency and privacy. |
| **React Web** | `VITE_API_URL` | `/api` | Base Axios client connection string. |

### Health Checks & Graceful Fallback
- **Liveness Probes:** `/api/health` and `/_stcore/health` return HTTP `200 OK` for load balancer probes.
- **Failover Handling:** If upstream weather APIs experience transient downtime, the backend automatically serves cached observations with `is_stale: true` and an explanatory warning.

---

## 6. Verification & Quality Assurance Suite

The system includes a comprehensive automated test suite with **35 passing tests** across all pipeline layers:

```bash
$ pytest tests/ -v
======================= 35 passed, 1 warning in 46.03s ========================
```

### Key Test Categories
1. **Dataset Integrity Tests (`tests/test_dataset.py`):** Enforces absence of duplicate zone-dates, zero NaN flood labels, strictly ascending chronological ordering, and feature matrix dimensions.
2. **Health Check Tests (`tests/test_health.py`):** Verifies `/api/health` status codes and JSON structure.
3. **Ingestion & Feature Engine Tests (`tests/test_ingest.py`):** Tests Open-Meteo schema validation, depth-weighted soil moisture calculations, null-rejection guards, and HTTP client caching.
4. **API & Model Invariant Tests (`tests/test_phase5_api.py`):**
   - Coordinates match training locations exactly.
   - Enforces zero lookahead leakage ($t \ge 0$ data strictly forbidden in Day 0 scoring).
   - Unvalidated zones (e.g., Wayanad, Idukki) return `null` risk scores and cannot trigger alerts.
   - Danger flag strictly implies Warning flag ($S \ge \theta_{danger} \implies S \ge \theta_{warning}$).
   - Boundary inputs outside training range are safely clamped.
   - Dynamic Kottayam reliability note matches holdout metrics CSV.
5. **Operational Dashboard UI Tests (`tests/test_phase6_dashboard.py`):** Verifies absence of forbidden statistical terminology, unvalidated zone rendering rules, and what-if simulation response rendering.

---

## 7. Governance, Limitations & Ethical Constraints

As detailed in [`docs/step0/limitations.md`](file:///c:/Users/vamshi%20krishna/OneDrive/Desktop/AI-Powered%20Disaster%20Prediction%20and%20Emergency%20Response%20System/docs/step0/limitations.md):
1. **Model Scope:** The model is calibrated specifically for riverine gauge overflow in the Pamba and Meenachil river basins. It is **not** an urban flash-flood or localized waterlogging model.
2. **Dam Operations & Dam Breaks:** Upstream dam releases (e.g., Kakki, Maniyar) are not modeled hydrodynamically and can alter downstream water levels independent of local rainfall.
3. **Data Freshness Dependency:** In the event of third-party weather API downtime, the API falls back to cached predictions with an explicit `is_stale: true` flag.
4. **No Calibrated Probabilities:** The risk score is an uncalibrated index ($0.0\text{--}1.0$). Operational decisions must be made against fixed, empirically tested warning ($\theta_w = 0.9223$) and danger ($\theta_d = 0.9360$) thresholds.
