import type { ClassKey, Exam, ExamType, ResultStatus, SubjectMarkBreakdown } from '../types/school';

export interface FixedExamSeed {
  id: string;
  examName: string;
  session: string;
  examType: ExamType;
  startDate: string;
  endDate: string;
  order: number;
}

export const FIXED_2026_27_EXAMS: FixedExamSeed[] = [
  {
    id: 'ut1_2026_27',
    examName: 'Unit Test 1 (2026-27)',
    session: '2026-27',
    examType: 'Unit Test',
    startDate: '2026-05-15',
    endDate: '2026-05-22',
    order: 1,
  },
  {
    id: 'term1_2026_27',
    examName: '1st Terminal Examination (2026-27)',
    session: '2026-27',
    examType: 'Quarterly',
    startDate: '2026-08-10',
    endDate: '2026-08-22',
    order: 2,
  },
  {
    id: 'ut2_2026_27',
    examName: 'Unit Test 2 (2026-27)',
    session: '2026-27',
    examType: 'Unit Test',
    startDate: '2026-10-12',
    endDate: '2026-10-19',
    order: 3,
  },
  {
    id: 'term2_2026_27',
    examName: '2nd Terminal Examination (2026-27)',
    session: '2026-27',
    examType: 'Half-Yearly',
    startDate: '2026-12-07',
    endDate: '2026-12-19',
    order: 4,
  },
  {
    id: 'ut3_2026_27',
    examName: 'Unit Test 3 (2026-27)',
    session: '2026-27',
    examType: 'Unit Test',
    startDate: '2027-01-18',
    endDate: '2027-01-25',
    order: 5,
  },
  {
    id: 'annual_2026_27',
    examName: 'Annual Examination (2026-27)',
    session: '2026-27',
    examType: 'Annual',
    startDate: '2027-03-01',
    endDate: '2027-03-15',
    order: 6,
  },
];

export function sortExamsChronologically(exams: Exam[]): Exam[] {
  const orderMap = new Map(FIXED_2026_27_EXAMS.map((e) => [e.id, e.order]));
  return [...exams].sort((a, b) => {
    const oa = orderMap.get(a.id) ?? 99;
    const ob = orderMap.get(b.id) ?? 99;
    if (oa !== ob) return oa - ob;
    return a.examName.localeCompare(b.examName);
  });
}

export interface NumericSubjectDef {
  key: string;
  label: string;
  vivaMax: number; // 20 for NUR/LKG/UKG, 0 for Classes 1-10
  writtenMax: number; // 60 for NUR/LKG/UKG, 80 for Classes 1-10
  unitTestMax: number; // 20 for all classes
  totalMax: number; // 100
}

export interface GradeSubjectDef {
  key: string;
  label: string;
}

export interface ClassCurriculum {
  classKey: ClassKey;
  displayName: string;
  hasViva: boolean;
  numericSubjects: NumericSubjectDef[];
  gradeSubjects: GradeSubjectDef[];
}

export const GRADE_OPTIONS = ['A+', 'A', 'B+', 'B', 'C', ''] as const;

export const REMARK_PRESETS = [
  'Excellent academic performance! Demonstrates consistent dedication, discipline, and leadership.',
  'Very Good progress. Shows strong conceptual understanding and active participation across subjects.',
  'Good effort overall. Regular practice and structured revision will help achieve higher distinction.',
  'Satisfactory performance. Needs extra focus, daily revision, and guided practice in core subjects.',
] as const;

export function formatClassLabel(classKey: ClassKey): string {
  if (classKey === 'NUR') return 'Nursery (NUR)';
  if (classKey === 'LKG') return 'LKG';
  if (classKey === 'UKG') return 'UKG';
  return `Class ${classKey}`;
}

const NUR_LKG_GRADES: GradeSubjectDef[] = [
  { key: 'hindi_reading', label: 'Hindi Reading' },
  { key: 'english_reading', label: 'English Reading' },
  { key: 'hindi_writing', label: 'Hindi Writing' },
  { key: 'english_writing', label: 'English Writing' },
  { key: 'hindi_spelling', label: 'Hindi Spelling' },
  { key: 'english_spelling', label: 'English Spelling' },
  { key: 'drawing', label: 'Drawing' },
  { key: 'sport', label: 'Sport' },
];

const CLASS_1_2_GRADES: GradeSubjectDef[] = [
  { key: 'reading', label: 'Reading' },
  { key: 'writing', label: 'Writing' },
  { key: 'spelling', label: 'Spelling' },
  { key: 'drawing', label: 'Drawing' },
  { key: 'sport', label: 'Sport' },
];

const prePrimarySubject = (key: string, label: string): NumericSubjectDef => ({
  key,
  label,
  vivaMax: 20,
  writtenMax: 60,
  unitTestMax: 20,
  totalMax: 100,
});

const standardSubject = (key: string, label: string): NumericSubjectDef => ({
  key,
  label,
  vivaMax: 0,
  writtenMax: 80,
  unitTestMax: 20,
  totalMax: 100,
});

const CLASS_1_TO_2_NUMERIC: NumericSubjectDef[] = [
  standardSubject('hindi', 'Hindi'),
  standardSubject('english_lit', 'English Literature'),
  standardSubject('english_lang', 'English Language'),
  standardSubject('maths', 'Maths'),
  standardSubject('science', 'Science'),
  standardSubject('social_science', 'Social Science'),
  standardSubject('gk_moral', 'GK & Moral Science'),
];

