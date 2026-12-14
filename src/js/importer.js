import * as pdfjsLib from 'pdfjs-dist';
import pdfWorkerUrl from 'pdfjs-dist/build/pdf.worker.min.mjs?url';
import { createWorker } from 'tesseract.js';
import * as XLSX from 'xlsx';
import { getActiveDistrict, getTalukList } from './config.js';
import { BUILDING_CATEGORIES, RENOVATION_WORK_ITEMS } from './data.js';

pdfjsLib.GlobalWorkerOptions.workerSrc = pdfWorkerUrl;

const MONTH_MAP = {
  jan: '01',
  january: '01',
  feb: '02',
  february: '02',
  mar: '03',
  march: '03',
  apr: '04',
  april: '04',
  may: '05',
  jun: '06',
  june: '06',
  jul: '07',
  july: '07',
  aug: '08',
  august: '08',
  sep: '09',
  sept: '09',
  september: '09',
  oct: '10',
  october: '10',
  nov: '11',
  november: '11',
  dec: '12',
  december: '12'
};

export function normalizeDateString(value) {
  if (value === null || value === undefined || value === '') return '';

  if (typeof value === 'number' && Number.isFinite(value) && value > 1000 && value < 100000) {
    const parsed = XLSX.SSF.parse_date_code(value);
    if (parsed && parsed.y && parsed.m && parsed.d) {
      return `${String(parsed.y).padStart(4, '0')}-${String(parsed.m).padStart(2, '0')}-${String(parsed.d).padStart(2, '0')}`;
    }
  }

  const str = String(value).trim();
  if (!str || str === '—' || str === '-') return '';

  // YYYY-MM-DD or YYYY/MM/DD
  let m = str.match(/^(\d{4})[-/](\d{1,2})[-/](\d{1,2})$/);
  if (m) {
    return `${m[1]}-${m[2].padStart(2, '0')}-${m[3].padStart(2, '0')}`;
  }

  // DD-MM-YYYY or DD/MM/YYYY
  m = str.match(/^(\d{1,2})[-/](\d{1,2})[-/](\d{4})$/);
  if (m) {
    const day = Number(m[1]);
    const mon = Number(m[2]);
    if (mon >= 1 && mon <= 12 && day >= 1 && day <= 31) {
      return `${m[3]}-${String(mon).padStart(2, '0')}-${String(day).padStart(2, '0')}`;
    }
    // Fallback if MM/DD/YYYY
    if (day >= 1 && day <= 12 && mon >= 1 && mon <= 31) {
      return `${m[3]}-${String(day).padStart(2, '0')}-${String(mon).padStart(2, '0')}`;
    }
  }

  // DD Mon YYYY (e.g. 14 Dec 2026)
  m = str.match(/^(\d{1,2})\s+([A-Za-z]+),?\s+(\d{4})$/);
  if (m) {
    const mon = MONTH_MAP[m[2].toLowerCase()];
    if (mon) {
      return `${m[3]}-${mon}-${m[1].padStart(2, '0')}`;
    }
  }

  return '';
}

function matchCategory(rawVal, fallbackText = '') {
  const combined = `${rawVal || ''} ${fallbackText || ''}`.toLowerCase();
  if (!combined.trim()) return BUILDING_CATEGORIES[0];

  const exact = BUILDING_CATEGORIES.find((c) => c.toLowerCase() === String(rawVal || '').trim().toLowerCase());
  if (exact) return exact;

  if (combined.includes('collector')) return 'Collector Office';
  if (combined.includes('taluk') || combined.includes('tahsildar')) return 'Taluk Office';
  if (combined.includes('hospital') || combined.includes('health') || combined.includes('dispensary') || combined.includes('medical')) return 'Hospital';
  if (combined.includes('college') || combined.includes('polytechnic') || combined.includes('institute')) return 'College';
  if (combined.includes('police') || combined.includes('station')) return 'Police Station';
  if (combined.includes('school') || combined.includes('vidyalaya')) return 'School';
  if (combined.includes('office') || combined.includes('pwd') || combined.includes('bdo') || combined.includes('municipal')) return 'Government Office';
  return 'Other';
}

