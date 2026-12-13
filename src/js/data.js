import {
  DEFAULT_EOL_THRESHOLDS,
  DEFAULT_SERVICE_LIFE_BY_CATEGORY,
  getActiveDistrict,
  getTalukList
} from './config.js';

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

export const MAINTENANCE_CATEGORIES = [
  'Interior Painting',
  'Exterior Painting',
  'Roof Maintenance',
  'Waterproofing',
  'Plumbing',
  'Electrical Maintenance',
  'Flooring',
  'General Renovation'
];

export const REQUEST_STATUSES = [
  'Submitted',
  'Under Review',
  'Approved',
  'Rejected',
  'Assigned',
  'Work in Progress',
  'Completed',
  'Verified'
];

export const DEPARTMENTS = [
  'Public Works Department (PWD)',
  'School Education Department',
  'Health and Family Welfare Department',
  'Higher Education Department',
  'Revenue and Disaster Management Department',
  'Home (Police) Department'
];

function getStorageKey() {
  const dist = getActiveDistrict();
  return `tn_smartgov_${dist.key}_lifecycle_db_v3`;
}

export function buildDemoUsers() {
  const dist = getActiveDistrict();
  const sub1 = dist.subdivisions?.[0] || { name: `${dist.name} Sub-Division`, engineerName: 'Er. P. Vigneshwaran' };
  const sub2 = dist.subdivisions?.[1] || sub1;
  const taluk1 = getTalukList(dist)[0] || dist.name;

  return [
    {
      id: 'USR-ADMIN-01',
      username: 'admin',
      email: 'admin@tnsmartgov.demo',
      password: 'Demo@123',
      name: 'Dr. R. Karthikeyan',
      role: 'System Administrator',
      designation: `District Nodal Officer (${dist.name})`,
      division: dist.divisionHeader,
      subdivision: 'All District Sub-Divisions',
      active: true
    },
    {
      id: 'USR-EE-01',
      username: 'ee_district',
      email: `ee.${dist.key}@tnsmartgov.demo`,
      password: 'Demo@123',
      name: 'Er. S. Muruganandam',
      role: 'Executive Engineer',
      designation: `Executive Engineer (${dist.name} Buildings Division)`,
      division: dist.divisionHeader,
      subdivision: 'All District Sub-Divisions',
      active: true
    },
    {
      id: 'USR-AE-01',
      username: 'ae_subdiv1',
      email: `ae.${dist.key}@tnsmartgov.demo`,
      password: 'Demo@123',
      name: sub1.engineerName,
      role: 'Assistant Engineer',
      designation: `Assistant Engineer (${sub1.name})`,
      division: dist.divisionHeader,
      subdivision: sub1.name,
      active: true
    },
    {
      id: 'USR-AE-02',
      username: 'ae_subdiv2',
      email: `ae2.${dist.key}@tnsmartgov.demo`,
      password: 'Demo@123',
      name: sub2.engineerName,
      role: 'Assistant Engineer',
      designation: `Assistant Engineer (${sub2.name})`,
      division: dist.divisionHeader,
      subdivision: sub2.name,
      active: true
    },
    {
      id: 'USR-IH-01',
      username: 'head_school',
      email: `head.school@${dist.key}.demo`,
      password: 'Demo@123',
      name: 'Mrs. T. Revathi',
      role: 'Department / Institution Head',
      designation: `Headmistress — Govt Model HSS, ${taluk1}`,
      division: `${dist.name} Educational District`,
      subdivision: sub1.name,
      active: true
    },
    {
      id: 'USR-CTR-01',
      username: 'contractor',
      email: 'contractor@tnsmartgov.demo',
      password: 'Demo@123',
      name: 'Mr. V. Selvam',
      role: 'Contractor',
      contractorId: `CTR-${dist.code}-001`,
      designation: 'Sri Amman Civil Works Pvt Ltd',
      division: `${dist.name} Empaneled Contractor`,
      subdivision: 'District-wide Execution',
      active: true
    }
  ];
}

