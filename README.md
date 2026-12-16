# The Village Farm — Organic & Free-Range Poultry ERP & D2C Store

An omnichannel poultry farm ERP and Direct-to-Consumer (D2C) fresh cuts storefront built with **React 19 + Vite 8** in `frontend/` and an **Express 5 + Prisma 7.10.1 + MariaDB** API in `backend/`.

---

## Current Project Status

- **Frontend (`frontend/`)**: Four portal UI with shared `FarmContext`; selected store, order, admin, dispatch and driver flows call the API, while demo/localStorage fallback state remains.
- **Backend (`backend/`)**: Express API with auth/role middleware, store/order/admin/dispatch/driver routes, Prisma MariaDB adapter, schema and one migration. Live persistence and end-to-end behavior still require verification.
- **Production note**: Online payment is demo-only; no payment provider is integrated. See `docs/VILLAGE_FARM_DEPLOYMENT_READINESS.md` before deployment.

---

## Quick Start

### 1. Frontend
```powershell
cd F:\the_village_farm\frontend
npm install
npm run dev
```
Open `http://localhost:5173`.

### 2. Backend (`backend/` Directory)
Ensure XAMPP MariaDB (`10.4.32`) is running and `backend/.env` has a valid `DATABASE_URL`.
```powershell
cd F:\the_village_farm\backend
npm install
npm run dev
```
Health check: `http://localhost:5000/api/health`.

---

## Demo Portal Roles (Frontend Mock Gateway)

Navigate to `/login` (or `/#login`) to switch roles in the current frontend demo:

| Role | Portal | Demo Email | Password (Mock) |
| :--- | :--- | :--- | :--- |
| **Customer** | D2C Storefront | `customer@thevillagefarm.in` | `farm2026!secure` |
| **Admin** | Farm Operations ERP | `admin@thevillagefarm.in` | `farm2026!secure` |
| **Dispatch** | Logistics & Live Map | `dispatch@thevillagefarm.in` | `farm2026!secure` |
| **Driver** | Courier Mobile App | `rajesh.driver@thevillagefarm.in` | `farm2026!secure` |

---

## Repository Structure

Current layout note: the application source and frontend package are under `frontend/`; the original tree below predates that move and is retained pending a full documentation refresh. See `docs/VILLAGE_FARM_COMPLETE_AUDIT.md` for the inspected layout.

```text
F:\the_village_farm\
├── .agents/                    # Antigravity workspace rules & reusable skills
├── docs/                       # Architecture, PRD, Database, API, Rules, Handover
├── public/                     # Static assets & product/category images
├── src/                        # React 19 + Vite 8 frontend application
│   ├── components/             # common/, customer/, layout/, ui/
│   ├── context/FarmContext.jsx # Centralized state + localStorage persistence
│   ├── data/initialData.js     # Seed data (products, batches, orders, etc.)
│   └── pages/                  # admin/, auth/, customer/, delivery/, driver/
├── backend/                    # Express 5 + Prisma 7.10.1 + MariaDB backend
│   ├── prisma/schema.prisma    # Prisma schema (models pending)
│   ├── src/app.js              # Express app & /api/health
│   ├── src/config/database.js  # PrismaMariaDb client setup
│   ├── server.js               # HTTP server entry point
│   └── test-db.js              # MariaDB connectivity test script
├── AGENTS.md                   # Agent workspace instructions
├── package.json                # Frontend dependencies & scripts
└── vite.config.js              # Vite configuration
```

---

## Documentation Index

- [Product Requirements (PRD)](./docs/PRD.md)
- [System Architecture](./docs/ARCHITECTURE.md)
- [Database Planning & Schema](./docs/DATABASE.md)
- [REST API Contract](./docs/API.md)
- [Business Rules & Validations](./docs/BUSINESS_RULES.md)
- [Implementation Tasks](./docs/TASKS.md)
- [Known Issues & Gaps](./docs/KNOWN_ISSUES.md)
- [Changelog](./docs/CHANGELOG.md)
- [Developer Handover](./docs/HANDOVER.md)
