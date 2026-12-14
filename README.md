# TN SmartGov – Building Renovation & Demolition Database

Simple black-and-white building database and renovation tracking portal for **Chengalpattu District** (sample dataset of 220 buildings stored in `localStorage`).

## Features

- **Single Admin Login:** Username `admin`, Password `Demo@123`.
- **Admin Dashboard:** Overview of all 220 buildings, category counts, demolition schedule, recent renovations, and automatic **Admin Renovation Notifications** showing which buildings have reached or passed their renovation date and **what needs to be renovated next**.
- **Buildings Database:** Full listing of 220+ buildings with categories, construction dates, last renovation dates, renovation dates, next renovation dates, demolition dates, and next renovation work items.
- **Separation & Filtering:** Filter by category (quick category pills + dropdown), status (Overdue, Due Today, Due Soon, Upcoming, Demolition), date field (`Renovation Date`, `Next Renovation Date`, `Last Renovation Date`, `Demolition Date`, `Construction Date`) with date range (`From` / `To`), search, sort, add/edit records, mark renovations completed, and CSV export.

## Local Development

```bash
npm install
npm run dev
```

Production build:

```bash
npm run build
```