function matchTaluk(rawVal, fallbackText = '') {
  const dist = getActiveDistrict();
  const taluks = getTalukList(dist);
  const raw = String(rawVal || '').trim().toLowerCase();
  const exact = taluks.find((t) => t.toLowerCase() === raw);
  if (exact) return exact;

  const combined = `${rawVal || ''} ${fallbackText || ''}`.toLowerCase();
  const found = taluks.find((t) => combined.includes(t.toLowerCase()));
  return found || taluks[0] || dist.name;
}

function defaultDepartmentForCategory(category) {
  const map = {
    School: 'School Education Department',
    Hospital: 'Health and Family Welfare Department',
    College: 'Higher Education Department',
    'Collector Office': 'Revenue and Disaster Management Department',
    'Taluk Office': 'Revenue and Disaster Management Department',
    'Police Station': 'Home (Police) Department',
    'Government Office': 'Public Works Department (PWD)',
    Other: 'Public Works Department (PWD)'
  };
  return map[category] || 'Public Works Department (PWD)';
}

function pickCell(normalizedRow, keys) {
  for (const k of keys) {
    if (normalizedRow[k] !== undefined && String(normalizedRow[k]).trim() !== '') {
      return normalizedRow[k];
    }
  }
  return '';
}

export async function parseExcelOrCSVFile(file) {
  const buffer = await file.arrayBuffer();
  const workbook = XLSX.read(buffer, { type: 'array', cellDates: false });
  const firstSheetName = workbook.SheetNames[0];
  if (!firstSheetName) {
    throw new Error('No worksheet found in the uploaded file.');
  }

  const sheet = workbook.Sheets[firstSheetName];
  const rawRows = XLSX.utils.sheet_to_json(sheet, { defval: '', raw: false });
  if (!rawRows.length) {
    throw new Error('The uploaded spreadsheet is empty.');
  }

  const records = [];
  rawRows.forEach((row) => {
    const norm = {};
    Object.entries(row).forEach(([k, v]) => {
      const cleanKey = String(k).toLowerCase().replace(/[^a-z0-9]+/g, ' ').trim();
      norm[cleanKey] = v;
    });

    const name = String(
      pickCell(norm, ['building name', 'name', 'building', 'building title', 'title'])
    ).trim();
    if (!name) return;

    const rawCat = pickCell(norm, ['category', 'building category', 'type']);
    const category = matchCategory(rawCat, name);
    const rawTaluk = pickCell(norm, ['taluk', 'location', 'area', 'village']);
    const taluk = matchTaluk(rawTaluk, name);
    const department = String(pickCell(norm, ['department', 'dept']) || defaultDepartmentForCategory(category)).trim();

    const constructionDate = normalizeDateString(pickCell(norm, ['construction date', 'built date', 'const date']));
    const lastRenovationDate = normalizeDateString(pickCell(norm, ['last renovation date', 'last renovation', 'last renovated']));
    const nextRenovationDate = normalizeDateString(
      pickCell(norm, ['next renovation date', 'next renovation', 'renovation date', 'due date'])
    );
    const demolitionDate = normalizeDateString(pickCell(norm, ['demolition date', 'demolished date', 'demolition']));
    const nextRenovationItem = String(
      pickCell(norm, ['what to renovate next', 'renovation work', 'next work', 'next item', 'work']) ||
        (demolitionDate ? 'Demolition & Site Clearance' : RENOVATION_WORK_ITEMS[0])
    ).trim();
    const remarks = String(pickCell(norm, ['remarks', 'notes', 'note'])).trim();

    records.push({
      name,
      category,
      taluk,
      village: taluk,
      department,
      constructionDate,
      lastRenovationDate,
      nextRenovationDate,
      demolitionDate,
      nextRenovationItem,
      remarks: remarks || `Imported from ${file.name}`
    });
  });

  if (!records.length) {
    throw new Error('Could not find rows with a "Building Name" or "Name" column.');
  }

  return records;
}

