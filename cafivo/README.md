# Cafivo

A cafe discovery web application built with **React**, **TypeScript**, **Tailwind CSS**, and **Leaflet** over live **OpenStreetMap** data. Designed around an honest-data philosophy: every cafe listing, amenity tag, and opening status comes from verifiable OpenStreetMap records or explicit community submissions — never synthetic ratings or placeholder photos.

## Features

- **Live OpenStreetMap discovery** — Searches real cafes around any neighborhood, city, or GPS coordinate via Nominatim geocoding and Overpass API mirrors with automatic failover, deduplication, and `localStorage` caching.
- **Real interactive map (Leaflet)** — Key-free OpenStreetMap dark & street tiles plus Esri satellite imagery, automatic `fitBounds`, hover/selection synchronization with result cards, and direct Google Maps routing links.
- **Opening hours parser** — Lightweight parser for OpenStreetMap `opening_hours` strings (`24/7`, weekday/weekend rules, `off` days, overnight spans) powering real `Open now` badges, schedule tables, filtering, and sorting.
- **Shareable URL-driven filters** — Search radius, max distance, amenities (`WiFi`, `Outdoor Seating`, `Indoor Seating`, `Air Conditioning`, `Wheelchair Accessible`, `Takeaway`, `Delivery`), experience tags, and sort order stay synced with query parameters.
- **Global quick search (`⌘K` / `Ctrl+K`)** — Debounced command palette across cached cafes, popular areas, and filter shortcuts.
- **Concierge assistant** — Instant local heuristic matcher strictly grounded in verified tags (zero cost, no key required). Optional browser-stored OpenRouter API key support for LLM summaries.
- **Community listings & personal tools** — Add custom cafes (geocoded and persisted locally), save favorites with undo support, check in visited places, keep private cafe notes, review visit history, track real progress milestones, and export a JSON backup.
- **Responsive dark & light editorial UI** — Warm espresso/cream design tokens (`Playfair Display`, `Inter`, `JetBrains Mono`), mobile bottom navigation, mobile map/list toggle, and a React `ErrorBoundary`.

## Tech Stack

| Layer | Technology |
| --- | --- |
| Framework | React 19, TypeScript 6, Vite 8 |
| Styling | Tailwind CSS v4 with custom CSS design tokens |
| Routing | React Router 7 |
| Mapping | Leaflet + OpenStreetMap / Esri tiles |
| Data APIs | OpenStreetMap Overpass API, Nominatim Geocoding |
| Icons | Lucide React |
| Testing | Vitest |
| Persistence | Browser `localStorage` |

## Project Structure

```text
cafivo/
├── public/
│   ├── favicon.svg              # Geometric brand icon
│   └── hero-cafe.jpg            # Editorial landing hero photograph
└── src/
    ├── components/
    │   ├── common/              # CafeCard, InteractiveMap, SearchModal, SuggestCafeModal, ErrorBoundary
    │   ├── layout/              # Header, Footer, MobileNav
    │   └── ui/                  # Button, Badge, Card, Input, Skeleton
    ├── constants/               # Cities, filter definitions, navigation, preferences
    ├── context/                 # ThemeContext, FavoritesContext
    ├── hooks/                   # useDebouncedValue, useDocumentTitle, useLocalStorage
    ├── pages/                   # HomePage, ExplorePage, CafeDetailPage, FavoritesPage, ProfilePage, NotFoundPage
    ├── services/                # osmService, geocodingService, cafeService, aiService (+ unit tests)
    ├── styles/                  # theme.css (tokens + Leaflet overrides), utilities.css
    ├── types/                   # TypeScript domain models
    └── utils/                   # openingHours parser (+ tests), cafeCompleteness, cn
```

## Getting Started

```bash
# From the repository root
npm --prefix cafivo install
npm run dev
```

The app runs at `http://localhost:5173`.

### Available Scripts

```bash
npm --prefix cafivo run dev      # Start Vite dev server
npm --prefix cafivo run test     # Run Vitest unit tests
npm --prefix cafivo run lint     # Run ESLint across src/
npm --prefix cafivo run build    # Type-check with tsc and build production bundle
npm --prefix cafivo run preview  # Preview the production build locally
```

## Optional AI Configuration

Cafivo works completely without API keys using its local tag-matching concierge. To enable OpenRouter LLM recommendations, open **Profile → Optional AI concierge key** and enter an OpenRouter key (stored strictly in your browser's `localStorage`).

## Data Honesty & Limitations

- OpenStreetMap coverage varies by neighborhood; unlisted attributes (e.g. WiFi, power outlets, noise level) are displayed as **Not listed** rather than estimated.
- Browser-only persistence means saved cafes, notes, and community listings stay on the device where they were created. Export/backup is available from the Profile page.
- Public Nominatim requests are rate-limited client-side to respect usage guidelines, and Overpass queries automatically fail over across multiple public mirrors.

## Credits

- Cafe & map data © [OpenStreetMap contributors](https://www.openstreetmap.org/copyright)
- Satellite tiles © Esri