function createChengalpattuBuildings(dist) {
  return [
    {
      id: 'TN-CGL-CLR-001',
      name: 'Chengalpattu District Collectorate Complex, Venbakkam (Sample)',
      category: 'Collector Office',
      district: dist.name,
      taluk: 'Chengalpattu',
      village: 'Chengalpattu Town',
      address: 'GST Road, Venbakkam, Chengalpattu - 603111 (Sample Address)',
      department: 'Revenue and Disaster Management Department',
      maintenanceAuthority: 'PWD Buildings Sub-Division, Chengalpattu',
      subdivision: 'Chengalpattu & Tirukalukundram Sub-Division',
      constructionDate: '2019-06-15',
      yearOfConstruction: 2019,
      originalConstructionCost: 42500000,
      floors: 4,
      areaSqFt: 68000,
      constructionAgency: 'TN PWD Buildings Wing (Special Division)',
      structuralSystem: 'RCC Framed Structure',
      expectedServiceLifeYears: 60,
      estimatedEndOfLifeDate: '2079-06-15',
      structuralCondition: 'Good',
      lastStructuralInspectionDate: '2026-08-10',
      nextStructuralInspectionDate: '2027-08-10',
      lifecycleStage: 'In Service',
      demolitionStatus: 'None',
      reconstructionStatus: 'Not Required',
      previousBuildingId: '',
      assignedEngineer: 'Er. P. Vigneshwaran',
      lat: 12.6819,
      lng: 79.9888,
      imageData: ''
    },
    {
      id: 'TN-CGL-HSP-002',
      name: 'Government Medical College & Hospital Block-A, Chengalpattu (Sample)',
      category: 'Hospital',
      district: dist.name,
      taluk: 'Chengalpattu',
      village: 'Chengalpattu Town',
      address: 'GST Road, Near Alagesan Nagar, Chengalpattu - 603001 (Sample Address)',
      department: 'Health and Family Welfare Department',
      maintenanceAuthority: 'PWD Medical Works Sub-Division, Chengalpattu',
      subdivision: 'Chengalpattu & Tirukalukundram Sub-Division',
      constructionDate: '1983-04-20',
      yearOfConstruction: 1983,
      originalConstructionCost: 18500000,
      floors: 4,
      areaSqFt: 64500,
      constructionAgency: 'PWD Medical Works Circle',
      structuralSystem: 'RCC Framed Structure',
      expectedServiceLifeYears: 45,
      estimatedEndOfLifeDate: '2028-04-20',
      structuralCondition: 'Needs Maintenance',
      lastStructuralInspectionDate: '2026-02-15',
      nextStructuralInspectionDate: '2026-12-26',
      lifecycleStage: 'End-of-Life Review',
      demolitionStatus: 'None',
      reconstructionStatus: 'Not Required',
      previousBuildingId: '',
      assignedEngineer: 'Er. P. Vigneshwaran',
      lat: 12.6769,
      lng: 79.9781,
      imageData: ''
    },
    {
      id: 'TN-CGL-SCH-003',
      name: 'Government Higher Secondary School Old Block, Tambaram (Sample)',
      category: 'School',
      district: dist.name,
      taluk: 'Tambaram',
      village: 'Tambaram',
      address: 'Mudichur Road, West Tambaram, Chengalpattu - 600045 (Sample Address)',
      department: 'School Education Department',
      maintenanceAuthority: 'PWD Buildings Sub-Division, Tambaram',
      subdivision: 'Tambaram, Pallavaram & Vandalur Sub-Division',
      constructionDate: '1975-07-10',
      yearOfConstruction: 1975,
      originalConstructionCost: 4800000,
      floors: 2,
      areaSqFt: 28400,
      constructionAgency: 'District Board / PWD Works',
      structuralSystem: 'Load-Bearing Brick Masonry',
      expectedServiceLifeYears: 50,
      estimatedEndOfLifeDate: '2025-07-10',
      structuralCondition: 'Critical – Further Assessment Required',
      lastStructuralInspectionDate: '2026-11-12',
      nextStructuralInspectionDate: '2026-12-20',
      lifecycleStage: 'Demolition Approval Pending',
      demolitionStatus: 'Approval Pending',
      reconstructionStatus: 'Estimate Prepared',
      previousBuildingId: '',
      assignedEngineer: 'Er. K. Deepika',
      lat: 12.9249,
      lng: 80.1000,
      imageData: ''
    },
    {
      id: 'TN-CGL-HSP-004',
      name: 'Government Taluk Hospital & Maternal Care Wing, Chromepet (Sample)',
      category: 'Hospital',
      district: dist.name,
      taluk: 'Pallavaram',
      village: 'Chromepet',
      address: 'GST Road, Chromepet, Pallavaram Taluk, Chengalpattu - 600044 (Sample Address)',
      department: 'Health and Family Welfare Department',
      maintenanceAuthority: 'PWD Medical Works Sub-Division, Tambaram',
      subdivision: 'Tambaram, Pallavaram & Vandalur Sub-Division',
      constructionDate: '2008-03-14',
      yearOfConstruction: 2008,
      originalConstructionCost: 24000000,
      floors: 3,
      areaSqFt: 39200,
      constructionAgency: 'TN Medical Infrastructure Corp',
      structuralSystem: 'RCC Framed Structure',
      expectedServiceLifeYears: 45,
      estimatedEndOfLifeDate: '2053-03-14',
      structuralCondition: 'Satisfactory',
      lastStructuralInspectionDate: '2026-11-25',
      nextStructuralInspectionDate: '2027-05-25',
      lifecycleStage: 'Routine Maintenance',
      demolitionStatus: 'None',
      reconstructionStatus: 'Not Required',
      previousBuildingId: '',
      assignedEngineer: 'Er. K. Deepika',
      lat: 12.9516,
      lng: 80.1462,
      imageData: ''
    },
    {
      id: 'TN-CGL-TLK-005',
      name: 'Vandalur Taluk Revenue Office & Sub-Registrar Complex (Sample)',
      category: 'Taluk Office',
      district: dist.name,
      taluk: 'Vandalur',
      village: 'Guduvancheri',
      address: 'GST Road, Otteri-Vandalur, Chengalpattu - 600048 (Sample Address)',
      department: 'Revenue and Disaster Management Department',
      maintenanceAuthority: 'PWD Buildings Sub-Division, Tambaram',
      subdivision: 'Tambaram, Pallavaram & Vandalur Sub-Division',
      constructionDate: '2014-09-01',
      yearOfConstruction: 2014,
      originalConstructionCost: 16200000,
      floors: 2,
      areaSqFt: 18600,
      constructionAgency: 'PWD Revenue Works Division',
      structuralSystem: 'RCC Framed Structure',
      expectedServiceLifeYears: 50,
      estimatedEndOfLifeDate: '2064-09-01',
      structuralCondition: 'Satisfactory',
      lastStructuralInspectionDate: '2025-11-18',
      nextStructuralInspectionDate: '2026-11-18',
      lifecycleStage: 'Structural Assessment Required',
      demolitionStatus: 'None',
      reconstructionStatus: 'Not Required',
      previousBuildingId: '',
      assignedEngineer: 'Er. K. Deepika',
      lat: 12.8926,
      lng: 80.0819,
      imageData: ''
    },
    {
      id: 'TN-CGL-COL-006',
      name: 'Government Polytechnic Academic & Auditorium Wing, Maraimalai Nagar (Sample)',
      category: 'College',
      district: dist.name,
      taluk: 'Chengalpattu',
      village: 'Maraimalai Nagar',
      address: 'SIPCOT Industrial Corridor, Maraimalai Nagar, Chengalpattu - 603209 (Sample Address)',
      department: 'Higher Education Department',
      maintenanceAuthority: 'PWD Buildings Sub-Division, Chengalpattu',
      subdivision: 'Chengalpattu & Tirukalukundram Sub-Division',
      constructionDate: '1999-05-12',
      yearOfConstruction: 1999,
      originalConstructionCost: 27500000,
      floors: 3,
      areaSqFt: 45200,
      constructionAgency: 'PWD Technical Education Circle',
      structuralSystem: 'Composite Steel & RCC',
      expectedServiceLifeYears: 55,
      estimatedEndOfLifeDate: '2054-05-12',
      structuralCondition: 'Major Repair Required',
      lastStructuralInspectionDate: '2026-10-30',
      nextStructuralInspectionDate: '2027-01-30',
      lifecycleStage: 'Major Renovation',
      demolitionStatus: 'None',
      reconstructionStatus: 'Not Required',
      previousBuildingId: '',
      assignedEngineer: 'Er. P. Vigneshwaran',
      lat: 12.7945,
      lng: 80.0221,
      imageData: ''
    },
    {
      id: 'TN-CGL-SCH-007',
      name: 'Government Boys Higher Secondary School, Tirukalukundram (Sample)',
      category: 'School',
      district: dist.name,
      taluk: 'Tirukalukundram',
      village: 'Tirukalukundram Town',
      address: 'Mahabalipuram Main Road, Tirukalukundram, Chengalpattu - 603109 (Sample Address)',
      department: 'School Education Department',
      maintenanceAuthority: 'PWD Buildings Sub-Division, Chengalpattu',
      subdivision: 'Chengalpattu & Tirukalukundram Sub-Division',
      constructionDate: '1980-06-18',
      yearOfConstruction: 1980,
      originalConstructionCost: 5600000,
      floors: 2,
      areaSqFt: 22100,
      constructionAgency: 'PWD School Infrastructure Wing',
      structuralSystem: 'Load-Bearing Brick Masonry',
      expectedServiceLifeYears: 50,
      estimatedEndOfLifeDate: '2030-06-18',
      structuralCondition: 'Needs Maintenance',
      lastStructuralInspectionDate: '2026-12-01',
      nextStructuralInspectionDate: '2027-06-01',
      lifecycleStage: 'End-of-Life Review',
      demolitionStatus: 'None',
      reconstructionStatus: 'Not Required',
      previousBuildingId: '',
      assignedEngineer: 'Er. P. Vigneshwaran',
      lat: 12.6132,
      lng: 80.0581,
      imageData: ''
    },
    {
      id: 'TN-CGL-POL-008',
      name: 'Thiruporur Coastal & Highway Police Station Complex (Sample)',
      category: 'Police Station',
      district: dist.name,
      taluk: 'Thiruporur',
      village: 'Thiruporur Town',
      address: 'OMR Main Road, Thiruporur, Chengalpattu - 603110 (Sample Address)',
      department: 'Home (Police) Department',
      maintenanceAuthority: 'PWD Buildings Sub-Division, Thiruporur',
      subdivision: 'Thiruporur Sub-Division',
      constructionDate: '2024-02-10',
      yearOfConstruction: 2024,
      originalConstructionCost: 19500000,
      floors: 2,
      areaSqFt: 12400,
      constructionAgency: 'TN Police Housing Corporation',
      structuralSystem: 'RCC Framed Structure',
      expectedServiceLifeYears: 50,
      estimatedEndOfLifeDate: '2074-02-10',
      structuralCondition: 'Good',
      lastStructuralInspectionDate: '2026-09-14',
      nextStructuralInspectionDate: '2027-09-14',
      lifecycleStage: 'Newly Constructed',
      demolitionStatus: 'None',
      reconstructionStatus: 'Not Required',
      previousBuildingId: '',
      assignedEngineer: 'Er. R. Balasubramanian',
      lat: 12.7245,
      lng: 80.1888,
      imageData: ''
    },
    {
      id: 'TN-CGL-GOV-009',
      name: 'Cheyyur Panchayat Union Old Block (Demolished Site) (Sample)',
      category: 'Government Office',
      district: dist.name,
      taluk: 'Cheyyur',
      village: 'Cheyyur Town',
      address: 'ECR Link Road, Cheyyur, Chengalpattu - 603302 (Sample Address)',
      department: 'Public Works Department (PWD)',
      maintenanceAuthority: 'PWD Buildings Sub-Division, Madurantakam',
      subdivision: 'Madurantakam & Cheyyur Sub-Division',
      constructionDate: '1970-03-05',
      yearOfConstruction: 1970,
      originalConstructionCost: 3200000,
      floors: 1,
      areaSqFt: 11200,
      constructionAgency: 'PWD Coastal Works',
      structuralSystem: 'Load-Bearing Brick Masonry',
      expectedServiceLifeYears: 50,
      estimatedEndOfLifeDate: '2020-03-05',
      structuralCondition: 'Critical – Further Assessment Required',
      lastStructuralInspectionDate: '2026-03-10',
      nextStructuralInspectionDate: '',
      lifecycleStage: 'Reconstruction In Progress',
      demolitionStatus: 'Demolished',
      reconstructionStatus: 'In Progress',
      previousBuildingId: '',
      assignedEngineer: 'Er. M. Sangeetha',
      lat: 12.3533,
      lng: 80.0029,
      imageData: ''
    },
    {
      id: 'TN-CGL-SCH-010',
      name: 'Government Girls Higher Secondary School, Madurantakam (Sample)',
      category: 'School',
      district: dist.name,
      taluk: 'Madurantakam',
      village: 'Madurantakam Town',
      address: 'Hospital Road, Madurantakam, Chengalpattu - 603306 (Sample Address)',
      department: 'School Education Department',
      maintenanceAuthority: 'PWD Buildings Sub-Division, Madurantakam',
      subdivision: 'Madurantakam & Cheyyur Sub-Division',
      constructionDate: '1997-08-22',
      yearOfConstruction: 1997,
      originalConstructionCost: 9800000,
      floors: 2,
      areaSqFt: 20800,
      constructionAgency: 'PWD School Infrastructure Wing',
      structuralSystem: 'RCC Framed Structure',
      expectedServiceLifeYears: 50,
      estimatedEndOfLifeDate: '2047-08-22',
      structuralCondition: 'Good',
      lastStructuralInspectionDate: '2026-10-02',
      nextStructuralInspectionDate: '2027-10-02',
      lifecycleStage: 'In Service',
      demolitionStatus: 'None',
      reconstructionStatus: 'Not Required',
      previousBuildingId: '',
      assignedEngineer: 'Er. M. Sangeetha',
      lat: 12.5097,
      lng: 79.8834,
      imageData: ''
    }
  ];
}

