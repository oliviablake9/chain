# Chain-IQ CRM

A dual-purpose cryptocurrency portfolio dashboard and CRM/admin management system.

## Architecture

- **Frontend**: React 19 (Create React App) in `chain-iq-frontend/`
- **Admin Backend**: PHP 8.2 (`backend/api.php`) with SQLite database, running on port 8000
- **Frontend Dev Server**: React dev server on port 5000 with proxy to PHP backend
- **Styling**: Tailwind CSS + component-level CSS files; dark theme with CSS variables
- **Routing**: React Router DOM v7
- **Icons**: FontAwesome
- **QR Codes**: `qrcode.react` (QRCodeSVG component)
- **API Layer**: `src/api.js` — uses relative URLs (proxy to PHP on port 8000); fallback demo data for offline use

## Project Structure

```
.
├── start.sh                        # Startup script: starts PHP backend + React frontend
├── server.js                       # Express server (production only)
├── package.json                    # Root package
├── backend/
│   ├── api.php                     # PHP REST API (users, offices, teams, leads, cards, crypto, etc.)
│   ├── db.php                      # SQLite PDO layer + schema + seed data
│   └── database.sqlite             # SQLite database (auto-created)
└── chain-iq-frontend/
    ├── package.json                # "proxy": "http://127.0.0.1:8000" for dev
    └── src/
        ├── admin/                  # CRM admin module
        │   ├── App.jsx             # Admin app: Super Admin, Office Manager, Team Leader, Agent panels
        │   ├── styles.css          # Admin dark theme (--bg, --panel, --surface, --border, --accent)
        │   └── components/
        │       ├── Header/         # Admin topbar (search, user info)
        │       ├── Login/          # StaffLogin.jsx (Office Manager, TL, Agent login)
        │       ├── SuperAdminPanel/
        │       ├── CryptoAddresses/ # QR code display
        │       ├── Balances/
        │       ├── CardManagement/
        │       ├── Transactions/
        │       ├── Settings/
        │       ├── AuditLogs/
        │       ├── Notifications/
        │       └── UserManagement/
        ├── components/             # Shared client components (Modals, etc.)
        ├── contexts/               # DataContext (client app)
        ├── pages/                  # Client pages (Cards, CryptoAssets, Support, etc.)
        ├── App.js                  # Client app router
        ├── api.js                  # API communication (relative URLs → PHP proxy)
        └── index.js                # Entry point
```

## Routes

- `/` — Landing page
- `/login` — Client login
- `/dashboard/*` — Client crypto dashboard (cards, transactions, crypto, support)
- `/admin/staff-login` — Staff login (Office Managers, Team Leaders, Agents)
- `/admin/super-admin/super1` — Super Admin panel
- `/admin/office-manager/:id` — Office Manager panel
- `/admin/team-leader/:id` — Team Leader panel
- `/admin/agent/:id` — Agent panel

## Key Design Decisions

### Data Architecture (Admin CRM)
- `initialData` in `admin/App.jsx` generates a hierarchical demo dataset: 4 offices, 20 teams, 160 agents, 4,300 leads
- **Lead Hierarchy** (originate from superadmin pool):
  - 200 unassigned leads (superadmin pool only — visible only to Super Admin)
  - 100 office-level leads per office (400 total — pending team assignment)
  - 25 team-level leads per team (500 total — pending agent assignment)
  - 20 agent-level leads per agent (3,200 total — assigned directly to agents)
- PHP/SQLite is used for **persistence** (mutations via create/update/delete)
- PHP data overrides `initialData` only if the database has ≥ 4 offices, ≥ 20 teams, ≥ 100 users, ≥ 1,000 leads

### Lead Filtering Logic (Role-Based)
- **Super Admin**: sees ALL leads (4,300 — including unassigned pool)
- **Office Manager**: sees leads where `assignedToOffice === currentUser.officeId`
- **Team Leader**: sees leads where `assignedToTeam === currentUser.teamId`
- **Agent**: sees leads where `assignedToAgent === currentUser.id`
- All roles filter from the **single central `data.leads` array** — no separate pools

### PHP Backend Proxy
- `"proxy": "http://127.0.0.1:8000"` in `chain-iq-frontend/package.json`
- `API_URL = ''` in `src/api.js` (relative URLs), so dev server proxies all `/api.php/*` calls to PHP

### Binance Design System (Applied Globally)
Both the user frontend (App.css) and admin CRM (admin/styles.css) use exact Binance colors:
```
Background:  #0B0E11   (--color-surface-0 / --bg)
Panel:       #1E2026   (--color-surface-1 / --panel)
Surface:     #2B3139   (--color-surface-2 / --surface)
Border:      #2B3139   (--color-border-primary / --border)
Text:        #EAECEF   (--color-text-primary / --text)
Muted:       #848E9C   (--color-text-secondary / --muted)
Accent:      #F0B90B   (--color-accent-yellow / --accent)
Green:       #0ECB81   (buy/success)
Red:         #F6465D   (sell/danger)
```
- **Sidebar**: 220px width, compact 38px nav items, 2px yellow left-border active indicator
- **Header/Topbar**: 56px height (down from 76px/64px), no box-shadow
- **Modals**: 4px border-radius, #1E2026 background, #2B3139 border
- **Cards**: 4px border-radius, border on hover changes to #474D57
- **Trades page**: Right panel has `height: 100%` + `overflow-x: hidden` fix

### Staff Passwords
- Stored in `localStorage` under key `chainiq_staff_passwords`
- Passwords set via Super Admin override the default password from `initialData`

## Development

```bash
bash start.sh   # starts PHP on port 8000 + React on port 5000
```

Or start separately:
```bash
php -S 127.0.0.1:8000 -t backend backend/api.php &
cd chain-iq-frontend && npm start
```

## Production / Deployment

Build the frontend and serve with Express:

```bash
npm run build   # builds frontend
npm start       # starts Express server on port 5000
```
