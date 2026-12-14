import { getActiveDistrict, getTalukCoordinates, getTalukList } from './config.js';

export const BUILDING_CATEGORIES = [
  'School',
  'Hospital',
  'College',
  'Collector Office',
  'Taluk Office',
  'Police Station',
  'Government Office',
  'Other'
];

export const RENOVATION_WORK_ITEMS = [
  'Roof Waterproofing & Terrace Treatment',
  'Interior & Exterior Painting',
  'Electrical Rewiring & Switchgear Upgrade',
  'Plumbing & Sanitary Pipeline Renewal',
  'Structural Plastering & Crack Repair',
  'Flooring, Doors & Window Replacement',
  'Compound Wall & Drainage Rehabilitation',
  'Fire Safety & Emergency Exit Upgrade',
  'HVAC & Ventilation Overhaul',
  'Toilet Block & Drinking Water Modernization'
];

const DEPARTMENT_BY_CATEGORY = {
  School: 'School Education Department',
  Hospital: 'Health and Family Welfare Department',
  College: 'Higher Education Department',
  'Collector Office': 'Revenue and Disaster Management Department',
  'Taluk Office': 'Revenue and Disaster Management Department',
  'Police Station': 'Home (Police) Department',
  'Government Office': 'Public Works Department (PWD)',
  Other: 'Public Works Department (PWD)'
};

const NAME_TEMPLATES = {
  School: [
    'Government Higher Secondary School',
    'Government High School',
    'Panchayat Union Middle School',
    'Government Model Primary School',
    'Adi Dravidar Welfare High School'
  ],
  Hospital: [
    'Government Taluk Headquarters Hospital',
    'Primary Health Centre',
    'Urban Community Health Centre',
    'Government Maternity & Child Care Block',
    'Government Siddha & General Dispensary'
  ],
  College: [
    'Government Arts and Science College',
    'Government Polytechnic College',
    'Government Medical College Block',
    'Government Engineering Academic Block',
    'Government Teacher Training Institute'
  ],
  'Collector Office': [
    'District Collectorate Annex Building',
    'District Revenue & Disaster Block',
    'District Treasury & Accounts Wing',
    'Collectorate Public Grievance Hall'
  ],
  'Taluk Office': [
    'Taluk Revenue Office',
    'Tahsildar Administrative Block',
    'Sub-Registrar & Land Records Office',
    'Taluk Civil Supplies Office'
  ],
  'Police Station': [
    'Law & Order Police Station',
    'All Women Police Station',
    'Traffic Enforcement Police Station',
    'Deputy Superintendent Police Office'
  ],
  'Government Office': [
    'PWD Buildings Sub-Division Office',
    'Block Development Office (BDO)',
    'Agricultural Extension Centre',
    'Municipal / Town Panchayat Office',
    'Social Welfare & ICDS Office'
  ],
  Other: [
    'Government Public Library',
    'District Sports Stadium Pavilion',
    'Government Working Women Hostel',
    'Public Inspection Bungalow',
    'District Training & Convention Hall'
  ]
};

const CAT_CODE = {
  School: 'SCH',
  Hospital: 'HSP',
  College: 'COL',
  'Collector Office': 'CLR',
  'Taluk Office': 'TLK',
  'Police Station': 'POL',
  'Government Office': 'GOV',
  Other: 'OTH'
};

const STORAGE_KEY = 'tn_smartgov_database_v2';

export function buildDemoUsers() {
  const dist = getActiveDistrict();
  return [
    {
      id: 'USR-ADMIN-01',
      username: 'admin',
      email: 'admin@tnsmartgov.demo',
      password: 'Demo@123',
      name: 'Admin',
      role: 'Administrator',
      designation: `${dist.name} Building Division`,
      division: dist.divisionHeader,
      subdivision: 'All District Sub-Divisions',
      active: true
    }
  ];
}

// Date Utilities
export function parseISODate(dateStr) {
  if (!dateStr) return null;
  const parts = String(dateStr).split('-').map(Number);
  if (parts.length !== 3) return null;
  const [y, m, d] = parts;
  if (!y || !m || !d) return null;
  return new Date(y, m - 1, d);
}

export function formatDateISO(date) {
  if (!(date instanceof Date) || Number.isNaN(date.getTime())) return '';
  const y = date.getFullYear();
  const m = String(date.getMonth() + 1).padStart(2, '0');
  const d = String(date.getDate()).padStart(2, '0');
  return `${y}-${m}-${d}`;
}

