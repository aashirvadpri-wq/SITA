import React, { useEffect, useMemo, useState } from 'react';
import {
  AlertTriangle,
  Award,
  CheckCircle2,
  ChevronLeft,
  ChevronRight,
  FileSpreadsheet,
  Plus,
  Save,
  Sparkles,
} from 'lucide-react';
import {
  calculateGrade,
  formatClassLabel,
  getCurriculumForClass,
  GRADE_OPTIONS,
  REMARK_PRESETS,
} from '../config/curriculum';
import {
  BLUEPRINT_LIMITS,
  CLASS_LIST,
  type ClassKey,
  type Exam,
  type ExamType,
  type Marksheet,
  type ResultStatus,
  type SchoolProfile,
  type Student,
  type SubjectMarkBreakdown,
} from '../types/school';
import {
  getExamKind,
  getLinkedUnitTestId,
  getLinkedUnitTestLabel,
  resolveCompositeMarksheet,
} from '../utils/examComposite';
import { exportResultsToExcel } from '../utils/exportUtils';

interface MarksEntryViewProps {
  students: Student[];
  exams: Exam[];
  marksheets: Marksheet[];
  schoolProfile: SchoolProfile;
  selectedClass: ClassKey;
  selectedStudentId: string | null;
  selectedExamId: string;
  onSelectClass: (cls: ClassKey) => void;
  onSelectExamId: (examId: string) => void;
  onSelectStudentId: (studentId: string | null) => void;
  onSaveMarksheet: (
    data: Omit<Marksheet, 'id' | 'ownerId' | 'createdAt' | 'updatedAt'>
  ) => Promise<void>;
  onCreateExam: (
    data: Omit<Exam, 'id' | 'ownerId' | 'createdAt' | 'updatedAt'>
  ) => Promise<string>;
  onOpenMarksheetPreview: (student: Student) => void;
}