export function downloadSampleExcelTemplate() {
  const sampleRows = [
    {
      'Building Name': 'Government Higher Secondary School, Singaperumalkoil',
      Category: 'School',
      Taluk: 'Chengalpattu',
      Department: 'School Education Department',
      'Construction Date': '2004-06-15',
      'Last Renovation Date': '2021-08-10',
      'Next Renovation Date': '2026-12-28',
      'Demolition Date': '',
      'What to Renovate Next': 'Roof Waterproofing & Terrace Treatment',
      Remarks: 'Sample import record'
    },
    {
      'Building Name': 'Primary Health Centre, Kelambakkam',
      Category: 'Hospital',
      Taluk: 'Thiruporur',
      Department: 'Health and Family Welfare Department',
      'Construction Date': '1998-04-20',
      'Last Renovation Date': '2020-02-14',
      'Next Renovation Date': '2027-03-15',
      'Demolition Date': '',
      'What to Renovate Next': 'Electrical Rewiring & Switchgear Upgrade',
      Remarks: 'Sample import record'
    }
  ];

  const ws = XLSX.utils.json_to_sheet(sampleRows);
  const wb = XLSX.utils.book_new();
  XLSX.utils.book_append_sheet(wb, ws, 'Buildings');
  XLSX.writeFile(wb, 'buildings-import-template.xlsx');
}

async function runOCR(source, onProgress) {
  const worker = await createWorker('eng', 1, {
    logger: (m) => {
      if (typeof onProgress === 'function' && m.status === 'recognizing text') {
        const pct = Math.round((m.progress || 0) * 100);
        onProgress(`Reading text from image (${pct}%)...`);
      }
    }
  });
  try {
    const { data } = await worker.recognize(source);
    return (data?.text || '').trim();
  } finally {
    await worker.terminate();
  }
}

export async function extractTextFromImageFile(file, onProgress) {
  if (typeof onProgress === 'function') onProgress('Initializing OCR engine...');
  return runOCR(file, onProgress);
}

export async function extractTextFromPDFFile(file, onProgress) {
  if (typeof onProgress === 'function') onProgress('Reading PDF document...');
  const arrayBuffer = await file.arrayBuffer();
  const pdf = await pdfjsLib.getDocument({ data: arrayBuffer }).promise;
  const maxPages = Math.min(pdf.numPages, 5);
  const chunks = [];

  for (let pageNum = 1; pageNum <= maxPages; pageNum += 1) {
    if (typeof onProgress === 'function') {
      onProgress(`Inspecting PDF page ${pageNum} of ${maxPages}...`);
    }
    const page = await pdf.getPage(pageNum);
    const textContent = await page.getTextContent();
    const pageText = textContent.items.map((it) => it.str).join(' ').replace(/\s+/g, ' ').trim();

    let hasEmbeddedImages = false;
    try {
      const ops = await page.getOperatorList();
      const imageOps = new Set([
        pdfjsLib.OPS.paintImageXObject,
        pdfjsLib.OPS.paintInlineImageXObject,
        pdfjsLib.OPS.paintImageMaskXObject
      ].filter(Boolean));
      hasEmbeddedImages = ops.fnArray.some((fn) => imageOps.has(fn));
    } catch {
      hasEmbeddedImages = false;
    }

    if (pageText.length >= 30 && !hasEmbeddedImages) {
      chunks.push(pageText);
    } else {
      if (pageText) chunks.push(pageText);
      if (typeof onProgress === 'function') {
        onProgress(`Scanning picture inside PDF page ${pageNum} of ${maxPages}...`);
      }
      const viewport = page.getViewport({ scale: 2 });
      const canvas = document.createElement('canvas');
      canvas.width = Math.ceil(viewport.width);
      canvas.height = Math.ceil(viewport.height);
      const ctx = canvas.getContext('2d');
      if (ctx) {
        await page.render({ canvasContext: ctx, viewport }).promise;
        const ocrText = await runOCR(canvas, (msg) => {
          if (typeof onProgress === 'function') onProgress(`PDF Page ${pageNum}: ${msg}`);
        });
        if (ocrText) chunks.push(ocrText);
      }
    }
  }

  return chunks.join('\n').trim();
}