export function getTodayISO() {
  return formatDateISO(new Date());
}

export function addDaysISO(baseISOStr, deltaDays) {
  const base = parseISODate(baseISOStr) || new Date();
  const copy = new Date(base.getFullYear(), base.getMonth(), base.getDate() + deltaDays);
  return formatDateISO(copy);
}

export function formatDisplayDate(dateStr) {
  if (!dateStr) return '—';
  const dt = parseISODate(dateStr);
  if (!dt) return '—';
  return dt.toLocaleDateString('en-IN', { day: '2-digit', month: 'short', year: 'numeric' });
}

export function getDaysBetween(fromStr, toStr) {
  const f = parseISODate(fromStr);
  const t = parseISODate(toStr);
  if (!f || !t) return null;
  return Math.round((t.getTime() - f.getTime()) / (24 * 60 * 60 * 1000));
}

export function getBuildingCoordinates(building) {
  if (typeof building?.lat === 'number' && typeof building?.lng === 'number') {
    return [building.lat, building.lng];
  }
  const [baseLat, baseLng] = getTalukCoordinates(building?.taluk);
  const idStr = String(building?.id || '0');
  let hash = 0;
  for (let i = 0; i < idStr.length; i += 1) {
    hash = (hash * 31 + idStr.charCodeAt(i)) % 10000;
  }
  const latOffset = ((hash % 70) - 35) * 0.0008;
  const lngOffset = (((Math.floor(hash / 70)) % 70) - 35) * 0.0008;
  return [Number((baseLat + latOffset).toFixed(5)), Number((baseLng + lngOffset).toFixed(5))];
}

const RENOVATION_AGENCIES = [
  'TN PWD Buildings Wing',
  'Sri Amman Civil Works Pvt Ltd',
  'Palar Civil & Infra Builders',
  'Chengai Constructions & Maintenance'
];

export function getBuildingRenovationHistory(building) {
  if (Array.isArray(building?.renovationHistory) && building.renovationHistory.length > 0) {
    return [...building.renovationHistory].sort((a, b) => (b.date || '').localeCompare(a.date || ''));
  }
  if (!building?.lastRenovationDate) return [];

  const history = [];
  const baseDate = building.lastRenovationDate;
  const idNum = Number(String(building.id || '').replace(/\D/g, '')) || 1;
  const count = building.constructionDate && building.constructionDate < '2012-01-01' ? 2 : 1;

  for (let k = 0; k < count; k += 1) {
    const dt = k === 0 ? baseDate : addDaysISO(baseDate, -365 * 5);
    if (building.constructionDate && dt <= building.constructionDate) break;
    history.push({
      date: dt,
      workDone: RENOVATION_WORK_ITEMS[(idNum + k * 3) % RENOVATION_WORK_ITEMS.length],
      agency: RENOVATION_AGENCIES[(idNum + k) % RENOVATION_AGENCIES.length],
      remarks: k === 0 ? 'Completed and inspected by PWD Sub-Division.' : 'Periodic 5-year maintenance cycle.'
    });
  }
  return history;
}

export function getTargetRenovationDate(building) {
  return building.nextRenovationDate || building.renovationDate || '';
}

export function getBuildingRenovationStatus(building, todayStr = getTodayISO(), reminderDays = 30) {
  if (building.demolitionDate) {
    const demDelta = getDaysBetween(todayStr, building.demolitionDate);
    if (demDelta !== null && demDelta <= 0) return 'Demolished';
    return 'Demolition Scheduled';
  }
  const target = getTargetRenovationDate(building);
  if (!target) return 'Upcoming';
  const delta = getDaysBetween(todayStr, target);
  if (delta === null) return 'Upcoming';
  if (delta < 0) return 'Overdue';
  if (delta === 0) return 'Due Today';
  if (delta <= Number(reminderDays)) return 'Due Soon';
  return 'Upcoming';
}