function createSeedData() {
  const dist = getActiveDistrict();
  const buildings = createChengalpattuBuildings(dist);

  return {
    districtKey: dist.key,
    districtName: dist.name,
    settings: {
      reminderDays: 30,
      eolWarningYears: DEFAULT_EOL_THRESHOLDS.warningYears,
      eolCriticalYears: DEFAULT_EOL_THRESHOLDS.criticalYears,
      serviceLifeByCategory: { ...DEFAULT_SERVICE_LIFE_BY_CATEGORY },
      departmentName: dist.divisionHeader,
      portalNotice: `Demonstration Data for ${dist.name} District, ${dist.state}, ${dist.country} — Illustrative lifecycle & maintenance prototype`
    },
    users: buildDemoUsers(),
    buildings,
    schedules: [
      {
        id: 'SCH-2026-0001',
        buildingId: 'TN-CGL-SCH-003',
        category: 'Interior Painting',
        lastCompletedDate: '2022-06-15',
        intervalValue: 5,
        intervalUnit: 'years',
        nextDueDate: '2027-06-15',
        estimatedCost: 420000,
        assignedEngineer: 'Er. K. Deepika',
        remarks: 'Classroom blocks A & B 5-year cycle.',
        completed: false
      },
      {
        id: 'SCH-2026-0002',
        buildingId: 'TN-CGL-SCH-003',
        category: 'Roof Maintenance',
        lastCompletedDate: '2024-10-10',
        intervalValue: 2,
        intervalUnit: 'years',
        nextDueDate: '2026-10-10',
        estimatedCost: 310000,
        assignedEngineer: 'Er. K. Deepika',
        remarks: 'Pre-monsoon terrace slab sealing overdue.',
        completed: false
      },
      {
        id: 'SCH-2026-0003',
        buildingId: 'TN-CGL-HSP-002',
        category: 'Electrical Maintenance',
        lastCompletedDate: '2026-06-22',
        intervalValue: 6,
        intervalUnit: 'months',
        nextDueDate: '2026-12-22',
        estimatedCost: 275000,
        assignedEngineer: 'Er. P. Vigneshwaran',
        remarks: 'Hospital ICU backup panel & earthing cycle due soon.',
        completed: false
      },
      {
        id: 'SCH-2026-0004',
        buildingId: 'TN-CGL-HSP-004',
        category: 'Plumbing',
        lastCompletedDate: '2026-05-05',
        intervalValue: 6,
        intervalUnit: 'months',
        nextDueDate: '2026-11-05',
        estimatedCost: 185000,
        assignedEngineer: 'Er. K. Deepika',
        remarks: 'Maternal care wing riser pipeline check overdue.',
        completed: false
      },
      {
        id: 'SCH-2026-0005',
        buildingId: 'TN-CGL-CLR-001',
        category: 'Exterior Painting',
        lastCompletedDate: '2022-01-02',
        intervalValue: 5,
        intervalUnit: 'years',
        nextDueDate: '2027-01-02',
        estimatedCost: 690000,
        assignedEngineer: 'Er. P. Vigneshwaran',
        remarks: 'Collectorate main facade weather-coat due soon.',
        completed: false
      },
      {
        id: 'SCH-2026-0006',
        buildingId: 'TN-CGL-TLK-005',
        category: 'Waterproofing',
        lastCompletedDate: '2023-11-18',
        intervalValue: 3,
        intervalUnit: 'years',
        nextDueDate: '2026-11-18',
        estimatedCost: 240000,
        assignedEngineer: 'Er. K. Deepika',
        remarks: 'Vandalur Taluk record room terrace waterproofing overdue.',
        completed: false
      },
      {
        id: 'SCH-2026-0007',
        buildingId: 'TN-CGL-POL-008',
        category: 'Flooring',
        lastCompletedDate: '2026-09-14',
        intervalValue: 5,
        intervalUnit: 'years',
        nextDueDate: '2031-09-14',
        estimatedCost: 115000,
        assignedEngineer: 'Er. R. Balasubramanian',
        remarks: 'Station reception vitrified flooring verified completed.',
        completed: true
      },
      {
        id: 'SCH-2026-0008',
        buildingId: 'TN-CGL-COL-006',
        category: 'General Renovation',
        lastCompletedDate: '2020-08-12',
        intervalValue: 6,
        intervalUnit: 'years',
        nextDueDate: '2026-08-12',
        estimatedCost: 1250000,
        assignedEngineer: 'Er. P. Vigneshwaran',
        remarks: 'Polytechnic auditorium ceiling renovation overdue.',
        completed: false
      },
      {
        id: 'SCH-2026-0009',
        buildingId: 'TN-CGL-SCH-010',
        category: 'Exterior Painting',
        lastCompletedDate: '2026-10-02',
        intervalValue: 4,
        intervalUnit: 'years',
        nextDueDate: '2030-10-02',
        estimatedCost: 340000,
        assignedEngineer: 'Er. M. Sangeetha',
        remarks: 'Completed and verified by Madurantakam sub-division engineer.',
        completed: true
      }
    ],
    maintenanceHistory: [
      {
        id: 'MH-2026-0001',
        buildingId: 'TN-CGL-SCH-010',
        category: 'Exterior Painting',
        completedDate: '2026-10-02',
        cost: 328000,
        contractorName: 'Palar Civil & Infra Builders',
        verifiedBy: 'Er. M. Sangeetha',
        remarks: 'Two-coat weather-shield acrylic exterior painting verified.'
      },
      {
        id: 'MH-2026-0002',
        buildingId: 'TN-CGL-POL-008',
        category: 'Flooring',
        completedDate: '2026-09-14',
        cost: 112500,
        contractorName: 'Sri Amman Civil Works Pvt Ltd',
        verifiedBy: 'Er. R. Balasubramanian',
        remarks: 'Heavy-duty vitrified tile replacement in public reception.'
      },
      {
        id: 'MH-2025-0003',
        buildingId: 'TN-CGL-HSP-002',
        category: 'Waterproofing',
        completedDate: '2025-11-19',
        cost: 410000,
        contractorName: 'Sri Amman Civil Works Pvt Ltd',
        verifiedBy: 'Er. P. Vigneshwaran',
        remarks: 'Terrace slab polymer coating across Ward 1-4.'
      }
    ],
    inspections: [
      {
        id: 'INSP-2026-0001',
        buildingId: 'TN-CGL-SCH-003',
        inspectionDate: '2026-11-12',
        inspectionType: 'Special End-of-Life Audit',
        inspectorName: 'Er. K. Deepika',
        structuralCondition: 'Critical – Further Assessment Required',
        foundationCondition: 'Minor settlement cracks along north plinth apron',
        columnBeamCondition: 'Load-bearing brick piers show mortar erosion; lintel spalling in Room 204',
        roofCondition: 'Madras terrace & RCC patch slab severe dampness and reinforcement exposure',
        wallCracksLeakage: 'Diagonal shear cracks & active rainwater seepage in 3 classrooms',
        corrosionDeterioration: 'Exposed corroded rebar in 2nd floor corridor beam soffit',
        observations: 'Old 1975 block has completed 51 years; structural rehabilitation cost exceeds 65% of replacement value.',
        recommendedAction: 'Demolition consideration',
        approvalStatus: 'Approved',
        nextInspectionDate: '2026-12-20',
        supportingReportName: 'CGL_Tambaram_Structural_Audit_2026.pdf',
        photoName: 'tambaram_old_block_slab_sample.jpg',
        photoData: ''
      },
      {
        id: 'INSP-2026-0002',
        buildingId: 'TN-CGL-HSP-004',
        inspectionDate: '2026-11-25',
        inspectionType: 'Complaint Verification',
        inspectorName: 'Er. K. Deepika',
        structuralCondition: 'Satisfactory',
        foundationCondition: 'Sound — no settlement',
        columnBeamCondition: 'RCC columns & beams in good condition',
        roofCondition: 'Good waterproofing integrity',
        wallCracksLeakage: 'Localized dampness around plumbing shaft wall only',
        corrosionDeterioration: 'Old GI vertical plumbing riser corroded at joints',
        observations: 'Structural frame is sound; plumbing riser replacement resolves seepage.',
        recommendedAction: 'Routine maintenance',
        approvalStatus: 'Approved',
        nextInspectionDate: '2027-05-25',
        supportingReportName: 'Chromepet_Plumbing_Check.pdf',
        photoName: '',
        photoData: ''
      },
      {
        id: 'INSP-2026-0003',
        buildingId: 'TN-CGL-COL-006',
        inspectionDate: '2026-10-30',
        inspectionType: 'Routine Structural',
        inspectorName: 'Er. P. Vigneshwaran',
        structuralCondition: 'Major Repair Required',
        foundationCondition: 'Good',
        columnBeamCondition: 'Steel roof trusses show surface oxidation near gutters',
        roofCondition: 'Acoustic ceiling grid sagging; sheet fasteners loose',
        wallCracksLeakage: 'Minor hairline plaster cracks on east gable wall',
        corrosionDeterioration: 'Moderate rusting on auditorium truss end plates',
        observations: 'Requires comprehensive major renovation of roof truss & electrical mains.',
        recommendedAction: 'Major renovation',
        approvalStatus: 'Pending Review',
        nextInspectionDate: '2027-01-30',
        supportingReportName: 'MMNagar_Polytechnic_Inspection.pdf',
        photoName: '',
        photoData: ''
      },
      {
        id: 'INSP-2026-0004',
        buildingId: 'TN-CGL-HSP-002',
        inspectionDate: '2026-02-15',
        inspectionType: 'Special End-of-Life Audit',
        inspectorName: 'Er. P. Vigneshwaran',
        structuralCondition: 'Needs Maintenance',
        foundationCondition: 'Stable',
        columnBeamCondition: 'Minor cover spalling in balcony cantilever',
        roofCondition: 'Requires periodic weatherproof coat renewal',
        wallCracksLeakage: 'Minimal hairline shrinkage cracks',
        corrosionDeterioration: 'Mild reinforcement corrosion in west parapet',
        observations: 'Approaching 45-year illustrative service life in 2028; detailed NDT test planned.',
        recommendedAction: 'Detailed structural assessment',
        approvalStatus: 'Approved',
        nextInspectionDate: '2026-12-26',
        supportingReportName: 'CGL_GH_EndOfLife_Review.pdf',
        photoName: '',
        photoData: ''
      }
    ],
    demolitions: [
      {
        id: 'DEM-2026-0001',
        buildingId: 'TN-CGL-SCH-003',
        structuralAssessmentRef: 'INSP-2026-0001',
        engineerAssessment:
          '51-year-old load-bearing masonry block exhibiting exposed corroded beam reinforcement, roof slab distress, and shear cracks.',
        justification:
          'Student safety priority; retrofit cost exceeds 65% of new RCC classroom block construction cost.',
        supportingReport: 'CGL_Tambaram_Structural_Audit_2026.pdf',
        photoName: 'tambaram_old_block_slab_sample.jpg',
        photoData: '',
        approvalStatus: 'Approval Pending',
        approvalAuthority: 'District Collector & Chief Engineer (Buildings), PWD',
        approvalDate: '',
        contractorId: 'CTR-CGL-001',
        contractorName: 'Sri Amman Civil Works Pvt Ltd',
        estimatedCost: 480000,
        actualCost: 0,
        startDate: '',
        completionDate: '',
        completionReport: ''
      },
      {
        id: 'DEM-2026-0002',
        buildingId: 'TN-CGL-GOV-009',
        structuralAssessmentRef: 'INSP-HIST-009',
        engineerAssessment:
          '56-year-old coastal masonry office structure declared unserviceable after PWD structural stability review.',
        justification:
          'Severe saline corrosion & foundation settlement; approved for demolition and modern 2-storey office reconstruction.',
        supportingReport: 'Cheyyur_Stability_Certificate_2026.pdf',
        photoName: 'cheyyur_old_office_sample.jpg',
        photoData: '',
        approvalStatus: 'Demolished',
        approvalAuthority: 'Chief Engineer (Buildings), Chennai Region, PWD',
        approvalDate: '2026-04-12',
        contractorId: 'CTR-CGL-002',
        contractorName: 'Palar Civil & Infra Builders',
        estimatedCost: 390000,
        actualCost: 375000,
        startDate: '2026-05-02',
        completionDate: '2026-06-18',
        completionReport: 'Site cleared, salvageable steel/timber handed over to PWD stores, site ready for reconstruction.'
      }
    ],
    reconstructions: [
      {
        id: 'REC-2026-0001',
        originalBuildingId: 'TN-CGL-GOV-009',
        demolitionId: 'DEM-2026-0002',
        department: 'Public Works Department (PWD)',
        siteLocation: 'Cheyyur Town, Cheyyur Taluk, Chengalpattu District',
        taluk: 'Cheyyur',
        village: 'Cheyyur Town',
        proposedBuildingType: 'Government Office',
        proposedFloors: 2,
        proposedAreaSqFt: 16500,
        estimatedCost: 24500000,
        approvedBudget: 23800000,
        contractorId: 'CTR-CGL-002',
        contractorName: 'Palar Civil & Infra Builders',
        tenderStatus: 'In Progress',
        startDate: '2026-07-15',
        expectedCompletionDate: '2027-03-30',
        actualCompletionDate: '',
        progress: 55,
        inspectionHistory: [
          { date: '2026-08-20', note: 'RCC footing & plinth beam cube strength verified (M25).' },
          { date: '2026-11-10', note: 'Ground floor roof slab concreting completed; 1st floor columns raised.' }
        ],
        photoName: 'cheyyur_new_office_slab_sample.jpg',
        photoData: '',
        completionCertificate: '',
        registeredNewBuildingId: ''
      }
    ],
    complaints: [
      {
        id: 'CMP-2026-0001',
        buildingId: 'TN-CGL-SCH-007',
        category: 'Roof Maintenance',
        description: 'Water seepage in Room 204 and 205 ceilings during northeast monsoon rain.',
        date: '2026-11-10',
        submittedBy: 'HM Office, Tirukalukundram',
        contact: '+91 98400 40001',
        estimatedCost: 310000,
        approvedBudget: 295000,
        status: 'Approved',
        remarks: `Approved by EE (${dist.name} Division) for ₹2,95,000.`
      },
      {
        id: 'CMP-2026-0002',
        buildingId: 'TN-CGL-HSP-004',
        category: 'Plumbing',
        description: 'Pipe leakage in Maternal Care Wing shaft affecting 2nd floor utility room.',
        date: '2026-11-23',
        submittedBy: 'Medical Officer Office, Chromepet',
        contact: '+91 94440 22310',
        estimatedCost: 185000,
        approvedBudget: 180000,
        status: 'Work in Progress',
        remarks: 'Assigned to Sri Amman Civil Works Pvt Ltd (WO-2026-0001).'
      },
      {
        id: 'CMP-2026-0003',
        buildingId: 'TN-CGL-COL-006',
        category: 'General Renovation',
        description: 'Auditorium acoustic ceiling panels sagging and switchboard tripping.',
        date: '2026-10-28',
        submittedBy: 'Principal Office, Maraimalai Nagar',
        contact: '+91 94430 88211',
        estimatedCost: 1250000,
        approvedBudget: 0,
        status: 'Under Review',
        remarks: 'Under Executive Engineer technical scrutiny.'
      },
      {
        id: 'CMP-2026-0004',
        buildingId: 'TN-CGL-CLR-001',
        category: 'Electrical Maintenance',
        description: 'Revenue Wing DB panel breaker tripping under peak AC load.',
        date: '2026-12-04',
        submittedBy: 'Collectorate Estate Officer',
        contact: '+91 98400 40009',
        estimatedCost: 95000,
        approvedBudget: 0,
        status: 'Submitted',
        remarks: 'Registered; pending Assistant Engineer site inspection.'
      }
    ],
    contractors: [
      {
        id: 'CTR-CGL-001',
        companyName: 'Sri Amman Civil Works Pvt Ltd',
        contactPerson: 'Mr. V. Selvam',
        phone: '+91 98400 50001',
        email: 'contractor@tnsmartgov.demo',
        address: `42, GST Road, ${dist.name} - 603001`,
        registrationNo: `PWD-${dist.code}-CLS1-0842`,
        specialization: 'Waterproofing, Plumbing, Demolition & Structural Repairs',
        status: 'Active'
      },
      {
        id: 'CTR-CGL-002',
        companyName: 'Palar Civil & Infra Builders',
        contactPerson: 'Mr. S. Pandiyarajan',
        phone: '+91 94421 77410',
        email: 'palar.builders@tnsmartgov.demo',
        address: `18, Mudichur Road, Tambaram, ${dist.name} - 600045`,
        registrationNo: `PWD-${dist.code}-CLS1-0319`,
        specialization: 'New Reconstruction, Painting & Roofing',
        status: 'Active'
      },
      {
        id: 'CTR-CGL-003',
        companyName: 'Mamallapuram Electrical & Renovation Co.',
        contactPerson: 'Er. R. Palanisamy',
        phone: '+91 98422 31094',
        email: 'mamallai.elec@tnsmartgov.demo',
        address: `77, OMR Main Road, Thiruporur, ${dist.name} - 603110`,
        registrationNo: `PWD-${dist.code}-CLS2-1105`,
        specialization: 'Electrical & General Renovation Works',
        status: 'Active'
      }
    ],
    workOrders: [
      {
        id: 'WO-2026-0001',
        complaintId: 'CMP-2026-0002',
        buildingId: 'TN-CGL-HSP-004',
        category: 'Plumbing',
        contractorId: 'CTR-CGL-001',
        contractorName: 'Sri Amman Civil Works Pvt Ltd',
        assignedDate: '2026-11-27',
        targetDate: '2026-12-20',
        approvedBudget: 180000,
        progress: 65,
        status: 'Work in Progress',
        notes: 'New CPVC riser installed; pressure test scheduled.'
      },
      {
        id: 'WO-2026-0002',
        complaintId: 'CMP-2026-0001',
        buildingId: 'TN-CGL-SCH-007',
        category: 'Roof Maintenance',
        contractorId: 'CTR-CGL-001',
        contractorName: 'Sri Amman Civil Works Pvt Ltd',
        assignedDate: '2026-12-02',
        targetDate: '2026-12-28',
        approvedBudget: 295000,
        progress: 25,
        status: 'Work in Progress',
        notes: 'Terrace surface cleaning and crack routing started.'
      },
      {
        id: 'WO-2026-0003',
        complaintId: '',
        buildingId: 'TN-CGL-SCH-010',
        category: 'Exterior Painting',
        contractorId: 'CTR-CGL-002',
        contractorName: 'Palar Civil & Infra Builders',
        assignedDate: '2026-08-26',
        targetDate: '2026-10-05',
        approvedBudget: 335000,
        progress: 100,
        status: 'Verified',
        notes: 'Exterior weather shield painting verified completed.'
      }
    ],
    expenditures: [
      {
        id: 'EXP-2026-0001',
        workOrderId: 'WO-2026-0001',
        buildingId: 'TN-CGL-HSP-004',
        department: 'Health and Family Welfare Department',
        district: dist.name,
        taluk: 'Pallavaram',
        financialYear: '2026-27',
        month: 'Nov 2026',
        estimatedCost: 185000,
        approvedBudget: 180000,
        actualExpenditure: 115000,
        paymentStatus: 'Partial Certified (Demo)'
      },
      {
        id: 'EXP-2026-0002',
        workOrderId: 'WO-2026-0002',
        buildingId: 'TN-CGL-SCH-007',
        department: 'School Education Department',
        district: dist.name,
        taluk: 'Tirukalukundram',
        financialYear: '2026-27',
        month: 'Dec 2026',
        estimatedCost: 310000,
        approvedBudget: 295000,
        actualExpenditure: 85000,
        paymentStatus: 'Budget Approved'
      },
      {
        id: 'EXP-2026-0003',
        workOrderId: 'WO-2026-0003',
        buildingId: 'TN-CGL-SCH-010',
        department: 'School Education Department',
        district: dist.name,
        taluk: 'Madurantakam',
        financialYear: '2026-27',
        month: 'Oct 2026',
        estimatedCost: 340000,
        approvedBudget: 335000,
        actualExpenditure: 328000,
        paymentStatus: 'Final Bill Cleared (Demo)'
      },
      {
        id: 'EXP-2026-0004',
        workOrderId: 'DEM-2026-0002',
        buildingId: 'TN-CGL-GOV-009',
        department: 'Public Works Department (PWD)',
        district: dist.name,
        taluk: 'Cheyyur',
        financialYear: '2026-27',
        month: 'Jun 2026',
        estimatedCost: 390000,
        approvedBudget: 390000,
        actualExpenditure: 375000,
        paymentStatus: 'Final Bill Cleared (Demo)'
      },
      {
        id: 'EXP-2026-0005',
        workOrderId: 'REC-2026-0001',
        buildingId: 'TN-CGL-GOV-009',
        department: 'Public Works Department (PWD)',
        district: dist.name,
        taluk: 'Cheyyur',
        financialYear: '2026-27',
        month: 'Nov 2026',
        estimatedCost: 24500000,
        approvedBudget: 23800000,
        actualExpenditure: 12900000,
        paymentStatus: 'Partial Certified (Demo)'
      }
    ],
    activities: [
      { id: 'ACT-1', time: '2026-12-07 16:40', actor: 'Sri Amman Civil Works', action: 'Updated WO-2026-0001 progress to 65%', target: 'TN-CGL-HSP-004' },
      { id: 'ACT-2', time: '2026-12-04 14:15', actor: 'Collectorate Estate Officer', action: 'Submitted Complaint CMP-2026-0004', target: 'TN-CGL-CLR-001' },
      { id: 'ACT-3', time: '2026-11-12 15:20', actor: 'Er. K. Deepika', action: 'Logged End-of-Life Audit INSP-2026-0001 (Demolition Consideration)', target: 'TN-CGL-SCH-003' },
      { id: 'ACT-4', time: '2026-11-10 11:30', actor: 'Er. M. Sangeetha', action: 'Updated Reconstruction REC-2026-0001 progress to 55%', target: 'TN-CGL-GOV-009' },
      { id: 'ACT-5', time: '2026-06-18 17:10', actor: 'Palar Civil & Infra Builders', action: 'Completed Demolition DEM-2026-0002', target: 'TN-CGL-GOV-009' }
    ]
  };
}