export function parseBuildingFieldsFromText(rawText, fallbackName = '') {
  const text = String(rawText || '').trim();
  const lines = text
    .split(/\r?\n/)
    .map((l) => l.trim())
    .filter(Boolean);

  const findLabeledValue = (patterns) => {
    for (const line of lines) {
      for (const p of patterns) {
        const match = line.match(p);
        if (match && match[1]) return match[1].trim();
      }
    }
    return '';
  };

  let name = findLabeledValue([
    /^(?:building\s*name|name\s*of\s*building|institution|building)\s*[:\-]\s*(.+)$/i,
    /^name\s*[:\-]\s*(.+)$/i
  ]);
  if (!name) {
    name =
      lines.find((l) => l.length >= 5 && !/^(date|category|taluk|department|remarks)\b/i.test(l)) ||
      fallbackName.replace(/\.[^.]+$/, '').replace(/[_-]+/g, ' ').trim();
  }

  const rawCategory = findLabeledValue([/^(?:category|building\s*category|type)\s*[:\-]\s*(.+)$/i]);
  const category = matchCategory(rawCategory, text);

  const rawTaluk = findLabeledValue([/^(?:taluk|location|place|village)\s*[:\-]\s*(.+)$/i]);
  const taluk = matchTaluk(rawTaluk, text);

  const department =
    findLabeledValue([/^(?:department|dept)\s*[:\-]\s*(.+)$/i]) || defaultDepartmentForCategory(category);

  const constructionDate = normalizeDateString(
    findLabeledValue([/^(?:construction\s*date|built\s*date|date\s*of\s*construction)\s*[:\-]\s*(.+)$/i])
  );
  const lastRenovationDate = normalizeDateString(
    findLabeledValue([/^(?:last\s*renovation\s*date|last\s*renovation|last\s*renovated)\s*[:\-]\s*(.+)$/i])
  );
  let nextRenovationDate = normalizeDateString(
    findLabeledValue([/^(?:next\s*renovation\s*date|next\s*renovation|renovation\s*date|due\s*date)\s*[:\-]\s*(.+)$/i])
  );
  const demolitionDate = normalizeDateString(
    findLabeledValue([/^(?:demolition\s*date|date\s*of\s*demolition)\s*[:\-]\s*(.+)$/i])
  );

  // If no labeled next renovation date was found, collect standalone dates from the text
  if (!nextRenovationDate && !constructionDate && !lastRenovationDate) {
    const dateMatches = text.match(/\b(?:\d{4}[-/]\d{1,2}[-/]\d{1,2}|\d{1,2}[-/]\d{1,2}[-/]\d{4}|\d{1,2}\s+[A-Za-z]{3,9},?\s+\d{4})\b/g) || [];
    const normalized = dateMatches.map(normalizeDateString).filter(Boolean);
    if (normalized.length > 0) {
      nextRenovationDate = normalized[normalized.length - 1];
    }
  }

  let nextRenovationItem = findLabeledValue([
    /^(?:what\s*to\s*renovate\s*next|renovation\s*work|work\s*needed|scope\s*of\s*work)\s*[:\-]\s*(.+)$/i
  ]);
  if (!nextRenovationItem) {
    const lower = text.toLowerCase();
    const matchedWork = RENOVATION_WORK_ITEMS.find((item) =>
      item
        .toLowerCase()
        .split(/\s+|&/)
        .some((kw) => kw.length >= 4 && lower.includes(kw))
    );
    nextRenovationItem = demolitionDate ? 'Demolition & Site Clearance' : matchedWork || RENOVATION_WORK_ITEMS[0];
  }

  const remarks = findLabeledValue([/^(?:remarks|notes)\s*[:\-]\s*(.+)$/i]);

  return {
    name,
    category,
    taluk,
    department,
    constructionDate,
    lastRenovationDate,
    nextRenovationDate,
    demolitionDate,
    nextRenovationItem,
    remarks
  };
}
