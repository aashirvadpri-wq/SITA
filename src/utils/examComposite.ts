import { calculateGrade, getCurriculumForClass } from '../config/curriculum';
import type { ClassKey, Exam, Marksheet } from '../types/school';

export type ExamKind = 'unit_test' | 'term1' | 'term2' | 'annual' | 'other';

export function getExamKind(exam: Pick<Exam, 'id' | 'examType' | 'examName'> | undefined): ExamKind {
  if (!exam) return 'other';
  const id = exam.id;
  if (id === 'ut1_2026_27' || id === 'ut2_2026_27' || id === 'ut3_2026_27' || exam.examType === 'Unit Test') {
    return 'unit_test';
  }
  if (id === 'term1_2026_27' || exam.examType === 'Quarterly') {
    return 'term1';
  }
  if (id === 'term2_2026_27' || exam.examType === 'Half-Yearly') {
    return 'term2';
  }
  if (id === 'annual_2026_27' || exam.examType === 'Annual') {
    return 'annual';
  }
  return 'other';
}

export function getLinkedUnitTestId(
  exam: Pick<Exam, 'id' | 'examType' | 'examName'> | undefined
): string | null {
  const kind = getExamKind(exam);
  if (kind === 'term1') return 'ut1_2026_27';
  if (kind === 'term2') return 'ut2_2026_27';
  if (kind === 'annual') return 'ut3_2026_27';
  return null;
}

export function getLinkedUnitTestLabel(
  exam: Pick<Exam, 'id' | 'examType' | 'examName'> | undefined
): string {
  const kind = getExamKind(exam);
  if (kind === 'term1') return 'Unit Test 1';
  if (kind === 'term2') return 'Unit Test 2';
  if (kind === 'annual') return 'Unit Test 3';
  return 'Unit Test';
}

export interface CompositeSubjectRow {
  key: string;
  label: string;
  // Unit Test / Terminal fields
  unitTest: number;
  viva: number;
  written: number;
  terminalOnlyTotal: number; // viva + written
  currentExamTotal: number; // for UT: unitTest; for Term1/2/Annual: unitTest + viva + written
  currentExamMax: number; // for UT: 20; otherwise 100
  // Annual multi-term cumulative fields
  hasTerm1: boolean;
  term1Total: number; // out of 100 (UT1 + Term1)
  hasTerm2: boolean;
  term2Total: number; // out of 100 (UT2 + Term2)
  hasAnnual: boolean;
  annualTotal: number; // out of 100 (UT3 + Annual)
  grandTotal: number; // cumulative across active terms
  grandMax: number;
  percentage: number;
  grade: string;
}

export interface CompositeMarksheetResult {
  examKind: ExamKind;
  linkedUnitTestId: string | null;
  linkedUnitTestLabel: string;
  hasCurrentRecord: boolean;
  hasAnyData: boolean;
  hasTerm1Data: boolean;
  hasTerm2Data: boolean;
  hasAnnualData: boolean;
  hasLinkedUtRecord: boolean;
  currentMarksheet?: Marksheet;
  linkedUtMarksheet?: Marksheet;
  term1Marksheet?: Marksheet;
  term2Marksheet?: Marksheet;
  rows: CompositeSubjectRow[];
  gradeMarks: Record<string, string>;
  // Totals for the selected exam itself (for UT: out of 20*N; for Term1/2/Annual: out of 100*N)
  currentObtained: number;
  currentMax: number;
  currentPercentage: number;
  // Cumulative totals (same as current for UT/Term1/Term2; Term1+Term2+Annual for Annual)
  grandObtained: number;
  grandMax: number;
  percentage: number;
  overallGrade: string;
  resultStatus: string;
  remark: string;
  attendanceDays: string;
  totalWorkingDays: string;
  issueDate: string;
}

