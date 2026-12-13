# TN SmartGov – Chengalpattu District Government Building Lifecycle & Maintenance Portal

> **Demonstration Prototype Only:** This application is a frontend demonstration prototype for **Chengalpattu District, Tamil Nadu, India** and is **not an official government service**. Verify official administrative boundaries and taluk names before production use. All records are sample data stored in `localStorage`.

---

## 1. Technology Stack

- **HTML5 & CSS3** (Deep Navy `#17365D`, Government Blue `#245A85`, White `#FFFFFF`, Light Grey `#F4F6F9`/`#E8EDF3`, Gold `#C6A45C`, Inter / Noto Sans)
- **Vanilla JavaScript (ES Modules)** served via **Vite**
- **Chart.js** for 7 dashboard visualizations & expenditure charts
- **Leaflet + OpenStreetMap** for the Chengalpattu District GIS Map
- **Lucide** (`lucide`) for enterprise icons

---

## 2. Central Configuration (`src/js/config.js`)

- Active District: `Chengalpattu` (`code: CGL`, `Tamil Nadu, India`)
- Taluks: `Chengalpattu`, `Tambaram`, `Pallavaram`, `Vandalur`, `Tirukalukundram`, `Thiruporur`, `Cheyyur`, `Madurantakam`
- 11 Building Lifecycle Stages (`Newly Constructed` through `Reconstruction Completed`)
- Configurable expected service life by category and End-of-Service-Life warning thresholds (5 years / 2 years) — strictly planning indicators, never automatic demolition triggers.

---

## 3. Core Modules

- **Executive Dashboard** (`src/js/dashboard.js`) — 8 KPI cards, 7 Chart.js charts, and 6 operational alert/activity panels.
- **Building Registry & 9-Tab Details Profile** (`src/js/buildings.js`) — Overview, Building Information, Lifecycle Timeline, Maintenance History, Structural Inspections, Renovation History, Demolition Records, Reconstruction History, Documents & Photographs.
- **Building Lifecycle Management** (`src/js/lifecycle.js`) — Automatic age, remaining service life, end-of-service-life date, inspection due alerts, and stage updates.
- **Structural Inspections** (`src/js/inspections.js`) & **Approval Workflow** (`src/js/approvals.js`) — Foundation/column/beam/roof/crack/corrosion recording and formal approval routing.
- **Demolition Management** (`src/js/demolition.js`) & **Reconstruction Projects** (`src/js/reconstruction.js`) — Mandatory engineering assessment + administrative approval before demolition, linked reconstruction tracking, and registering completed rebuilds as new lifecycle records linked to predecessor history.
- **Maintenance Scheduling, Complaints, Contractors, Work Progress, Budget, GIS Map, Reports (CSV/Print), User Management & Settings**.

---

## 4. Demo Accounts (Password: `Demo@123`)

| Role | Username | Name |
| :--- | :--- | :--- |
| **System Administrator** | `admin` | Dr. R. Karthikeyan |
| **Executive Engineer** | `ee_district` | Er. S. Muruganandam |
| **Assistant Engineer (Sub-Div 1)** | `ae_subdiv1` | Er. P. Vigneshwaran |
| **Assistant Engineer (Sub-Div 2)** | `ae_subdiv2` | Er. K. Deepika |
| **Department / Institution Head** | `head_school` | Mrs. T. Revathi |
| **Contractor** | `contractor` | Mr. V. Selvam |

---

## 5. Local Development

```bash
npm install
npm run dev
```

Production build:

```bash
npm run build
```