export function buildAdminNotifications(db) {
  const today = getTodayISO();
  const reminderDays = db.settings?.reminderDays ?? 30;
  const alerts = [];

  (db.buildings || []).forEach((b) => {
    const status = getBuildingRenovationStatus(b, today, reminderDays);
    if (status === 'Overdue' || status === 'Due Today' || status === 'Due Soon') {
      const targetDate = getTargetRenovationDate(b);
      const delta = getDaysBetween(today, targetDate);
      alerts.push({
        id: `ALERT-${b.id}`,
        buildingId: b.id,
        buildingName: b.name,
        category: b.category,
        taluk: b.taluk,
        status,
        targetDate,
        deltaDays: delta,
        nextRenovationItem: b.nextRenovationItem || 'General Building Renovation',
        type: status === 'Overdue' || status === 'Due Today' ? 'urgent' : 'soon'
      });
    } else if (status === 'Demolition Scheduled') {
      const demDelta = getDaysBetween(today, b.demolitionDate);
      if (demDelta !== null && demDelta <= reminderDays) {
        alerts.push({
          id: `ALERT-DEM-${b.id}`,
          buildingId: b.id,
          buildingName: b.name,
          category: b.category,
          taluk: b.taluk,
          status: 'Demolition Scheduled',
          targetDate: b.demolitionDate,
          deltaDays: demDelta,
          nextRenovationItem: `Demolition scheduled (${b.nextRenovationItem || 'Site clearance'})`,
          type: 'urgent'
        });
      }
    }
  });

  return alerts.sort((a, b) => (a.deltaDays ?? 9999) - (b.deltaDays ?? 9999));
}

function generateSeedBuildings(dist) {
  const today = getTodayISO();
  const taluks = getTalukList(dist);
  const buildings = [];
  const totalCount = 220;

  for (let i = 0; i < totalCount; i += 1) {
    const category = BUILDING_CATEGORIES[i % BUILDING_CATEGORIES.length];
    const taluk = taluks[(i * 3 + Math.floor(i / 8)) % taluks.length];
    const villages = dist.taluks?.[taluk]?.villages || [taluk];
    const village = villages[i % villages.length];
    const templates = NAME_TEMPLATES[category] || NAME_TEMPLATES.Other;
    const baseName = templates[Math.floor(i / BUILDING_CATEGORIES.length) % templates.length];
    const blockNum = Math.floor(i / (BUILDING_CATEGORIES.length * templates.length)) + 1;
    const nameSuffix = blockNum > 1 ? ` (Block ${blockNum})` : '';

    const id = `TN-${dist.code}-${CAT_CODE[category]}-${String(i + 1).padStart(3, '0')}`;
    const constYear = 1978 + ((i * 7) % 46);
    const constMonth = String(((i * 5) % 12) + 1).padStart(2, '0');
    const constDay = String(((i * 3) % 27) + 1).padStart(2, '0');
    const constructionDate = `${constYear}-${constMonth}-${constDay}`;

    const nextRenovationItem = RENOVATION_WORK_ITEMS[(i * 3 + 1) % RENOVATION_WORK_ITEMS.length];

    let lastRenovationDate = '';
    let nextRenovationDate = '';
    let demolitionDate = '';

    // Ensure balanced spread across all states with < 10 active alerts:
    // - 0..2 (3 buildings): Overdue renovation
    // - 3..4 (2 buildings): Renovation Due Today
    // - 5..7 (3 buildings): Renovation Due Soon (within next 30 days)
    // - 8..37 (30 buildings): Demolition (15 past demolished, 1 within 30 days, 14 beyond 30 days)
    // - 38..219 (182 buildings): Upcoming renovation cycles (> 30 days ahead)
    if (i < 3) {
      const overdueDays = 2 + (i * 4);
      nextRenovationDate = addDaysISO(today, -overdueDays);
      lastRenovationDate = addDaysISO(nextRenovationDate, -365 * 4);
    } else if (i < 5) {
      nextRenovationDate = today;
      lastRenovationDate = addDaysISO(today, -365 * 5);
    } else if (i < 8) {
      const dueIn = 5 + ((i - 5) * 9);
      nextRenovationDate = addDaysISO(today, dueIn);
      lastRenovationDate = addDaysISO(nextRenovationDate, -365 * 4);
    } else if (i < 38) {
      const isPastDemolition = i < 23;
      const offset = isPastDemolition
        ? -((i - 7) * 28)
        : i === 23
        ? 15
        : 35 + ((i - 23) * 18);
      demolitionDate = addDaysISO(today, offset);
      lastRenovationDate = addDaysISO(demolitionDate, -365 * 8);
      nextRenovationDate = '';
    } else {
      const daysAhead = 35 + ((i - 38) * 6);
      nextRenovationDate = addDaysISO(today, daysAhead);
      lastRenovationDate = constYear <= 2020 ? addDaysISO(nextRenovationDate, -365 * 5) : '';
    }

    const [lat, lng] = getBuildingCoordinates({ id, taluk });
    const record = {
      id,
      name: `${baseName}, ${village}${nameSuffix}`,
      category,
      taluk,
      village,
      lat,
      lng,
      department: DEPARTMENT_BY_CATEGORY[category] || 'Public Works Department (PWD)',
      constructionDate,
      lastRenovationDate,
      nextRenovationDate,
      demolitionDate,
      nextRenovationItem: demolitionDate ? 'Demolition & Site Clearance' : nextRenovationItem,
      remarks: demolitionDate
        ? 'Marked under demolition lifecycle record.'
        : `Scheduled ${nextRenovationItem.toLowerCase()}.`
    };
    record.renovationHistory = getBuildingRenovationHistory(record);
    buildings.push(record);
  }

  return buildings;
}