export function resolveCompositeMarksheet(
  studentId: string,
  classKey: ClassKey,
  exam: Exam | undefined,
  marksheets: Marksheet[]
): CompositeMarksheetResult {
  const curriculum = getCurriculumForClass(classKey);
  const examKind = getExamKind(exam);
  const linkedUtId = getLinkedUnitTestId(exam);
  const linkedUtLabel = getLinkedUnitTestLabel(exam);

  const findMs = (exId?: string | null) =>
    exId ? marksheets.find((m) => m.studentId === studentId && m.examId === exId) : undefined;

  const currentMs = findMs(exam?.id);
  const linkedUtMs = findMs(linkedUtId);

  const ut1Ms = findMs('ut1_2026_27');
  const term1Ms = findMs('term1_2026_27');
  const ut2Ms = findMs('ut2_2026_27');
  const term2Ms = findMs('term2_2026_27');
  const ut3Ms = findMs('ut3_2026_27');

  const hasTerm1Data = Boolean(term1Ms || ut1Ms);
  const hasTerm2Data = Boolean(term2Ms || ut2Ms);
  const hasAnnualData = Boolean(currentMs || ut3Ms);
  const hasLinkedUtRecord = Boolean(linkedUtMs);

  const hasAnyData =
    examKind === 'annual'
      ? hasTerm1Data || hasTerm2Data || hasAnnualData
      : Boolean(currentMs || linkedUtMs);

  let currentObtained = 0;
  let currentMax = 0;
  let grandObtained = 0;
  let grandMax = 0;
  let anySubjectFailed = false;

  const rows: CompositeSubjectRow[] = curriculum.numericSubjects.map((subj) => {
    const curEntry = currentMs?.subjectMarks?.[subj.key];
    const utEntry = linkedUtMs?.subjectMarks?.[subj.key];

    if (examKind === 'unit_test') {
      const unitTest = Math.min(subj.unitTestMax, Math.max(0, Number(curEntry?.unitTest ?? 0)));
      const pct = subj.unitTestMax > 0 ? Math.round((unitTest / subj.unitTestMax) * 100) : 0;
      const grade = hasAnyData ? calculateGrade(pct) : '—';
      currentObtained += unitTest;
      currentMax += subj.unitTestMax;
      grandObtained += unitTest;
      grandMax += subj.unitTestMax;
      if (hasAnyData && pct < 33) anySubjectFailed = true;

      return {
        key: subj.key,
        label: subj.label,
        unitTest,
        viva: 0,
        written: 0,
        terminalOnlyTotal: 0,
        currentExamTotal: unitTest,
        currentExamMax: subj.unitTestMax,
        hasTerm1: false,
        term1Total: 0,
        hasTerm2: false,
        term2Total: 0,
        hasAnnual: false,
        annualTotal: 0,
        grandTotal: unitTest,
        grandMax: subj.unitTestMax,
        percentage: pct,
        grade,
      };
    }

    // Terminal 1, Terminal 2, Annual, or Custom
    const viva = curriculum.hasViva
      ? Math.min(subj.vivaMax, Math.max(0, Number(curEntry?.viva ?? 0)))
      : 0;
    const written = Math.min(subj.writtenMax, Math.max(0, Number(curEntry?.written ?? 0)));
    const unitTest = linkedUtMs
      ? Math.min(subj.unitTestMax, Math.max(0, Number(utEntry?.unitTest ?? 0)))
      : Math.min(subj.unitTestMax, Math.max(0, Number(curEntry?.unitTest ?? 0)));

    const terminalOnlyTotal = viva + written;
    const currentExamTotal = unitTest + terminalOnlyTotal;

    if (examKind !== 'annual') {
      const pct = Math.min(100, Math.round((currentExamTotal / subj.totalMax) * 100));
      const grade = hasAnyData ? calculateGrade(pct) : '—';
      currentObtained += currentExamTotal;
      currentMax += subj.totalMax;
      grandObtained += currentExamTotal;
      grandMax += subj.totalMax;
      if (hasAnyData && currentExamTotal < 33) anySubjectFailed = true;

      return {
        key: subj.key,
        label: subj.label,
        unitTest,
        viva,
        written,
        terminalOnlyTotal,
        currentExamTotal,
        currentExamMax: subj.totalMax,
        hasTerm1: false,
        term1Total: 0,
        hasTerm2: false,
        term2Total: 0,
        hasAnnual: false,
        annualTotal: 0,
        grandTotal: currentExamTotal,
        grandMax: subj.totalMax,
        percentage: pct,
        grade,
      };
    }

    // Annual Examination: combine 1st Terminal (100) + 2nd Terminal (100) + UT3 (20) + Annual (80/20+60)
    const t1Entry = term1Ms?.subjectMarks?.[subj.key];
    const ut1Entry = ut1Ms?.subjectMarks?.[subj.key];
    const t1Viva = curriculum.hasViva
      ? Math.min(subj.vivaMax, Math.max(0, Number(t1Entry?.viva ?? 0)))
      : 0;
    const t1Written = Math.min(subj.writtenMax, Math.max(0, Number(t1Entry?.written ?? 0)));
    const t1Ut = ut1Ms
      ? Math.min(subj.unitTestMax, Math.max(0, Number(ut1Entry?.unitTest ?? 0)))
      : Math.min(subj.unitTestMax, Math.max(0, Number(t1Entry?.unitTest ?? 0)));
    const term1Total = t1Viva + t1Written + t1Ut;

    const t2Entry = term2Ms?.subjectMarks?.[subj.key];
    const ut2Entry = ut2Ms?.subjectMarks?.[subj.key];
    const t2Viva = curriculum.hasViva
      ? Math.min(subj.vivaMax, Math.max(0, Number(t2Entry?.viva ?? 0)))
      : 0;
    const t2Written = Math.min(subj.writtenMax, Math.max(0, Number(t2Entry?.written ?? 0)));
    const t2Ut = ut2Ms
      ? Math.min(subj.unitTestMax, Math.max(0, Number(ut2Entry?.unitTest ?? 0)))
      : Math.min(subj.unitTestMax, Math.max(0, Number(t2Entry?.unitTest ?? 0)));
    const term2Total = t2Viva + t2Written + t2Ut;

    const ut3Val = ut3Ms
      ? Math.min(subj.unitTestMax, Math.max(0, Number(ut3Ms.subjectMarks?.[subj.key]?.unitTest ?? 0)))
      : unitTest;
    const annualTotal = ut3Val + terminalOnlyTotal;

    const rowGrandTotal =
      (hasTerm1Data ? term1Total : 0) + (hasTerm2Data ? term2Total : 0) + annualTotal;
    const rowGrandMax =
      (hasTerm1Data ? subj.totalMax : 0) + (hasTerm2Data ? subj.totalMax : 0) + subj.totalMax;

    const pct = rowGrandMax > 0 ? Math.min(100, Math.round((rowGrandTotal / rowGrandMax) * 100)) : 0;
    const grade = hasAnyData ? calculateGrade(pct) : '—';

    currentObtained += annualTotal;
    currentMax += subj.totalMax;
    grandObtained += rowGrandTotal;
    grandMax += rowGrandMax;
    if (hasAnyData && pct < 33) anySubjectFailed = true;

    return {
      key: subj.key,
      label: subj.label,
      unitTest: ut3Val,
      viva,
      written,
      terminalOnlyTotal,
      currentExamTotal: annualTotal,
      currentExamMax: subj.totalMax,
      hasTerm1: hasTerm1Data,
      term1Total,
      hasTerm2: hasTerm2Data,
      term2Total,
      hasAnnual: hasAnnualData,
      annualTotal,
      grandTotal: rowGrandTotal,
      grandMax: rowGrandMax,
      percentage: pct,
      grade,
    };
  });

  // Co-scholastic Grade marks apply ONLY to Terminal & Annual examinations (never Unit Tests)
  const gradeMarks: Record<string, string> = {};
  if (examKind !== 'unit_test') {
    for (const gs of curriculum.gradeSubjects) {
      gradeMarks[gs.key] =
        currentMs?.gradeMarks?.[gs.key] ||
        (examKind === 'annual' ? term2Ms?.gradeMarks?.[gs.key] || term1Ms?.gradeMarks?.[gs.key] : '') ||
        '';
    }
  }

  const currentPercentage =
    currentMax > 0 ? Number(((currentObtained / currentMax) * 100).toFixed(2)) : 0;
  const percentage = grandMax > 0 ? Number(((grandObtained / grandMax) * 100).toFixed(2)) : 0;
  const overallGrade = hasAnyData ? calculateGrade(percentage) : '—';

  const fallbackStatus = !hasAnyData
    ? 'PENDING'
    : percentage < 33
    ? 'NEEDS IMPROVEMENT'
    : anySubjectFailed
    ? 'PROMOTED'
    : 'PASS';

  const resultStatus = currentMs?.resultStatus || fallbackStatus;
  const remark =
    examKind === 'unit_test'
      ? ''
      : currentMs?.remark ||
        (examKind === 'annual' ? term2Ms?.remark || term1Ms?.remark : '') ||
        '';

  return {
    examKind,
    linkedUnitTestId: linkedUtId,
    linkedUnitTestLabel: linkedUtLabel,
    hasCurrentRecord: Boolean(currentMs),
    hasAnyData,
    hasTerm1Data,
    hasTerm2Data,
    hasAnnualData,
    hasLinkedUtRecord,
    currentMarksheet: currentMs,
    linkedUtMarksheet: linkedUtMs,
    term1Marksheet: term1Ms,
    term2Marksheet: term2Ms,
    rows,
    gradeMarks,
    currentObtained,
    currentMax,
    currentPercentage,
    grandObtained,
    grandMax,
    percentage,
    overallGrade,
    resultStatus,
    remark,
    attendanceDays: currentMs?.attendanceDays || '',
    totalWorkingDays: currentMs?.totalWorkingDays || '',
    issueDate: currentMs?.issueDate || new Date().toISOString().slice(0, 10),
  };
}