export const MarksEntryView: React.FC<MarksEntryViewProps> = ({
  students,
  exams,
  marksheets,
  schoolProfile,
  selectedClass,
  selectedStudentId,
  selectedExamId,
  onSelectClass,
  onSelectExamId,
  onSelectStudentId,
  onSaveMarksheet,
  onCreateExam,
  onOpenMarksheetPreview,
}) => {
  const [subjectMarks, setSubjectMarks] = useState<Record<string, SubjectMarkBreakdown>>({});
  const [gradeMarks, setGradeMarks] = useState<Record<string, string>>({});
  const [resultStatus, setResultStatus] = useState<ResultStatus>('PASS');
  const [manualStatus, setManualStatus] = useState(false);
  const [attendanceDays, setAttendanceDays] = useState('');
  const [totalWorkingDays, setTotalWorkingDays] = useState('');
  const [remark, setRemark] = useState<string>(REMARK_PRESETS[0]);
  const [issueDate, setIssueDate] = useState(() => new Date().toISOString().slice(0, 10));
  const [saving, setSaving] = useState(false);
  const [saveNotice, setSaveNotice] = useState('');
  const [saveError, setSaveError] = useState('');

  // Quick New Exam Modal state
  const [showNewExam, setShowNewExam] = useState(false);
  const [newExamName, setNewExamName] = useState('');
  const [newExamType, setNewExamType] = useState<ExamType>('Unit Test');
  const [newExamStart, setNewExamStart] = useState('');
  const [newExamEnd, setNewExamEnd] = useState('');

  const activeExam = exams.find((e) => e.id === selectedExamId) || exams[0];

  const classStudents = useMemo(() => {
    return students
      .filter((s) => s.className === selectedClass)
      .sort((a, b) => a.rollNo.localeCompare(b.rollNo, undefined, { numeric: true }));
  }, [students, selectedClass]);

  const activeStudent = useMemo(() => {
    if (selectedStudentId) {
      const match = classStudents.find((s) => s.id === selectedStudentId);
      if (match) return match;
    }
    return classStudents[0] || null;
  }, [classStudents, selectedStudentId]);

  const curriculum = useMemo(
    () => getCurriculumForClass(activeStudent?.className || selectedClass),
    [activeStudent?.className, selectedClass]
  );

  const activeStudentId = activeStudent?.id ?? '';
  const activeExamId = activeExam?.id ?? '';
  const examKind = getExamKind(activeExam);
  const linkedUtId = getLinkedUnitTestId(activeExam);
  const linkedUtLabel = getLinkedUnitTestLabel(activeExam);

  const linkedUtMarksheet = useMemo(() => {
    if (!activeStudentId || !linkedUtId) return undefined;
    return marksheets.find((m) => m.studentId === activeStudentId && m.examId === linkedUtId);
  }, [marksheets, activeStudentId, linkedUtId]);

  const compositeSnapshot = useMemo(() => {
    if (!activeStudent) return null;
    return resolveCompositeMarksheet(
      activeStudent.id,
      activeStudent.className,
      activeExam,
      marksheets
    );
  }, [activeStudent, activeExam, marksheets]);

  // Clear notice only when switching student or exam (NOT when marksheets refreshes after save)
  useEffect(() => {
    setSaveNotice('');
    setSaveError('');
  }, [activeStudentId, activeExamId]);

  // Load existing marksheet when student or exam changes
  useEffect(() => {
    if (!activeStudent || !activeExam) {
      setSubjectMarks({});
      setGradeMarks({});
      return;
    }
    const existing = marksheets.find(
      (m) => m.studentId === activeStudent.id && m.examId === activeExam.id
    );
    if (existing) {
      setSubjectMarks(existing.subjectMarks || {});
      setGradeMarks(existing.gradeMarks || {});
      setResultStatus(existing.resultStatus);
      setManualStatus(true);
      setAttendanceDays(existing.attendanceDays || '');
      setTotalWorkingDays(existing.totalWorkingDays || '');
      setRemark(existing.remark || REMARK_PRESETS[0]);
      setIssueDate(existing.issueDate || new Date().toISOString().slice(0, 10));
    } else {
      const emptyNumeric: Record<string, SubjectMarkBreakdown> = {};
      for (const subj of curriculum.numericSubjects) {
        emptyNumeric[subj.key] = { viva: 0, written: 0, unitTest: 0 };
      }
      const emptyGrades: Record<string, string> = {};
      for (const gs of curriculum.gradeSubjects) {
        emptyGrades[gs.key] = 'A';
      }
      setSubjectMarks(emptyNumeric);
      setGradeMarks(emptyGrades);
      setManualStatus(false);
      setAttendanceDays('');
      setTotalWorkingDays('');
      setRemark(REMARK_PRESETS[0]);
      setIssueDate(new Date().toISOString().slice(0, 10));
    }
  }, [activeStudent, activeExam, marksheets, curriculum]);

  const summary = useMemo(() => {
    let totalObtained = 0;
    let totalMax = 0;
    let anySubjectFailed = false;

    for (const subj of curriculum.numericSubjects) {
      const entry = subjectMarks[subj.key];
      if (examKind === 'unit_test') {
        const ut = Math.min(subj.unitTestMax, Math.max(0, Number(entry?.unitTest ?? 0)));
        totalObtained += ut;
        totalMax += subj.unitTestMax;
        const pct = subj.unitTestMax > 0 ? (ut / subj.unitTestMax) * 100 : 0;
        if (pct < 33) anySubjectFailed = true;
      } else {
        const viva = curriculum.hasViva
          ? Math.min(subj.vivaMax, Math.max(0, Number(entry?.viva ?? 0)))
          : 0;
        const written = Math.min(subj.writtenMax, Math.max(0, Number(entry?.written ?? 0)));
        const utVal = linkedUtMarksheet
          ? Math.min(
              subj.unitTestMax,
              Math.max(0, Number(linkedUtMarksheet.subjectMarks?.[subj.key]?.unitTest ?? 0))
            )
          : Math.min(subj.unitTestMax, Math.max(0, Number(entry?.unitTest ?? 0)));
        const subjTotal = viva + written + utVal;
        totalObtained += subjTotal;
        totalMax += subj.totalMax;
        if (subjTotal < 33) anySubjectFailed = true;
      }
    }

    const percentage = totalMax > 0 ? Number(((totalObtained / totalMax) * 100).toFixed(2)) : 0;
    const overallGrade = calculateGrade(percentage);
    let suggestedStatus: ResultStatus = 'PASS';
    if (percentage < 33) suggestedStatus = 'NEEDS IMPROVEMENT';
    else if (anySubjectFailed) suggestedStatus = 'PROMOTED';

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
  }, [curriculum, subjectMarks, examKind, linkedUtMarksheet]);

  useEffect(() => {
    if (!manualStatus) {
      setResultStatus(summary.suggestedStatus);
    }
  }, [summary.suggestedStatus, manualStatus]);

  const handleNumericChange = (
    subjKey: string,
    field: 'viva' | 'written' | 'unitTest',
    raw: string,
    maxVal: number
  ) => {
    const parsed = raw === '' ? 0 : Math.max(0, Math.min(maxVal, Number(raw) || 0));
    setSubjectMarks((prev) => ({
      ...prev,
      [subjKey]: {
        viva: prev[subjKey]?.viva ?? 0,
        written: prev[subjKey]?.written ?? 0,
        unitTest: prev[subjKey]?.unitTest ?? 0,
        [field]: parsed,
      },
    }));
  };

  const persistMarksheet = async (): Promise<boolean> => {
    if (!activeStudent || !activeExam) return false;
    setSaving(true);
    setSaveNotice('');
    setSaveError('');
    try {
      const normalizedSubjects: Record<string, SubjectMarkBreakdown> = {};
      for (const subj of curriculum.numericSubjects) {
        const entry = subjectMarks[subj.key];
        if (examKind === 'unit_test') {
          normalizedSubjects[subj.key] = {
            viva: 0,
            written: 0,
            unitTest: Math.min(subj.unitTestMax, Math.max(0, Number(entry?.unitTest ?? 0) || 0)),
          };
        } else {
          const syncedUt = linkedUtMarksheet
            ? Math.min(
                subj.unitTestMax,
                Math.max(0, Number(linkedUtMarksheet.subjectMarks?.[subj.key]?.unitTest ?? 0) || 0)
              )
            : Math.min(subj.unitTestMax, Math.max(0, Number(entry?.unitTest ?? 0) || 0));
          normalizedSubjects[subj.key] = {
            viva: curriculum.hasViva
              ? Math.min(subj.vivaMax, Math.max(0, Number(entry?.viva ?? 0) || 0))
              : 0,
            written: Math.min(subj.writtenMax, Math.max(0, Number(entry?.written ?? 0) || 0)),
            unitTest: syncedUt,
          };
        }
      }

      const normalizedGrades: Record<string, string> = {};
      if (examKind !== 'unit_test') {
        for (const gs of curriculum.gradeSubjects) {
          normalizedGrades[gs.key] = String(gradeMarks[gs.key] ?? '');
        }
      }

      onSelectStudentId(activeStudent.id);

      await onSaveMarksheet({
        studentId: activeStudent.id,
        examId: activeExam.id,
        examName: activeExam.examName,
        session: activeExam.session || schoolProfile.currentSession,
        className: activeStudent.className,
        subjectMarks: normalizedSubjects,
        gradeMarks: normalizedGrades,
        totalObtained: summary.totalObtained,
        totalMax: summary.totalMax,
        percentage: summary.percentage,
        overallGrade: summary.overallGrade,
        resultStatus,
        attendanceDays: examKind === 'unit_test' ? '' : attendanceDays,
        totalWorkingDays: examKind === 'unit_test' ? '' : totalWorkingDays,
        remark: examKind === 'unit_test' ? '' : remark,
        issueDate,
      });

      setSaveNotice(
        examKind === 'unit_test'
          ? `Unit Test marks saved separately for ${activeStudent.name} (${activeExam.examName}).`
          : `Marks updated permanently for ${activeStudent.name} (${activeExam.examName}).`
      );
      return true;
    } catch (err) {
      let msg = err instanceof Error ? err.message : 'Failed to save marks.';
      try {
        const parsed = JSON.parse(msg);
        if (parsed?.error) msg = parsed.error;
      } catch {
        // keep string message
      }
      setSaveError(msg);
      return false;
    } finally {
      setSaving(false);
    }
  };

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault();
    await persistMarksheet();
  };

  const handleSaveAndPreview = async () => {
    if (!activeStudent) return;
    const ok = await persistMarksheet();
    if (ok) {
      onOpenMarksheetPreview(activeStudent);
    }
  };

  const handleStepStudent = (dir: -1 | 1) => {
    if (!activeStudent || classStudents.length === 0) return;
    const idx = classStudents.findIndex((s) => s.id === activeStudent.id);
    const nextIdx = (idx + dir + classStudents.length) % classStudents.length;
    onSelectStudentId(classStudents[nextIdx].id);
  };

  const handleCreateNewExam = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!newExamName.trim()) return;
    const id = await onCreateExam({
      examName: newExamName.trim(),
      session: schoolProfile.currentSession,
      examType: newExamType,
      startDate: newExamStart,
      endDate: newExamEnd,
      instructions:
        '1. Students must carry this Admit Card to the examination hall daily.\n2. Report 15 minutes before scheduled exam time.',
      timetableNote: 'Reporting Time: 08:45 AM | Exam Timing: 09:00 AM to 12:00 PM',
    });
    onSelectExamId(id);
    setShowNewExam(false);
    setNewExamName('');
  };

  return (
    <div className="space-y-5">
      {/* Top Selection Strip */}
      <div className="bg-white border border-slate-200 rounded-xl p-4 flex flex-col lg:flex-row lg:items-center justify-between gap-4">
        <div className="flex flex-wrap items-center gap-3">
          <div>
            <label className="block text-xs font-medium text-slate-500 mb-1">
              Exam Term (2026-27 Schedule)
            </label>
            <div className="flex items-center gap-2">
              <select
                value={activeExam?.id || ''}
                onChange={(e) => onSelectExamId(e.target.value)}
                className="px-3 py-2 text-sm border border-slate-300 rounded-lg bg-white focus:outline-none focus:ring-2 focus:ring-slate-900"
              >
                {exams.map((ex) => (
                  <option key={ex.id} value={ex.id}>
                    {ex.examName}
                  </option>
                ))}
              </select>
              <button
                type="button"
                onClick={() => setShowNewExam(true)}
                className="inline-flex items-center gap-1 px-3 py-2 text-xs font-medium text-slate-700 bg-slate-100 hover:bg-slate-200 rounded-lg transition-colors whitespace-nowrap"
              >
                <Plus className="w-3.5 h-3.5" />
                Add Custom Exam
              </button>
            </div>
          </div>

          <div>
            <label className="block text-xs font-medium text-slate-500 mb-1">Class</label>
            <select
              value={selectedClass}
              onChange={(e) => {
                onSelectClass(e.target.value as ClassKey);
                onSelectStudentId(null);
              }}
              className="px-3 py-2 text-sm border border-slate-300 rounded-lg bg-white focus:outline-none focus:ring-2 focus:ring-slate-900"
            >
              {CLASS_LIST.map((cls) => (
                <option key={cls} value={cls}>
                  {formatClassLabel(cls)}
                </option>
              ))}
            </select>
          </div>

          <div>
            <label className="block text-xs font-medium text-slate-500 mb-1">Student</label>
            <div className="flex items-center gap-1">
              <button
                type="button"
                onClick={() => handleStepStudent(-1)}
                disabled={classStudents.length <= 1}
                className="p-2 border border-slate-300 rounded-lg hover:bg-slate-50 disabled:opacity-40"
                title="Previous student"
              >
                <ChevronLeft className="w-4 h-4" />
              </button>
              <select
                value={activeStudent?.id || ''}
                onChange={(e) => onSelectStudentId(e.target.value)}
                className="px-3 py-2 text-sm border border-slate-300 rounded-lg bg-white min-w-[210px] focus:outline-none focus:ring-2 focus:ring-slate-900"
              >
                {classStudents.length === 0 ? (
                  <option value="">No students in {formatClassLabel(selectedClass)}</option>
                ) : (
                  classStudents.map((s) => (
                    <option key={s.id} value={s.id}>
                      Roll {s.rollNo} — {s.name}
                    </option>
                  ))
                )}
              </select>
              <button
                type="button"
                onClick={() => handleStepStudent(1)}
                disabled={classStudents.length <= 1}
                className="p-2 border border-slate-300 rounded-lg hover:bg-slate-50 disabled:opacity-40"
                title="Next student"
              >
                <ChevronRight className="w-4 h-4" />
              </button>
            </div>
          </div>
        </div>

        <div className="flex items-center gap-2">
          {activeExam && classStudents.length > 0 && (
            <button
              type="button"
              onClick={() =>
                exportResultsToExcel(
                  classStudents,
                  marksheets,
                  activeExam,
                  selectedClass,
                  schoolProfile.schoolName
                )
              }
              className="inline-flex items-center gap-1.5 px-3.5 py-2 text-xs font-medium text-emerald-800 bg-emerald-50 border border-emerald-200 rounded-lg hover:bg-emerald-100 transition-colors whitespace-nowrap"
            >
              <FileSpreadsheet className="w-4 h-4" />
              Export Class Result (.xlsx)
            </button>
          )}
        </div>
      </div>

      {!activeStudent || !activeExam ? (
        <div className="bg-white border border-slate-200 rounded-xl p-12 text-center">
          <h3 className="font-display text-base font-semibold text-slate-900">
            No Students in {formatClassLabel(selectedClass)}
          </h3>
          <p className="text-sm text-slate-500 mt-1">
            Add students to {formatClassLabel(selectedClass)} in the Students tab to enter their
            exam marks and grades.
          </p>
        </div>
      ) : (
        <form onSubmit={handleSave} className="grid grid-cols-1 xl:grid-cols-3 gap-6">
          {/* Left 2 Columns: Numeric Marks & Grade Subjects */}
          <div className="xl:col-span-2 space-y-6">
            <div className="bg-white border border-slate-200 rounded-xl overflow-hidden">
              <div className="px-5 py-4 border-b border-slate-200 flex flex-wrap items-center justify-between gap-3 bg-slate-950 text-white">
                <div>
                  <h3 className="font-display text-base font-semibold text-white">
                    {activeStudent.name} — {activeExam.examName}
                  </h3>
                  <p className="text-xs text-slate-300 mt-0.5">
                    {formatClassLabel(activeStudent.className)} · Roll #{activeStudent.rollNo} ·{' '}
                    {examKind === 'unit_test'
                      ? 'Unit Test Entry Only (Max 20 per subject — auto-links to Terminal/Annual marksheet)'
                      : curriculum.hasViva
                      ? `Viva (20) + Written (60) + Synced ${linkedUtLabel} (20) = 100`
                      : `Written (80) + Synced ${linkedUtLabel} (20) = 100`}
                  </p>
                </div>
                <div className="flex items-center gap-3">
                  {examKind !== 'unit_test' && linkedUtId && (
                    <button
                      type="button"
                      onClick={() => onSelectExamId(linkedUtId)}
                      className="text-xs font-medium text-sky-300 hover:text-sky-200 underline underline-offset-2"
                    >
                      {linkedUtMarksheet ? `Edit ${linkedUtLabel}` : `Enter ${linkedUtLabel} First`}
                    </button>
                  )}
                  <span className="text-xs font-mono-tabular font-semibold text-sky-300">
                    {marksheets.some(
                      (m) => m.studentId === activeStudent.id && m.examId === activeExam.id
                    )
                      ? 'Saved Record'
                      : 'New Entry'}
                  </span>
                </div>
              </div>

              {examKind === 'annual' && compositeSnapshot && (
                <div className="px-5 py-2.5 bg-sky-50/70 border-b border-slate-200 flex flex-wrap items-center justify-between gap-2 text-xs text-slate-700">
                  <div>
                    Annual Marksheet automatically combines:{' '}
                    <span className="font-semibold text-slate-900">
                      1st Terminal ({compositeSnapshot.hasTerm1Data ? 'Ready' : 'Not entered'})
                    </span>{' '}
                    ·{' '}
                    <span className="font-semibold text-slate-900">
                      2nd Terminal ({compositeSnapshot.hasTerm2Data ? 'Ready' : 'Not entered'})
                    </span>{' '}
                    ·{' '}
                    <span className="font-semibold text-slate-900">
                      Unit Test 3 ({compositeSnapshot.hasLinkedUtRecord ? 'Ready' : 'Not entered'})
                    </span>
                  </div>
                  <div className="flex items-center gap-3">
                    {!compositeSnapshot.hasTerm1Data && (
                      <button
                        type="button"
                        onClick={() => onSelectExamId('term1_2026_27')}
                        className="font-semibold text-sky-700 hover:underline"
                      >
                        + 1st Term
                      </button>
                    )}
                    {!compositeSnapshot.hasTerm2Data && (
                      <button
                        type="button"
                        onClick={() => onSelectExamId('term2_2026_27')}
                        className="font-semibold text-sky-700 hover:underline"
                      >
                        + 2nd Term
                      </button>
                    )}
                  </div>
                </div>
              )}

              <div className="overflow-x-auto">
                <table className="w-full text-left border-collapse">
                  <thead>
                    <tr className="bg-slate-50 border-b border-slate-200 text-xs font-semibold text-slate-600">
                      <th className="py-3 px-4">Subject</th>
                      {examKind === 'unit_test' ? (
                        <>
                          <th className="py-3 px-3 text-right">Unit Test Marks (Max 20)</th>
                          <th className="py-3 px-4 text-right">Grade</th>
                        </>
                      ) : (
                        <>
                          {curriculum.hasViva && (
                            <th className="py-3 px-3 text-right">Viva (Max 20)</th>
                          )}
                          <th className="py-3 px-3 text-right">
                            Written (Max {curriculum.hasViva ? 60 : 80})
                          </th>
                          <th className="py-3 px-3 text-right">
                            {linkedUtLabel} (20)
                          </th>
                          <th className="py-3 px-4 text-right">Total (100)</th>
                        </>
                      )}
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-200 text-sm">
                    {curriculum.numericSubjects.map((subj) => {
                      const val = subjectMarks[subj.key] || { viva: 0, written: 0, unitTest: 0 };
                      if (examKind === 'unit_test') {
                        const utOnly = Number(val.unitTest ?? 0);
                        const pct = Math.round((utOnly / subj.unitTestMax) * 100);
                        return (
                          <tr key={subj.key} className="hover:bg-slate-50/50">
                            <td className="py-2.5 px-4 font-medium text-slate-900">{subj.label}</td>
                            <td className="py-2.5 px-3 text-right">
                              <input
                                type="number"
                                min={0}
                                max={subj.unitTestMax}
                                value={utOnly}
                                onChange={(e) =>
                                  handleNumericChange(
                                    subj.key,
                                    'unitTest',
                                    e.target.value,
                                    subj.unitTestMax
                                  )
                                }
                                className="w-24 px-2.5 py-1.5 text-right font-mono-tabular text-sm border border-slate-300 rounded-md focus:outline-none focus:ring-2 focus:ring-slate-900"
                              />
                            </td>
                            <td className="py-2.5 px-4 text-right font-mono-tabular font-semibold text-sky-700">
                              {calculateGrade(pct)}{' '}
                              <span className="text-xs font-normal text-slate-400">
                                ({utOnly}/20)
                              </span>
                            </td>
                          </tr>
                        );
                      }

                      const viva = curriculum.hasViva ? Number(val.viva ?? 0) : 0;
                      const written = Number(val.written ?? 0);
                      const syncedUnitTest = linkedUtMarksheet
                        ? Number(linkedUtMarksheet.subjectMarks?.[subj.key]?.unitTest ?? 0)
                        : Number(val.unitTest ?? 0);
                      const total = viva + written + syncedUnitTest;
                      return (
                        <tr key={subj.key} className="hover:bg-slate-50/50">
                          <td className="py-2.5 px-4 font-medium text-slate-900">{subj.label}</td>
                          {curriculum.hasViva && (
                            <td className="py-2.5 px-3 text-right">
                              <input
                                type="number"
                                min={0}
                                max={subj.vivaMax}
                                value={viva}
                                onChange={(e) =>
                                  handleNumericChange(
                                    subj.key,
                                    'viva',
                                    e.target.value,
                                    subj.vivaMax
                                  )
                                }
                                className="w-20 px-2.5 py-1.5 text-right font-mono-tabular text-sm border border-slate-300 rounded-md focus:outline-none focus:ring-2 focus:ring-slate-900"
                              />
                            </td>
                          )}
                          <td className="py-2.5 px-3 text-right">
                            <input
                              type="number"
                              min={0}
                              max={subj.writtenMax}
                              value={written}
                              onChange={(e) =>
                                handleNumericChange(
                                  subj.key,
                                  'written',
                                  e.target.value,
                                  subj.writtenMax
                                )
                              }
                              className="w-20 px-2.5 py-1.5 text-right font-mono-tabular text-sm border border-slate-300 rounded-md focus:outline-none focus:ring-2 focus:ring-slate-900"
                            />
                          </td>
                          <td className="py-2.5 px-3 text-right font-mono-tabular text-slate-700">
                            {linkedUtMarksheet ? (
                              <span className="font-semibold text-sky-700">{syncedUnitTest}</span>
                            ) : (
                              <input
                                type="number"
                                min={0}
                                max={subj.unitTestMax}
                                value={syncedUnitTest}
                                onChange={(e) =>
                                  handleNumericChange(
                                    subj.key,
                                    'unitTest',
                                    e.target.value,
                                    subj.unitTestMax
                                  )
                                }
                                title={`Enter ${linkedUtLabel} separately or override here`}
                                className="w-20 px-2.5 py-1.5 text-right font-mono-tabular text-sm border border-slate-200 bg-slate-50 rounded-md focus:outline-none focus:ring-2 focus:ring-slate-900"
                              />
                            )}
                          </td>
                          <td className="py-2.5 px-4 text-right font-mono-tabular font-semibold text-slate-900">
                            {total} <span className="text-xs font-normal text-slate-400">/ 100</span>
                          </td>
                        </tr>
                      );
                    })}
                  </tbody>
                </table>
              </div>
            </div>

            {examKind !== 'unit_test' && curriculum.gradeSubjects.length > 0 && (
              <div className="bg-white border border-slate-200 rounded-xl p-5">
                <h3 className="font-display text-base font-semibold text-slate-900">
                  Grade-Based Co-Scholastic &amp; Skill Subjects
                </h3>
                <p className="text-xs text-slate-500 mt-0.5 mb-4">
                  Assign grades (A+ to C) for Reading, Writing, Spelling, Drawing, and Sport
                </p>
                <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3">
                  {curriculum.gradeSubjects.map((gs) => (
                    <div key={gs.key} className="p-3 bg-slate-50 border border-slate-200 rounded-lg">
                      <label className="block text-xs font-medium text-slate-700 mb-1.5">
                        {gs.label}
                      </label>
                      <select
                        value={gradeMarks[gs.key] ?? 'A'}
                        onChange={(e) =>
                          setGradeMarks((prev) => ({ ...prev, [gs.key]: e.target.value }))
                        }
                        className="w-full px-2.5 py-1.5 text-sm font-mono-tabular border border-slate-300 rounded-md bg-white focus:outline-none focus:ring-2 focus:ring-slate-900"
                      >
                        {GRADE_OPTIONS.map((g) => (
                          <option key={g || 'none'} value={g}>
                            {g || '—'}
                          </option>
                        ))}
                      </select>
                    </div>
                  ))}
                </div>
              </div>
            )}
          </div>

          {/* Right Column: Live Summary, Remarks & Save */}
          <div className="space-y-5">
            <div className="bg-white border border-slate-200 rounded-xl p-5 space-y-4">
              <h3 className="font-display text-base font-semibold text-slate-900">
                Computed Result Summary
              </h3>

              <div className="grid grid-cols-2 gap-3">
                <div className="p-3 bg-slate-950 text-white rounded-lg">
                  <div className="text-xs text-slate-300">Grand Total</div>
                  <div className="text-xl font-bold font-mono-tabular text-white mt-0.5">
                    {summary.totalObtained}
                    <span className="text-xs font-normal text-slate-400">
                      {' '}
                      / {summary.totalMax}
                    </span>
                  </div>
                </div>
                <div className="p-3 bg-slate-50 border border-slate-200 rounded-lg">
                  <div className="text-xs text-slate-500">Percentage & Grade</div>
                  <div className="text-xl font-bold font-mono-tabular text-slate-900 mt-0.5">
                    {summary.percentage}%{' '}
                    <span className="text-sm font-semibold text-indigo-700">
                      ({summary.overallGrade})
                    </span>
                  </div>
                </div>
              </div>

              <div>
                <label className="block text-xs font-medium text-slate-700 mb-1">
                  Result Status
                </label>
                <select
                  value={resultStatus}
                  onChange={(e) => {
                    setManualStatus(true);
                    setResultStatus(e.target.value as ResultStatus);
                  }}
                  className="w-full px-3 py-2 text-sm border border-slate-300 rounded-lg bg-white focus:outline-none focus:ring-2 focus:ring-slate-900"
                >
                  <option value="PASS">PASS</option>
                  <option value="PROMOTED">PROMOTED</option>
                  <option value="NEEDS IMPROVEMENT">NEEDS IMPROVEMENT</option>
                  <option value="COMPARTMENT">COMPARTMENT</option>
                  <option value="ABSENT">ABSENT</option>
                </select>
              </div>

              {examKind !== 'unit_test' && (
                <div className="grid grid-cols-2 gap-3">
                  <div>
                    <label className="block text-xs font-medium text-slate-700 mb-1">
                      Attendance (Days)
                    </label>
                    <input
                      type="text"
                      maxLength={BLUEPRINT_LIMITS.attendance}
                      value={attendanceDays}
                      onChange={(e) => setAttendanceDays(e.target.value)}
                      placeholder="e.g. 192"
                      className="w-full px-3 py-2 text-sm font-mono-tabular border border-slate-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-slate-900"
                    />
                  </div>
                  <div>
                    <label className="block text-xs font-medium text-slate-700 mb-1">
                      Working Days
                    </label>
                    <input
                      type="text"
                      maxLength={BLUEPRINT_LIMITS.attendance}
                      value={totalWorkingDays}
                      onChange={(e) => setTotalWorkingDays(e.target.value)}
                      placeholder="e.g. 210"
                      className="w-full px-3 py-2 text-sm font-mono-tabular border border-slate-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-slate-900"
                    />
                  </div>
                </div>
              )}

              <div>
                <label className="block text-xs font-medium text-slate-700 mb-1">
                  Marksheet Issue Date
                </label>
                <input
                  type="date"
                  value={issueDate}
                  onChange={(e) => setIssueDate(e.target.value)}
                  className="w-full px-3 py-2 text-sm font-mono-tabular border border-slate-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-slate-900"
                />
              </div>

              {examKind !== 'unit_test' && (
                <>
                  <hr className="border-slate-200" />

                  <div>
                    <div className="flex items-center justify-between mb-2">
                      <label className="text-xs font-medium text-slate-700">
                        Teacher / Principal Remark (4 Quick Presets)
                      </label>
                      <button
                        type="button"
                        onClick={() => setRemark(summary.suggestedRemark)}
                        className="inline-flex items-center gap-1 text-xs font-medium text-indigo-700 hover:text-indigo-900"
                      >
                        <Sparkles className="w-3.5 h-3.5" />
                        Auto-Pick
                      </button>
                    </div>
                    <div className="grid grid-cols-2 gap-1.5 mb-2">
                      {REMARK_PRESETS.map((preset, idx) => {
                        const labels = ['Excellent', 'Very Good', 'Good Effort', 'Needs Focus'];
                        const isActive = remark === preset;
                        return (
                          <button
                            key={idx}
                            type="button"
                            onClick={() => setRemark(preset)}
                            className={`px-2.5 py-1.5 text-xs font-medium rounded-md border text-left transition-colors ${
                              isActive
                                ? 'bg-slate-900 text-white border-slate-900'
                                : 'bg-slate-50 text-slate-700 border-slate-200 hover:bg-slate-100'
                            }`}
                          >
                            {idx + 1}. {labels[idx]}
                          </button>
                        );
                      })}
                    </div>
                    <textarea
                      rows={3}
                      maxLength={BLUEPRINT_LIMITS.remark}
                      value={remark}
                      onChange={(e) => setRemark(e.target.value)}
                      placeholder="Write or select a remark..."
                      className="w-full px-3 py-2 text-xs border border-slate-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-slate-900"
                    />
                  </div>
                </>
              )}

              {saveError && (
                <div className="flex items-start gap-2 p-2.5 bg-rose-50 border border-rose-200 text-rose-800 text-xs rounded-lg">
                  <AlertTriangle className="w-4 h-4 shrink-0 mt-0.5" />
                  <span>{saveError}</span>
                </div>
              )}

              {saveNotice && (
                <div className="flex items-center gap-2 p-2.5 bg-emerald-50 border border-emerald-200 text-emerald-800 text-xs rounded-lg">
                  <CheckCircle2 className="w-4 h-4 shrink-0" />
                  <span>{saveNotice}</span>
                </div>
              )}

              <div className="flex flex-col gap-2 pt-1">
                <button
                  type="submit"
                  disabled={saving}
                  className="w-full inline-flex items-center justify-center gap-2 px-4 py-2.5 text-sm font-medium text-white bg-slate-900 rounded-lg hover:bg-slate-800 disabled:opacity-50 transition-colors"
                >
                  <Save className="w-4 h-4" />
                  {saving ? 'Saving Marks...' : 'Save Marks Permanently'}
                </button>
                <button
                  type="button"
                  disabled={saving}
                  onClick={handleSaveAndPreview}
                  className="w-full inline-flex items-center justify-center gap-2 px-4 py-2.5 text-xs font-semibold text-sky-950 bg-sky-100 border border-sky-200 hover:bg-sky-200 rounded-lg transition-colors"
                >
                  <Award className="w-4 h-4" />
                  Save &amp; Open Marksheet
                </button>
              </div>
            </div>
          </div>
        </form>
      )}

      {/* Custom Exam Modal */}
      {showNewExam && (
        <div className="fixed inset-0 z-50 bg-slate-950/50 flex items-center justify-center p-4">
          <form
            onSubmit={handleCreateNewExam}
            className="bg-white border border-slate-200 rounded-xl max-w-md w-full p-6 shadow-xl space-y-4"
          >
            <h3 className="font-display text-lg font-semibold text-slate-900">
              Add Custom Exam Term
            </h3>
            <p className="text-xs text-slate-500">
              All 6 fixed 2026-27 exams are already configured. Add extra exams here if needed.
            </p>

            <div>
              <label className="block text-xs font-medium text-slate-700 mb-1">Exam Name</label>
              <input
                type="text"
                required
                maxLength={BLUEPRINT_LIMITS.examName}
                value={newExamName}
                onChange={(e) => setNewExamName(e.target.value)}
                placeholder="e.g. Pre-Board Examination 2026-27"
                className="w-full px-3 py-2 text-sm border border-slate-300 rounded-lg"
              />
            </div>

            <div>
              <label className="block text-xs font-medium text-slate-700 mb-1">Exam Type</label>
              <select
                value={newExamType}
                onChange={(e) => setNewExamType(e.target.value as ExamType)}
                className="w-full px-3 py-2 text-sm border border-slate-300 rounded-lg bg-white"
              >
                <option value="Unit Test">Unit Test</option>
                <option value="Quarterly">Quarterly</option>
                <option value="Half-Yearly">Half-Yearly</option>
                <option value="Annual">Annual</option>
              </select>
            </div>

            <div className="grid grid-cols-2 gap-3">
              <div>
                <label className="block text-xs font-medium text-slate-700 mb-1">Start Date</label>
                <input
                  type="date"
                  value={newExamStart}
                  onChange={(e) => setNewExamStart(e.target.value)}
                  className="w-full px-3 py-2 text-sm border border-slate-300 rounded-lg"
                />
              </div>
              <div>
                <label className="block text-xs font-medium text-slate-700 mb-1">End Date</label>
                <input
                  type="date"
                  value={newExamEnd}
                  onChange={(e) => setNewExamEnd(e.target.value)}
                  className="w-full px-3 py-2 text-sm border border-slate-300 rounded-lg"
                />
              </div>
            </div>

            <div className="flex justify-end gap-2 pt-2">
              <button
                type="button"
                onClick={() => setShowNewExam(false)}
                className="px-4 py-2 text-sm font-medium text-slate-700 bg-white border border-slate-300 rounded-lg"
              >
                Cancel
              </button>
              <button
                type="submit"
                className="px-4 py-2 text-sm font-medium text-white bg-slate-900 rounded-lg hover:bg-slate-800"
              >
                Create Exam
              </button>
            </div>
          </form>
        </div>
      )}
    </div>
  );
};