const CLASS_3_TO_8_NUMERIC: NumericSubjectDef[] = [
  ...CLASS_1_TO_2_NUMERIC,
  standardSubject('computer', 'Computer'),
  standardSubject('sanskrit', 'Sanskrit'),
];

const CLASS_9_TO_10_NUMERIC: NumericSubjectDef[] = [
  standardSubject('hindi', 'Hindi'),
  standardSubject('english', 'English'),
  standardSubject('maths', 'Maths'),
  standardSubject('science', 'Science'),
  standardSubject('social_science', 'Social Science'),
  standardSubject('sanskrit', 'Sanskrit'),
];

export function getCurriculumForClass(classKey: ClassKey): ClassCurriculum {
  switch (classKey) {
    case 'NUR':
      return {
        classKey,
        displayName: 'Nursery (NUR)',
        hasViva: true,
        gradeSubjects: NUR_LKG_GRADES,
        numericSubjects: [
          prePrimarySubject('hindi', 'Hindi'),
          prePrimarySubject('english', 'English'),
          prePrimarySubject('maths', 'Maths'),
        ],
      };
    case 'LKG':
      return {
        classKey,
        displayName: 'LKG',
        hasViva: true,
        gradeSubjects: NUR_LKG_GRADES,
        numericSubjects: [
          prePrimarySubject('hindi', 'Hindi'),
          prePrimarySubject('english', 'English'),
          prePrimarySubject('maths', 'Maths'),
        ],
      };
    case 'UKG':
      return {
        classKey,
        displayName: 'UKG',
        hasViva: true,
        gradeSubjects: NUR_LKG_GRADES,
        numericSubjects: [
          prePrimarySubject('hindi', 'Hindi'),
          prePrimarySubject('english', 'English'),
          prePrimarySubject('maths', 'Maths'),
          prePrimarySubject('evs', 'EVS'),
        ],
      };
    case '1':
    case '2':
      return {
        classKey,
        displayName: `Class ${classKey}`,
        hasViva: false,
        gradeSubjects: CLASS_1_2_GRADES,
        numericSubjects: CLASS_1_TO_2_NUMERIC,
      };
    case '3':
    case '4':
    case '5':
    case '6':
    case '7':
    case '8':
      return {
        classKey,
        displayName: `Class ${classKey}`,
        hasViva: false,
        gradeSubjects: [],
        numericSubjects: CLASS_3_TO_8_NUMERIC,
      };
    case '9':
    case '10':
      return {
        classKey,
        displayName: `Class ${classKey}`,
        hasViva: false,
        gradeSubjects: [],
        numericSubjects: CLASS_9_TO_10_NUMERIC,
      };
  }
}

export function calculateGrade(percentage: number): string {
  if (percentage >= 90) return 'A+';
  if (percentage >= 80) return 'A';
  if (percentage >= 70) return 'B+';
  if (percentage >= 60) return 'B';
  if (percentage >= 50) return 'C+';
  if (percentage >= 40) return 'C';
  if (percentage >= 33) return 'D';
  return 'E';
}

export function computeMarksheetSummary(
  classKey: ClassKey,
  subjectMarks: Record<string, SubjectMarkBreakdown>
): {
  totalObtained: number;
  totalMax: number;
  percentage: number;
  overallGrade: string;
  suggestedStatus: ResultStatus;
  suggestedRemark: string;
} {
  const curriculum = getCurriculumForClass(classKey);
  let totalObtained = 0;
  let totalMax = 0;
  let anySubjectFailed = false;

  for (const subj of curriculum.numericSubjects) {
    const entry = subjectMarks[subj.key];
    const viva = curriculum.hasViva ? Math.min(subj.vivaMax, Math.max(0, Number(entry?.viva ?? 0))) : 0;
    const written = Math.min(subj.writtenMax, Math.max(0, Number(entry?.written ?? 0)));
    const unitTest = Math.min(subj.unitTestMax, Math.max(0, Number(entry?.unitTest ?? 0)));
    const subjTotal = viva + written + unitTest;
    totalObtained += subjTotal;
    totalMax += subj.totalMax;
    if (subjTotal < 33) {
      anySubjectFailed = true;
    }
  }

  const percentage = totalMax > 0 ? Number(((totalObtained / totalMax) * 100).toFixed(2)) : 0;
  const overallGrade = calculateGrade(percentage);

  let suggestedStatus: ResultStatus = 'PASS';
  if (percentage < 33) {
    suggestedStatus = 'NEEDS IMPROVEMENT';
  } else if (anySubjectFailed) {
    suggestedStatus = 'PROMOTED';
  }

  let suggestedRemark: string = REMARK_PRESETS[2];
  if (percentage >= 85) suggestedRemark = REMARK_PRESETS[0];
  else if (percentage >= 70) suggestedRemark = REMARK_PRESETS[1];
  else if (percentage >= 45) suggestedRemark = REMARK_PRESETS[2];
  else suggestedRemark = REMARK_PRESETS[3];

  return {
    totalObtained,
    totalMax,
    percentage,
    overallGrade,
    suggestedStatus,
    suggestedRemark,
  };
}