export function createSeedData() {
  const dist = getActiveDistrict();
  return {
    districtKey: dist.key,
    districtName: dist.name,
    settings: {
      reminderDays: 30,
      departmentName: dist.divisionHeader
    },
    users: buildDemoUsers(),
    buildings: generateSeedBuildings(dist)
  };
}

export function loadDB() {
  const dist = getActiveDistrict();
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (raw) {
      const parsed = JSON.parse(raw);
      if (parsed && parsed.districtKey === dist.key && Array.isArray(parsed.buildings) && parsed.buildings.length >= 200) {
        let migrated = false;
        parsed.buildings.forEach((b) => {
          if ('renovationDate' in b) {
            if (b.renovationDate && (!b.nextRenovationDate || b.renovationDate < b.nextRenovationDate)) {
              b.nextRenovationDate = b.renovationDate;
            }
            delete b.renovationDate;
            migrated = true;
          }
        });
        parsed.users = buildDemoUsers();
        if (migrated) saveDB(parsed);
        return parsed;
      }
    }
  } catch (err) {
    console.warn('Failed to load DB from localStorage:', err);
  }
  const fresh = createSeedData();
  saveDB(fresh);
  return fresh;
}

export function saveDB(db) {
  try {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(db));
  } catch (err) {
    console.warn('Failed to save DB to localStorage:', err);
  }
}

export function resetDB() {
  const fresh = createSeedData();
  saveDB(fresh);
  return fresh;
}

export function generateBuildingId(category, buildings) {
  const dist = getActiveDistrict();
  const prefix = `TN-${dist.code}-${CAT_CODE[category] || 'OTH'}`;
  let seq = buildings.filter((b) => b.id.startsWith(prefix)).length + 1;
  let candidate = `${prefix}-${String(seq).padStart(3, '0')}`;
  while (buildings.some((b) => b.id === candidate)) {
    seq += 1;
    candidate = `${prefix}-${String(seq).padStart(3, '0')}`;
  }
  return candidate;
}

export function exportBuildingsToCSV(buildings, filename = 'buildings-database.csv') {
  const headers = [
    'Building ID',
    'Building Name',
    'Category',
    'Taluk',
    'Department',
    'Construction Date',
    'Last Renovation Date',
    'Next Renovation Date',
    'Demolition Date',
    'What to Renovate Next',
    'Status'
  ];
  const today = getTodayISO();
  const rows = buildings.map((b) => [
    b.id,
    b.name,
    b.category,
    b.taluk,
    b.department,
    b.constructionDate || '',
    b.lastRenovationDate || '',
    b.nextRenovationDate || '',
    b.demolitionDate || '',
    b.nextRenovationItem || '',
    getBuildingRenovationStatus(b, today)
  ]);

  const csvContent = [headers, ...rows]
    .map((row) =>
      row
        .map((cell) => `"${String(cell ?? '').replace(/"/g, '""')}"`)
        .join(',')
    )
    .join('\r\n');

  const blob = new Blob([csvContent], { type: 'text/csv;charset=utf-8;' });
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = filename;
  document.body.appendChild(a);
  a.click();
  document.body.removeChild(a);
  URL.revokeObjectURL(url);
}
