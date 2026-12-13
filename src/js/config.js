/**
 * Central District & Lifecycle Configuration for TN SmartGov.
 * Change ACTIVE_DISTRICT_KEY (or update DISTRICT_PROFILES)
 * to switch the entire application to a different Tamil Nadu district.
 *
 * Note: Verify current official administrative boundaries and taluk names
 * before using in production. Initial profiles and records are for demonstration.
 */

export const ACTIVE_DISTRICT_KEY = 'chengalpattu';

export const LIFECYCLE_STAGES = [
  'Newly Constructed',
  'In Service',
  'Routine Maintenance',
  'Major Renovation',
  'Structural Assessment Required',
  'End-of-Life Review',
  'Demolition Recommended',
  'Demolition Approval Pending',
  'Demolished',
  'Reconstruction In Progress',
  'Reconstruction Completed'
];

export const STRUCTURAL_CONDITIONS = [
  'Good',
  'Satisfactory',
  'Needs Maintenance',
  'Major Repair Required',
  'Critical – Further Assessment Required'
];

export const INSPECTION_RECOMMENDATIONS = [
  'Routine maintenance',
  'Major renovation',
  'Detailed structural assessment',
  'Restricted access pending safety review',
  'Demolition consideration'
];

export const STRUCTURAL_SYSTEMS = [
  'RCC Framed Structure',
  'Load-Bearing Brick Masonry',
  'Composite Steel & RCC',
  'Precast Concrete Frame',
  'Heritage Lime Mortar Masonry'
];

/**
 * Illustrative expected service life (in years) by building category.
 * Planning indicator only — NOT an automatic demolition trigger.
 */
export const DEFAULT_SERVICE_LIFE_BY_CATEGORY = {
  School: 50,
  Hospital: 45,
  College: 55,
  'Collector Office': 60,
  'Taluk Office': 50,
  'Police Station': 50,
  'Government Office': 55,
  Other: 50
};

export const DEFAULT_EOL_THRESHOLDS = {
  warningYears: 5,
  criticalYears: 2
};

export const DISTRICT_PROFILES = {
  chengalpattu: {
    key: 'chengalpattu',
    code: 'CGL',
    name: 'Chengalpattu',
    state: 'Tamil Nadu',
    country: 'India',
    divisionHeader: 'PWD Buildings Division, Chengalpattu — Tamil Nadu, India',
    boundaryNotice:
      'Demonstration data only — verify official administrative boundaries and taluk names prior to production deployment.',
    center: [12.6918, 79.9756],
    zoom: 10,
    bounds: [
      [12.16, 79.58],
      [13.04, 80.32]
    ],
    taluks: {
      Chengalpattu: {
        center: [12.6918, 79.9756],
        villages: ['Chengalpattu Town', 'Singaperumalkoil', 'Maraimalai Nagar', 'Paranur', 'Vallam']
      },
      Tambaram: {
        center: [12.9249, 80.1000],
        villages: ['Tambaram', 'Selaiyur', 'Chitlapakkam', 'Sembakkam', 'Madambakkam']
      },
      Pallavaram: {
        center: [12.9675, 80.1491],
        villages: ['Pallavaram', 'Chromepet', 'Pammal', 'Anakaputhur', 'Pozhichalur']
      },
      Vandalur: {
        center: [12.8926, 80.0819],
        villages: ['Vandalur', 'Guduvancheri', 'Urapakkam', 'Perungalathur', 'Mannivakkam']
      },
      Tirukalukundram: {
        center: [12.6132, 80.0581],
        villages: ['Tirukalukundram Town', 'Sadras', 'Kalpakkam', 'Pudupattinam', 'Oragadam']
      },
      Thiruporur: {
        center: [12.7245, 80.1888],
        villages: ['Thiruporur Town', 'Kelambakkam', 'Kovalam', 'Thaiyur', 'Manampathy']
      },
      Cheyyur: {
        center: [12.3533, 80.0029],
        villages: ['Cheyyur Town', 'Koovathur', 'Chunampet', 'Kadappakkam', 'Vennangupattu']
      },
      Madurantakam: {
        center: [12.5097, 79.8834],
        villages: ['Madurantakam Town', 'Acharapakkam', 'Karunguzhi', 'Melmaruvathur', 'Padalam']
      }
    },
    subdivisions: [
      {
        id: 'SUB-CGL-01',
        name: 'Chengalpattu & Tirukalukundram Sub-Division',
        engineerName: 'Er. P. Vigneshwaran',
        taluks: ['Chengalpattu', 'Tirukalukundram']
      },
      {
        id: 'SUB-CGL-02',
        name: 'Tambaram, Pallavaram & Vandalur Sub-Division',
        engineerName: 'Er. K. Deepika',
        taluks: ['Tambaram', 'Pallavaram', 'Vandalur']
      },
      {
        id: 'SUB-CGL-03',
        name: 'Thiruporur Sub-Division',
        engineerName: 'Er. R. Balasubramanian',
        taluks: ['Thiruporur']
      },
      {
        id: 'SUB-CGL-04',
        name: 'Madurantakam & Cheyyur Sub-Division',
        engineerName: 'Er. M. Sangeetha',
        taluks: ['Madurantakam', 'Cheyyur']
      }
    ]
  }
};

export function getActiveDistrict() {
  return DISTRICT_PROFILES[ACTIVE_DISTRICT_KEY] || DISTRICT_PROFILES.chengalpattu;
}

export function getTalukList(district = getActiveDistrict()) {
  return Object.keys(district.taluks || {});
}

export function getVillagesForTaluk(talukName, district = getActiveDistrict()) {
  return district.taluks?.[talukName]?.villages || [];
}

export function getTalukCoordinates(talukName, district = getActiveDistrict()) {
  return district.taluks?.[talukName]?.center || district.center;
}

export function getEngineerForTaluk(talukName, district = getActiveDistrict()) {
  const sub = district.subdivisions?.find((s) => s.taluks.includes(talukName));
  return sub || district.subdivisions?.[0] || { name: 'District Sub-Division', engineerName: 'Assigned Engineer' };
}