export function loadDB() {
  const key = getStorageKey();
  const dist = getActiveDistrict();
  try {
    const raw = localStorage.getItem(key);
    if (raw) {
      const parsed = JSON.parse(raw);
      if (parsed && parsed.districtKey === dist.key && Array.isArray(parsed.buildings)) {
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
    localStorage.setItem(getStorageKey(), JSON.stringify(db));
  } catch (err) {
    console.warn('Failed to save DB to localStorage:', err);
  }
}

export function resetDB() {
  const fresh = createSeedData();
  saveDB(fresh);
  return fresh;
}

// District-scoped getters
export function getDistrictBuildings(db) {
  const dist = getActiveDistrict();
  return db.buildings.filter((b) => b.district === dist.name);
}

export function getDistrictBuildingIds(db) {
  return new Set(getDistrictBuildings(db).map((b) => b.id));
}

export function getDistrictSchedules(db) {
  const ids = getDistrictBuildingIds(db);
  return db.schedules.filter((s) => ids.has(s.buildingId));
}

export function getDistrictInspections(db) {
  const ids = getDistrictBuildingIds(db);
  return db.inspections.filter((i) => ids.has(i.buildingId));
}

export function getDistrictComplaints(db) {
  const ids = getDistrictBuildingIds(db);
  return db.complaints.filter((c) => ids.has(c.buildingId));
}

export function getDistrictWorkOrders(db) {
  const ids = getDistrictBuildingIds(db);
  return db.workOrders.filter((w) => ids.has(w.buildingId));
}

export function getDistrictExpenditures(db) {
  const ids = getDistrictBuildingIds(db);
  return db.expenditures.filter((e) => ids.has(e.buildingId));
}

export function getDistrictDemolitions(db) {
  const ids = getDistrictBuildingIds(db);
  return (db.demolitions || []).filter((d) => ids.has(d.buildingId));
}

export function getDistrictReconstructions(db) {
  const ids = getDistrictBuildingIds(db);
  return (db.reconstructions || []).filter((r) => ids.has(r.originalBuildingId));
}

export function logActivity(db, actorName, action, target) {
  const d = new Date();
  const stamp = `${formatDateISO(d)} ${String(d.getHours()).padStart(2, '0')}:${String(d.getMinutes()).padStart(2, '0')}`;
  db.activities.unshift({
    id: `ACT-${Date.now()}`,
    time: stamp,
    actor: actorName || 'Portal User',
    action,
    target
  });
  if (db.activities.length > 50) db.activities.length = 50;
}

// Deterministic Date Helpers
export function parseISODate(dateStr) {
  if (!dateStr) return null;
  const [y, m, d] = dateStr.split('-').map(Number);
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

export function formatDisplayDate(dateStr) {
  const dt = parseISODate(dateStr);
  if (!dt) return '—';
  return dt.toLocaleDateString('en-IN', { day: '2-digit', month: 'short', year: 'numeric' });
}

export function calculateNextDueDate(lastDateStr, intervalValue, intervalUnit = 'years') {
  const base = parseISODate(lastDateStr);
  const val = Number(intervalValue);
  if (!base || !val || val <= 0) return '';
  const targetDay = base.getDate();
  const res = new Date(base.getFullYear(), base.getMonth(), 1);
  if (intervalUnit === 'months') {
    res.setMonth(res.getMonth() + val);
  } else {
    res.setFullYear(res.getFullYear() + val);
  }
  const maxDay = new Date(res.getFullYear(), res.getMonth() + 1, 0).getDate();
  res.setDate(Math.min(targetDay, maxDay));
  return formatDateISO(res);
}

export function getDaysBetween(fromStr, toStr) {
  const f = parseISODate(fromStr);
  const t = parseISODate(toStr);
  if (!f || !t) return null;
  return Math.round((t.getTime() - f.getTime()) / (24 * 60 * 60 * 1000));
}

export function computeScheduleStatus(schedule, reminderDays = 30) {
  if (schedule.completed) return 'Completed';
  const due =
    schedule.nextDueDate ||
    calculateNextDueDate(schedule.lastCompletedDate, schedule.intervalValue, schedule.intervalUnit);
  const delta = getDaysBetween(getTodayISO(), due);
  if (delta === null) return 'Upcoming';
  if (delta < 0) return 'Overdue';
  if (delta <= Number(reminderDays)) return 'Due Soon';
  return 'Upcoming';
}

export function getBuildingStatus(buildingId, db) {
  const reminderDays = db.settings?.reminderDays ?? 30;
  const list = db.schedules.filter((s) => s.buildingId === buildingId);
  if (!list.length) return 'Upcoming';
  const statuses = list.map((s) => computeScheduleStatus(s, reminderDays));
  if (statuses.includes('Overdue')) return 'Overdue';
  if (statuses.includes('Due Soon')) return 'Due Soon';
  if (statuses.includes('Upcoming')) return 'Upcoming';
  return 'Completed';
}

// Deterministic Building Lifecycle Calculations
export function calculateBuildingAge(building, referenceDateStr = getTodayISO()) {
  const ref = parseISODate(referenceDateStr) || new Date();
  if (building.constructionDate) {
    const c = parseISODate(building.constructionDate);
    if (c) {
      let age = ref.getFullYear() - c.getFullYear();
      const mDiff = ref.getMonth() - c.getMonth();
      if (mDiff < 0 || (mDiff === 0 && ref.getDate() < c.getDate())) {
        age -= 1;
      }
      return Math.max(0, age);
    }
  }
  const yr = Number(building.yearOfConstruction);
  if (!yr) return 0;
  return Math.max(0, ref.getFullYear() - yr);
}

export function calculateEndOfLifeDate(constructionDate, yearOfConstruction, expectedServiceLifeYears) {
  const life = Number(expectedServiceLifeYears) || 50;
  if (constructionDate) {
    return calculateNextDueDate(constructionDate, life, 'years');
  }
  const yr = Number(yearOfConstruction) || 2000;
  return `${yr + life}-01-01`;
}

export function calculateRemainingServiceLife(building, referenceDateStr = getTodayISO()) {
  const eolStr =
    building.estimatedEndOfLifeDate ||
    calculateEndOfLifeDate(building.constructionDate, building.yearOfConstruction, building.expectedServiceLifeYears);
  const days = getDaysBetween(referenceDateStr, eolStr);
  if (days === null) return null;
  return Number((days / 365.25).toFixed(1));
}

export function getEndOfLifeWarningLevel(building, settings = {}) {
  if (['Demolished', 'Reconstruction In Progress', 'Reconstruction Completed'].includes(building.lifecycleStage)) {
    return { level: 'Closed', badge: 'Within Service Life', isApproaching: false };
  }
  const warnYrs = Number(settings.eolWarningYears ?? DEFAULT_EOL_THRESHOLDS.warningYears);
  const critYrs = Number(settings.eolCriticalYears ?? DEFAULT_EOL_THRESHOLDS.criticalYears);
  const rem = calculateRemainingServiceLife(building);
  if (rem === null) return { level: 'Normal', badge: 'Within Service Life', isApproaching: false };
  if (rem <= critYrs) {
    return {
      level: 'Critical',
      badge: 'Critical Limit',
      isApproaching: true,
      remainingYears: rem
    };
  }
  if (rem <= warnYrs) {
    return {
      level: 'Warning',
      badge: 'Approaching Limit',
      isApproaching: true,
      remainingYears: rem
    };
  }
  return {
    level: 'Normal',
    badge: 'Within Service Life',
    isApproaching: false,
    remainingYears: rem
  };
}

export function getStructuralInspectionStatus(building, reminderDays = 30) {
  if (!building.nextStructuralInspectionDate || building.lifecycleStage === 'Demolished') {
    return 'Scheduled';
  }
  const delta = getDaysBetween(getTodayISO(), building.nextStructuralInspectionDate);
  if (delta === null) return 'Scheduled';
  if (delta < 0) return 'Overdue';
  if (delta <= Number(reminderDays)) return 'Due Soon';
  return 'Scheduled';
}

export function generateBuildingId(category, buildings) {
  const dist = getActiveDistrict();
  const catMap = {
    School: 'SCH',
    Hospital: 'HSP',
    College: 'COL',
    'Collector Office': 'CLR',
    'Taluk Office': 'TLK',
    'Police Station': 'POL',
    'Government Office': 'GOV',
    Other: 'OTH'
  };
  const prefix = `TN-${dist.code}-${catMap[category] || 'OTH'}`;
  let seq = buildings.filter((b) => b.id.startsWith(prefix)).length + 1;
  let candidate = `${prefix}-${String(seq).padStart(3, '0')}`;
  while (buildings.some((b) => b.id === candidate)) {
    seq += 1;
    candidate = `${prefix}-${String(seq).padStart(3, '0')}`;
  }
  return candidate;
}

export function generateNextId(prefix, list) {
  const year = new Date().getFullYear();
  const base = `${prefix}-${year}-`;
  let maxN = 0;
  list.forEach((item) => {
    if (item.id && item.id.startsWith(base)) {
      const n = Number(item.id.slice(base.length));
      if (!Number.isNaN(n) && n > maxN) maxN = n;
    }
  });
  return `${base}${String(maxN + 1).padStart(4, '0')}`;
}

export function formatINR(amount) {
  return new Intl.NumberFormat('en-IN', {
    style: 'currency',
    currency: 'INR',
    maximumFractionDigits: 0
  }).format(Number(amount) || 0);
}
