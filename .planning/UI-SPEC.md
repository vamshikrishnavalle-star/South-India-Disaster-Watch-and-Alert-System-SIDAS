# UI-SPEC: SIDAS Command Center & GeoJSON State Boundaries

## Typography System
- **Display / Headings**: `Space Grotesk` (`-0.025em` letter-spacing)
- **Body / UI Controls**: `Plus Jakarta Sans` + Indic script fallbacks (`Noto Sans Telugu`, `Tamil`, `Malayalam`, `Kannada`)
- **Telemetry / Numerals**: `JetBrains Mono` (`tabular-nums`)

## Color & Theme Tokens
- **Executive Light**: `#f1f5f9`–`#e2e8f0` atmospheric canvas, `rgba(255,255,255,0.94)` cards, `#0f172a` primary ink
- **Obsidian Dark**: `#060b16`–`#0b1120` canvas, `rgba(30,41,59,0.88)` cards, `#f8fafc` ink
- **GeoJSON State Boundary**: `#14532d` (deep forest green) `2.4px–3px` stroke with `5%–7%` translucent fill and hover tooltip

## Interactive Contracts
- **Master Radar (`DistrictLeafletMap`)**: Toggleable **State Borders**, **Live Rain Radar** (RainViewer), and **Relief Shelters** layers
- **State Deep-Dives**: Each state map renders its dedicated simplified GeoJSON state polygon boundary over OpenStreetMap
- **Instant First Paint**: Fallback telemetry renders immediately while live APIs sync in parallel
