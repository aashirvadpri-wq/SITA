import { BLUEPRINT_LIMITS, CLASS_LIST, type ClassKey, type GenderOption, type Student } from '../types/school';

export interface ParsedCsvStudent {
  id: string;
  data: Omit<Student, 'id' | 'ownerId' | 'createdAt' | 'updatedAt' | 'hasPhoto'>;
}

function parseCsvLine(line: string): string[] {
  const fields: string[] = [];
  let current = '';
  let inQuotes = false;

  for (let i = 0; i < line.length; i++) {
    const ch = line[i];
    if (ch === '"') {
      if (inQuotes && line[i + 1] === '"') {
        current += '"';
        i++;
      } else {
        inQuotes = !inQuotes;
      }
    } else if (ch === ',' && !inQuotes) {
      fields.push(current.trim());
      current = '';
    } else {
      current += ch;
    }
  }
  fields.push(current.trim());
  return fields;
}

function normalizeClassName(raw: string): ClassKey | null {
  const cleaned = raw.trim().toUpperCase().replace(/\s+/g, ' ');
  if (cleaned === 'NURSERY' || cleaned === 'NUR') return 'NUR';
  if (cleaned === 'LKG') return 'LKG';
  if (cleaned === 'UKG') return 'UKG';
  const numMatch = cleaned.match(/^(?:CLASS\s*)?(\d{1,2})$/);
  if (numMatch) {
    const num = numMatch[1] as ClassKey;
    if ((CLASS_LIST as readonly string[]).includes(num)) {
      return num;
    }
  }
  return null;
}

function normalizeGender(raw: string): GenderOption {
  const cleaned = raw.trim().toUpperCase();
  if (cleaned === 'MALE' || cleaned === 'M') return 'Male';
  if (cleaned === 'FEMALE' || cleaned === 'FEMAL' || cleaned === 'F') return 'Female';
  if (cleaned === 'OTHER' || cleaned === 'O') return 'Other';
  return '';
}

function normalizeDob(raw: string): string {
  const cleaned = raw.trim();
  if (!cleaned) return '';
  const ddmmyyyy = cleaned.match(/^(\d{2})\/(\d{2})\/(\d{4})$/);
  if (ddmmyyyy) {
    const [, dd, mm, yyyy] = ddmmyyyy;
    return `${yyyy}-${mm}-${dd}`;
  }
  return cleaned.slice(0, BLUEPRINT_LIMITS.dob);
}

function sanitizeId(rawId: string, fallbackIndex: number): string {
  const clean = rawId
    .trim()
    .replace(/[/\s]+/g, '_')
    .replace(/[^a-zA-Z0-9_-]/g, '');
  if (clean.length >= 1 && clean.length <= 120) {
    return clean;
  }
  return `stu_csv_${fallbackIndex}`;
}

export function parseStudentsCsv(csvText: string, defaultSession = '2026-27'): ParsedCsvStudent[] {
  const lines = csvText.split(/\r?\n/).filter((l) => l.trim().length > 0);
  if (lines.length === 0) return [];

  let headerIdx = -1;
  let headers: string[] = [];
  for (let i = 0; i < Math.min(lines.length, 15); i++) {
    const cols = parseCsvLine(lines[i]).map((c) => c.toLowerCase());
    if (cols.some((c) => c.includes('student name')) && cols.some((c) => c === 'class')) {
      headerIdx = i;
      headers = cols;
      break;
    }
  }

  if (headerIdx === -1) return [];

  const colIndex = (namePart: string): number =>
    headers.findIndex((h) => h === namePart || h.includes(namePart));

  const idxId = colIndex('student id');
  const idxRoll = colIndex('roll no');
  const idxName = colIndex('student name');
  const idxClass = headers.findIndex((h) => h === 'class');
  const idxSection = colIndex('section');
  const idxDob = colIndex('date of birth');
  const idxFather = colIndex('father name');
  const idxMother = colIndex('mother name');
  const idxPhone = colIndex('phone');
  const idxGender = colIndex('gender');
  const idxStuAadhar = colIndex('student aadhaar');
  const idxFatAadhar = colIndex('father aadhaar');
  const idxMotAadhar = colIndex('mother aadhaar');
  const idxApaar = colIndex('apaar');
  const idxPen = colIndex('pen');

  const results: ParsedCsvStudent[] = [];

  for (let i = headerIdx + 1; i < lines.length; i++) {
    const cols = parseCsvLine(lines[i]);
    const rawName = (cols[idxName] || '').trim();
    const classKey = normalizeClassName(cols[idxClass] || '');
    if (!rawName || !classKey) continue;

    const rawId = idxId >= 0 ? cols[idxId] || '' : '';
    const roll = ((idxRoll >= 0 ? cols[idxRoll] : '') || String(i - headerIdx)).slice(
      0,
      BLUEPRINT_LIMITS.rollNo
    );

    results.push({
      id: sanitizeId(rawId, i),
      data: {
        name: rawName.slice(0, BLUEPRINT_LIMITS.studentName),
        className: classKey,
        section: ((idxSection >= 0 ? cols[idxSection] : '') || 'A').slice(
          0,
          BLUEPRINT_LIMITS.section
        ),
        rollNo: roll || '-',
        dob: normalizeDob(idxDob >= 0 ? cols[idxDob] || '' : ''),
        gender: normalizeGender(idxGender >= 0 ? cols[idxGender] || '' : ''),
        aparId: (idxApaar >= 0 ? cols[idxApaar] || '' : '').slice(0, BLUEPRINT_LIMITS.aparId),
        aadharNo: (idxStuAadhar >= 0 ? cols[idxStuAadhar] || '' : '').slice(
          0,
          BLUEPRINT_LIMITS.aadharNo
        ),
        penNo: (idxPen >= 0 ? cols[idxPen] || '' : '').slice(0, BLUEPRINT_LIMITS.penNo),
        fatherName: (idxFather >= 0 ? cols[idxFather] || '' : '').slice(
          0,
          BLUEPRINT_LIMITS.parentName
        ),
        fatherAadhar: (idxFatAadhar >= 0 ? cols[idxFatAadhar] || '' : '').slice(
          0,
          BLUEPRINT_LIMITS.aadharNo
        ),
        motherName: (idxMother >= 0 ? cols[idxMother] || '' : '').slice(
          0,
          BLUEPRINT_LIMITS.parentName
        ),
        motherAadhar: (idxMotAadhar >= 0 ? cols[idxMotAadhar] || '' : '').slice(
          0,
          BLUEPRINT_LIMITS.aadharNo
        ),
        address: '',
        contactNo: (idxPhone >= 0 ? cols[idxPhone] || '' : '').slice(
          0,
          BLUEPRINT_LIMITS.contactNo
        ),
        session: defaultSession.slice(0, BLUEPRINT_LIMITS.currentSession),
      },
    });
  }

  return results;
}
