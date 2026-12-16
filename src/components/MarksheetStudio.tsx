import React, { useMemo, useRef, useState } from 'react';
import { Download, PenLine, Printer, ShieldCheck, User } from 'lucide-react';
import { formatClassLabel, getCurriculumForClass } from '../config/curriculum';
import {
  CLASS_LIST,
  type ClassConfig,
  type ClassKey,
  type Exam,
  type Marksheet,
  type SchoolProfile,
  type Student,
} from '../types/school';
import { resolveCompositeMarksheet } from '../utils/examComposite';
import { exportBulkElementsToPdf, exportElementToPdf } from '../utils/exportUtils';
import { DigitalQrBadge } from './DigitalQrBadge';

const DEFAULT_CREST = '/assets/aistudio/WhatsApp_Image_2026-07-06_at_22.11.40_9179c1f0.jpeg';

interface MarksheetStudioProps {
  students: Student[];
  photos: Record<string, string>;
  exams: Exam[];
  marksheets: Marksheet[];
  schoolProfile: SchoolProfile;
  classConfigs: Record<string, ClassConfig>;
  selectedClass: ClassKey;
  selectedExamId: string;
  selectedStudentId: string | null;
  onSelectClass: (cls: ClassKey) => void;
  onSelectExamId: (examId: string) => void;
  onSelectStudentId: (id: string | null) => void;
  onGoToMarksEntry: (student: Student) => void;
}

const ScoreGaugeRing: React.FC<{ percentage: number; grade: string }> = ({
  percentage,
  grade,
}) => {
  const radius = 25;
  const circumference = 2 * Math.PI * radius;
  const clamped = Math.max(0, Math.min(100, percentage));
  const strokeDashoffset = circumference - (clamped / 100) * circumference;

  return (
    <div className="relative w-16 h-16 shrink-0 flex items-center justify-center bg-white rounded-full border border-slate-200">
      <svg className="w-16 h-16 -rotate-90" viewBox="0 0 64 64">
        <circle
          cx="32"
          cy="32"
          r={radius}
          fill="none"
          stroke="#e2e8f0"
          strokeWidth="4.5"
        />
        <circle
          cx="32"
          cy="32"
          r={radius}
          fill="none"
          stroke={clamped >= 75 ? '#0284c7' : clamped >= 45 ? '#4338ca' : '#b45309'}
          strokeWidth="4.5"
          strokeLinecap="round"
          strokeDasharray={circumference}
          strokeDashoffset={strokeDashoffset}
        />
      </svg>
      <div className="absolute inset-0 flex flex-col items-center justify-center text-center">
        <span className="font-mono-tabular text-xs font-bold text-slate-950 leading-none">
          {grade}
        </span>
        <span className="font-mono-tabular text-[9px] text-slate-600 mt-0.5">
          {Math.round(clamped)}%
        </span>
      </div>
    </div>
  );
};

export const MarksheetStudio: React.FC<MarksheetStudioProps> = ({
  students,
  photos,
  exams,
  marksheets,
  schoolProfile,
  classConfigs,
  selectedClass,
  selectedExamId,
  selectedStudentId,
  onSelectClass,
  onSelectExamId,
  onSelectStudentId,
  onGoToMarksEntry,
}) => {
  const [mode, setMode] = useState<'single' | 'batch'>('single');
  const [exporting, setExporting] = useState(false);

  const singleRef = useRef<HTMLDivElement>(null);
  const batchRefs = useRef<(HTMLDivElement | null)[]>([]);

  const activeExam = exams.find((e) => e.id === selectedExamId) || exams[0];

  const terminalShortcutExams = useMemo(() => {
    const targetIds = ['term1_2026_27', 'term2_2026_27', 'annual_2026_27'];
    return targetIds
      .map((id) => exams.find((e) => e.id === id))
      .filter((e): e is Exam => Boolean(e));
  }, [exams]);

  const classStudents = useMemo(
    () =>
      students
        .filter((s) => s.className === selectedClass)
        .sort((a, b) => a.rollNo.localeCompare(b.rollNo, undefined, { numeric: true })),
    [students, selectedClass]
  );

  const activeStudent = useMemo(() => {
    if (selectedStudentId) {
      const m = classStudents.find((s) => s.id === selectedStudentId);
      if (m) return m;
    }
    return classStudents[0] || null;
  }, [classStudents, selectedStudentId]);

  const classComposites = useMemo(() => {
    const map = new Map<string, ReturnType<typeof resolveCompositeMarksheet>>();
    for (const stu of classStudents) {
      map.set(stu.id, resolveCompositeMarksheet(stu.id, stu.className, activeExam, marksheets));
    }
    return map;
  }, [classStudents, activeExam, marksheets]);

  const rankMap = useMemo(() => {
    const map = new Map<string, number>();
    if (!activeExam) return map;
    const ranked = classStudents
      .map((s) => ({ studentId: s.id, comp: classComposites.get(s.id)! }))
      .filter((item) => item.comp?.hasAnyData)
      .sort((a, b) => b.comp.percentage - a.comp.percentage);

    let rank = 0;
    let lastPct = -1;
    ranked.forEach((item, idx) => {
      if (item.comp.percentage !== lastPct) {
        rank = idx + 1;
        lastPct = item.comp.percentage;
      }
      map.set(item.studentId, rank);
    });
    return map;
  }, [classStudents, classComposites, activeExam]);

  const logoSrc = schoolProfile.logoDataUrl || DEFAULT_CREST;

  const handleDownloadPdf = async () => {
    if (!activeExam) return;
    setExporting(true);
    try {
      if (mode === 'single' && singleRef.current && activeStudent) {
        await exportElementToPdf(
          singleRef.current,
          `Marksheet_${activeExam.id}_${activeStudent.className}_${activeStudent.rollNo}_${activeStudent.name}.pdf`
        );
      } else if (mode === 'batch') {
        const nodes = batchRefs.current.filter((n): n is HTMLDivElement => n !== null);
        await exportBulkElementsToPdf(
          nodes,
          `Marksheets_Class_${selectedClass}_${activeExam.examName}.pdf`
        );
      }
    } finally {
      setExporting(false);
    }
  };

  const renderMarksheet = (student: Student, refSetter?: (el: HTMLDivElement | null) => void) => {
    const comp =
      classComposites.get(student.id) ??
      resolveCompositeMarksheet(student.id, student.className, activeExam, marksheets);
    const photoUrl = photos[student.id];
    const curriculum = getCurriculumForClass(student.className);
    const classTeacher = classConfigs[student.className];
    const rank = rankMap.get(student.id);
    const verificationCode = `SITA-${student.className}-${student.rollNo}-${comp.grandObtained
      .toString()
      .padStart(3, '0')}`;

    const isAnnual = comp.examKind === 'annual';
    const isUnitTest = comp.examKind === 'unit_test';

    const sumUT = comp.rows.reduce((acc, r) => acc + r.unitTest, 0);
    const sumViva = comp.rows.reduce((acc, r) => acc + r.viva, 0);
    const sumWritten = comp.rows.reduce((acc, r) => acc + r.written, 0);
    const sumTerm1 = comp.rows.reduce((acc, r) => acc + (r.hasTerm1 ? r.term1Total : 0), 0);
    const sumTerm2 = comp.rows.reduce((acc, r) => acc + (r.hasTerm2 ? r.term2Total : 0), 0);

    return (
      <div
        ref={refSetter}
        className="a4-marksheet-sheet w-[794px] min-h-[1122px] mx-auto bg-white p-5 text-slate-900 flex flex-col"
      >
        {/* Outer Low-Ink A4 Official Frame */}
        <div className="flex-1 flex flex-col border-2 border-slate-700 rounded-md overflow-hidden bg-white">
          <div className="flex-1 flex flex-col border border-slate-300 m-1 rounded-sm overflow-hidden">
            {/* Low-Ink Clean Architectural Header */}
            <div
              className="px-5 py-4 border-b-2 border-sky-600 bg-white flex items-center justify-between gap-4"
              style={{
                backgroundImage:
                  'linear-gradient(to right, rgba(14, 165, 233, 0.05), transparent 60%)',
              }}
            >
              <div className="flex items-center gap-3.5 min-w-0">
                <img
                  src={logoSrc}
                  alt="School Emblem"
                  className="w-16 h-16 rounded-lg bg-white p-0.5 object-contain shrink-0 border border-slate-300"
                  referrerPolicy="no-referrer"
                />
                <div className="min-w-0">
                  <div className="text-[10.5px] tracking-[0.18em] text-sky-700 font-semibold uppercase">
                    Academic Progress Report · Session{' '}
                    {activeExam?.session || schoolProfile.currentSession}
                  </div>
                  <h2 className="font-display text-xl font-bold tracking-tight text-slate-950 uppercase mt-0.5 leading-tight">
                    {schoolProfile.schoolName}
                  </h2>
                  <p className="text-[11px] text-slate-600 mt-0.5">
                    {schoolProfile.schoolTagline}
                    {schoolProfile.schoolAddress ? ` · ${schoolProfile.schoolAddress}` : ''}
                    {schoolProfile.schoolContact ? ` · Ph: ${schoolProfile.schoolContact}` : ''}
                  </p>
                </div>
              </div>

              <div className="flex items-center gap-3 shrink-0">
                <div className="text-right">
                  <div className="text-xs font-bold text-slate-950">{activeExam?.examName}</div>
                  <div className="inline-flex items-center gap-1 text-[10px] text-sky-700 font-mono-tabular mt-0.5">
                    <ShieldCheck className="w-3 h-3" />
                    {verificationCode}
                  </div>
                </div>
                <DigitalQrBadge seed={`${verificationCode}-${student.penNo}`} size={48} />
              </div>
            </div>

            {/* Complete Student Details Grid */}
            <div className="px-5 py-3.5 bg-slate-50/70 border-b border-slate-300 flex items-start justify-between gap-4">
              <div className="grid grid-cols-4 gap-x-4 gap-y-2.5 flex-1 text-[11px]">
                <div>
                  <span className="text-[9.5px] text-slate-500 uppercase block">Student Name</span>
                  <span className="font-bold text-xs text-slate-950">{student.name}</span>
                </div>
                <div>
                  <span className="text-[9.5px] text-slate-500 uppercase block">
                    Class &amp; Roll No.
                  </span>
                  <span className="font-bold font-mono-tabular text-xs text-slate-950">
                    {formatClassLabel(student.className)}
                    {student.section ? ` (${student.section})` : ''} · #{student.rollNo}
                  </span>
                </div>
                <div>
                  <span className="text-[9.5px] text-slate-500 uppercase block">
                    Date of Birth / Gender
                  </span>
                  <span className="font-mono-tabular font-medium text-slate-800">
                    {student.dob || '—'} · {student.gender || '—'}
                  </span>
                </div>
                <div>
                  <span className="text-[9.5px] text-slate-500 uppercase block">
                    {isUnitTest ? 'Session' : 'Attendance'}
                  </span>
                  <span className="font-mono-tabular font-medium text-slate-800">
                    {isUnitTest
                      ? activeExam?.session || schoolProfile.currentSession
                      : comp.attendanceDays
                      ? `${comp.attendanceDays} / ${comp.totalWorkingDays || '-'} Days`
                      : '—'}
                  </span>
                </div>

                <div>
                  <span className="text-[9.5px] text-slate-500 uppercase block">
                    Father&apos;s Name
                  </span>
                  <span className="font-semibold text-slate-800">{student.fatherName || '—'}</span>
                </div>
                <div>
                  <span className="text-[9.5px] text-slate-500 uppercase block">
                    Mother&apos;s Name
                  </span>
                  <span className="font-semibold text-slate-800">{student.motherName || '—'}</span>
                </div>
                <div>
                  <span className="text-[9.5px] text-slate-500 uppercase block">
                    Student Aadhaar
                  </span>
                  <span className="font-mono-tabular text-slate-800">
                    {student.aadharNo || '—'}
                  </span>
                </div>
                <div>
                  <span className="text-[9.5px] text-slate-500 uppercase block">
                    PEN / APAAR ID
                  </span>
                  <span className="font-mono-tabular text-slate-800">
                    {student.penNo || '—'} / {student.aparId || '—'}
                  </span>
                </div>

                <div>
                  <span className="text-[9.5px] text-slate-500 uppercase block">
                    Father Aadhaar
                  </span>
                  <span className="font-mono-tabular text-slate-700">
                    {student.fatherAadhar || '—'}
                  </span>
                </div>
                <div>
                  <span className="text-[9.5px] text-slate-500 uppercase block">
                    Mother Aadhaar
                  </span>
                  <span className="font-mono-tabular text-slate-700">
                    {student.motherAadhar || '—'}
                  </span>
                </div>
                <div>
                  <span className="text-[9.5px] text-slate-500 uppercase block">Contact No.</span>
                  <span className="font-mono-tabular text-slate-700">
                    {student.contactNo || '—'}
                  </span>
                </div>
                <div>
                  <span className="text-[9.5px] text-slate-500 uppercase block">Address</span>
                  <span className="text-slate-700 truncate block" title={student.address}>
                    {student.address || '—'}
                  </span>
                </div>
              </div>

              <div className="w-[78px] h-[94px] rounded border border-slate-300 bg-white overflow-hidden shrink-0 flex items-center justify-center">
                {photoUrl ? (
                  <img
                    src={photoUrl}
                    alt={student.name}
                    className="w-full h-full object-cover"
                    referrerPolicy="no-referrer"
                  />
                ) : (
                  <User className="w-6 h-6 text-slate-300" />
                )}
              </div>
            </div>

            {/* Main A4 Scholastic Body */}
            <div className="flex-1 px-5 py-4 flex flex-col">
              <div className="flex items-center justify-between mb-2.5">
                <h3 className="text-[11px] font-bold tracking-wide text-slate-800 uppercase">
                  {isAnnual
                    ? 'Consolidated Annual Statement of Marks (1st Term + 2nd Term + Unit Test 3 + Annual)'
                    : isUnitTest
                    ? 'Unit Test Subject Assessment Report'
                    : `Scholastic Statement of Marks (${comp.linkedUnitTestLabel} + ${activeExam?.examName})`}
                </h3>
                <button
                  type="button"
                  onClick={() => onGoToMarksEntry(student)}
                  className="no-print inline-flex items-center gap-1 text-xs font-medium text-sky-700 hover:text-sky-900"
                >
                  <PenLine className="w-3.5 h-3.5" />
                  {comp.hasCurrentRecord ? 'Edit Marks' : 'Enter Marks'}
                </button>
              </div>

              <table className="w-full text-left border-collapse border border-slate-300 text-[11.5px]">
                <thead>
                  <tr className="bg-sky-50/80 text-slate-900 border-b border-slate-300">
                    <th className="py-2 px-3 font-semibold">Subject</th>
                    {isUnitTest ? (
                      <>
                        <th className="py-2 px-3 text-right font-semibold">Max Marks</th>
                        <th className="py-2 px-3 text-right font-semibold">Marks Obtained</th>
                        <th className="py-2 px-3 text-center font-semibold">Grade</th>
                        <th className="py-2 px-3 text-right font-semibold">Percentage</th>
                      </>
                    ) : isAnnual ? (
                      <>
                        <th className="py-2 px-2 text-right font-semibold">1st Term (100)</th>
                        <th className="py-2 px-2 text-right font-semibold">2nd Term (100)</th>
                        <th className="py-2 px-2 text-right font-semibold">UT-3 (20)</th>
                        {curriculum.hasViva && (
                          <th className="py-2 px-2 text-right font-semibold">Ann. Viva (20)</th>
                        )}
                        <th className="py-2 px-2 text-right font-semibold">
                          Ann. Written ({curriculum.hasViva ? 60 : 80})
                        </th>
                        <th className="py-2 px-2 text-right font-semibold">Annual Total (100)</th>
                        <th className="py-2 px-2 text-right font-semibold">Grand Total</th>
                        <th className="py-2 px-2 text-center font-semibold">Grade</th>
                      </>
                    ) : (
                      <>
                        <th className="py-2 px-3 text-right font-semibold">
                          {comp.linkedUnitTestLabel} (20)
                        </th>
                        {curriculum.hasViva && (
                          <th className="py-2 px-3 text-right font-semibold">Viva (20)</th>
                        )}
                        <th className="py-2 px-3 text-right font-semibold">
                          Written ({curriculum.hasViva ? 60 : 80})
                        </th>
                        <th className="py-2 px-3 text-right font-semibold">Total (100)</th>
                        <th className="py-2 px-3 text-center font-semibold">Grade</th>
                      </>
                    )}
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-200">
                  {comp.rows.map((row) => (
                    <tr key={row.key} className="bg-white">
                      <td className="py-2 px-3 font-semibold text-slate-900">{row.label}</td>
                      {isUnitTest ? (
                        <>
                          <td className="py-2 px-3 text-right font-mono-tabular text-slate-600">
                            20
                          </td>
                          <td className="py-2 px-3 text-right font-mono-tabular font-bold text-slate-950">
                            {comp.hasAnyData ? row.unitTest : '—'}
                          </td>
                          <td className="py-2 px-3 text-center font-mono-tabular font-semibold text-sky-700">
                            {row.grade}
                          </td>
                          <td className="py-2 px-3 text-right font-mono-tabular text-slate-600">
                            {comp.hasAnyData ? `${row.percentage}%` : '—'}
                          </td>
                        </>
                      ) : isAnnual ? (
                        <>
                          <td className="py-2 px-2 text-right font-mono-tabular text-slate-700">
                            {row.hasTerm1 ? row.term1Total : '—'}
                          </td>
                          <td className="py-2 px-2 text-right font-mono-tabular text-slate-700">
                            {row.hasTerm2 ? row.term2Total : '—'}
                          </td>
                          <td className="py-2 px-2 text-right font-mono-tabular text-slate-700">
                            {comp.hasAnnualData ? row.unitTest : '—'}
                          </td>
                          {curriculum.hasViva && (
                            <td className="py-2 px-2 text-right font-mono-tabular text-slate-700">
                              {comp.hasCurrentRecord ? row.viva : '—'}
                            </td>
                          )}
                          <td className="py-2 px-2 text-right font-mono-tabular text-slate-700">
                            {comp.hasCurrentRecord ? row.written : '—'}
                          </td>
                          <td className="py-2 px-2 text-right font-mono-tabular font-semibold text-slate-900">
                            {comp.hasAnnualData ? row.annualTotal : '—'}
                          </td>
                          <td className="py-2 px-2 text-right font-mono-tabular font-bold text-slate-950">
                            {comp.hasAnyData ? `${row.grandTotal}/${row.grandMax}` : '—'}
                          </td>
                          <td className="py-2 px-2 text-center font-mono-tabular font-bold text-sky-700">
                            {row.grade}
                          </td>
                        </>
                      ) : (
                        <>
                          <td className="py-2 px-3 text-right font-mono-tabular text-slate-700">
                            {comp.hasLinkedUtRecord || comp.hasCurrentRecord ? row.unitTest : '—'}
                          </td>
                          {curriculum.hasViva && (
                            <td className="py-2 px-3 text-right font-mono-tabular text-slate-700">
                              {comp.hasCurrentRecord ? row.viva : '—'}
                            </td>
                          )}
                          <td className="py-2 px-3 text-right font-mono-tabular text-slate-700">
                            {comp.hasCurrentRecord ? row.written : '—'}
                          </td>
                          <td className="py-2 px-3 text-right font-mono-tabular font-bold text-slate-950">
                            {comp.hasAnyData ? row.currentExamTotal : '—'}
                          </td>
                          <td className="py-2 px-3 text-center font-mono-tabular font-bold text-sky-700">
                            {row.grade}
                          </td>
                        </>
                      )}
                    </tr>
                  ))}
                </tbody>
                <tfoot>
                  <tr className="bg-slate-50 border-t-2 border-slate-300 font-bold text-slate-950">
                    <td className="py-2 px-3">Total</td>
                    {isUnitTest ? (
                      <>
                        <td className="py-2 px-3 text-right font-mono-tabular">
                          {comp.grandMax}
                        </td>
                        <td className="py-2 px-3 text-right font-mono-tabular">
                          {comp.hasAnyData ? comp.grandObtained : '—'}
                        </td>
                        <td className="py-2 px-3 text-center font-mono-tabular text-sky-800">
                          {comp.overallGrade}
                        </td>
                        <td className="py-2 px-3 text-right font-mono-tabular">
                          {comp.hasAnyData ? `${comp.percentage}%` : '—'}
                        </td>
                      </>
                    ) : isAnnual ? (
                      <>
                        <td className="py-2 px-2 text-right font-mono-tabular">
                          {comp.hasTerm1Data ? sumTerm1 : '—'}
                        </td>
                        <td className="py-2 px-2 text-right font-mono-tabular">
                          {comp.hasTerm2Data ? sumTerm2 : '—'}
                        </td>
                        <td className="py-2 px-2 text-right font-mono-tabular">
                          {comp.hasAnnualData ? sumUT : '—'}
                        </td>
                        {curriculum.hasViva && (
                          <td className="py-2 px-2 text-right font-mono-tabular">
                            {comp.hasCurrentRecord ? sumViva : '—'}
                          </td>
                        )}
                        <td className="py-2 px-2 text-right font-mono-tabular">
                          {comp.hasCurrentRecord ? sumWritten : '—'}
                        </td>
                        <td className="py-2 px-2 text-right font-mono-tabular">
                          {comp.hasAnnualData ? comp.currentObtained : '—'}
                        </td>
                        <td className="py-2 px-2 text-right font-mono-tabular">
                          {comp.hasAnyData ? `${comp.grandObtained}/${comp.grandMax}` : '—'}
                        </td>
                        <td className="py-2 px-2 text-center font-mono-tabular text-sky-800">
                          {comp.overallGrade}
                        </td>
                      </>
                    ) : (
                      <>
                        <td className="py-2 px-3 text-right font-mono-tabular">
                          {comp.hasLinkedUtRecord || comp.hasCurrentRecord ? sumUT : '—'}
                        </td>
                        {curriculum.hasViva && (
                          <td className="py-2 px-3 text-right font-mono-tabular">
                            {comp.hasCurrentRecord ? sumViva : '—'}
                          </td>
                        )}
                        <td className="py-2 px-3 text-right font-mono-tabular">
                          {comp.hasCurrentRecord ? sumWritten : '—'}
                        </td>
                        <td className="py-2 px-3 text-right font-mono-tabular">
                          {comp.hasAnyData ? `${comp.grandObtained}/${comp.grandMax}` : '—'}
                        </td>
                        <td className="py-2 px-3 text-center font-mono-tabular text-sky-800">
                          {comp.overallGrade}
                        </td>
                      </>
                    )}
                  </tr>
                </tfoot>
              </table>

              {/* Co-Scholastic & Skill Subjects ONLY on Terminal & Annual Marksheets */}
              {!isUnitTest && curriculum.gradeSubjects.length > 0 && (
                <div className="mt-4">
                  <div className="text-[10.5px] font-bold tracking-wide text-slate-800 uppercase mb-2">
                    Co-Scholastic &amp; Foundational Skills Assessment (Grades)
                  </div>
                  <div className="grid grid-cols-4 gap-2">
                    {curriculum.gradeSubjects.map((gs) => (
                      <div
                        key={gs.key}
                        className="flex items-center justify-between px-3 py-1.5 bg-slate-50/70 border border-slate-200 rounded text-[11px]"
                      >
                        <span className="text-slate-700 truncate">{gs.label}</span>
                        <span className="font-mono-tabular font-bold text-slate-950 ml-1">
                          {comp.gradeMarks[gs.key] || '—'}
                        </span>
                      </div>
                    ))}
                  </div>
                </div>
              )}

              {/* Low-Ink Result Summary Strip */}
              <div className="mt-4 p-3.5 bg-slate-50/70 border border-slate-300 rounded-lg flex flex-wrap items-center justify-between gap-4">
                <div className="flex items-center gap-3.5">
                  <ScoreGaugeRing
                    percentage={comp.hasAnyData ? comp.percentage : 0}
                    grade={comp.overallGrade}
                  />
                  <div>
                    <div className="text-[10px] text-slate-500 uppercase tracking-wide">
                      {isAnnual ? 'Final Cumulative Grand Total' : 'Grand Total Score'}
                    </div>
                    <div className="text-lg font-bold font-mono-tabular text-slate-950">
                      {comp.hasAnyData ? `${comp.grandObtained} / ${comp.grandMax}` : 'Pending'}
                    </div>
                    <div className="text-[11px] font-mono-tabular text-slate-600">
                      {isAnnual && comp.hasAnnualData
                        ? `Annual Exam: ${comp.currentObtained}/${comp.currentMax} (${comp.currentPercentage}%) · Overall: ${comp.percentage}%`
                        : comp.hasAnyData
                        ? `${comp.percentage}% Aggregate`
                        : 'Enter marks to compute'}
                    </div>
                  </div>
                </div>

                <div className="grid grid-cols-3 gap-5 text-center sm:text-right">
                  <div>
                    <div className="text-[10px] text-slate-500 uppercase">Overall Grade</div>
                    <div className="text-base font-bold font-mono-tabular text-sky-800 mt-0.5">
                      {comp.overallGrade}
                    </div>
                  </div>
                  <div>
                    <div className="text-[10px] text-slate-500 uppercase">Class Rank</div>
                    <div className="text-base font-bold font-mono-tabular text-slate-950 mt-0.5">
                      {rank ? `#${rank}` : '—'}
                    </div>
                  </div>
                  <div>
                    <div className="text-[10px] text-slate-500 uppercase">Result</div>
                    <div
                      className={`text-xs font-bold mt-1 ${
                        comp.resultStatus === 'PASS' || comp.resultStatus === 'PROMOTED'
                          ? 'text-emerald-700'
                          : 'text-amber-700'
                      }`}
                    >
                      {comp.resultStatus}
                    </div>
                  </div>
                </div>
              </div>

              {!isUnitTest && (
                <div className="mt-3 px-3.5 py-2 bg-white border border-slate-200 rounded flex flex-col sm:flex-row sm:items-center justify-between gap-2 text-[11px]">
                  <div>
                    <span className="font-semibold text-slate-800">Teacher&apos;s Remark: </span>
                    <span className="text-slate-700">{comp.remark || '—'}</span>
                  </div>
                  <div className="text-[10.5px] font-mono-tabular text-slate-500 shrink-0">
                    Issued: {comp.issueDate}
                  </div>
                </div>
              )}

              {/* Grading Scale Reference & Bottom-Anchored 3-Authority Signatures */}
              <div className="mt-auto pt-4 space-y-4">
                <div className="px-3 py-1.5 border border-slate-200 rounded bg-slate-50/40 text-[9.5px] text-slate-600 flex flex-wrap items-center justify-between gap-2 font-mono-tabular">
                  <span className="font-semibold text-slate-700 uppercase">Grading Scale:</span>
                  <span>A+ (90–100%)</span>
                  <span>A (80–89%)</span>
                  <span>B+ (70–79%)</span>
                  <span>B (60–69%)</span>
                  <span>C+ (50–59%)</span>
                  <span>C (40–49%)</span>
                  <span>D (33–39%)</span>
                  <span>E (&lt;33%)</span>
                </div>

                <div className="pt-2 border-t border-slate-200 grid grid-cols-3 gap-6 text-center items-end">
                  <div>
                    <div className="h-12 flex items-end justify-center mb-1">
                      {classTeacher?.classTeacherSigDataUrl && (
                        <img
                          src={classTeacher.classTeacherSigDataUrl}
                          alt="Class Teacher Signature"
                          className="max-h-12 object-contain"
                          referrerPolicy="no-referrer"
                        />
                      )}
                    </div>
                    <div className="border-t border-slate-400 pt-1 text-[11px] font-semibold text-slate-900">
                      {classTeacher?.classTeacherName || 'Class Teacher'}
                    </div>
                    <div className="text-[9.5px] text-slate-500">
                      Class Teacher ({formatClassLabel(student.className)})
                    </div>
                  </div>

                  <div>
                    <div className="h-12 flex items-end justify-center mb-1">
                      {schoolProfile.examControllerSigDataUrl && (
                        <img
                          src={schoolProfile.examControllerSigDataUrl}
                          alt="Exam Controller Signature"
                          className="max-h-12 object-contain"
                          referrerPolicy="no-referrer"
                        />
                      )}
                    </div>
                    <div className="border-t border-slate-400 pt-1 text-[11px] font-semibold text-slate-900">
                      {schoolProfile.examControllerName || 'Exam Controller'}
                    </div>
                    <div className="text-[9.5px] text-slate-500">Examination Controller</div>
                  </div>

                  <div>
                    <div className="h-12 flex items-end justify-center mb-1">
                      {schoolProfile.principalSigDataUrl && (
                        <img
                          src={schoolProfile.principalSigDataUrl}
                          alt="Principal Signature"
                          className="max-h-12 object-contain"
                          referrerPolicy="no-referrer"
                        />
                      )}
                    </div>
                    <div className="border-t border-slate-400 pt-1 text-[11px] font-semibold text-slate-900">
                      {schoolProfile.principalName}
                    </div>
                    <div className="text-[9.5px] text-slate-500">Principal</div>
                  </div>
                </div>
              </div>
            </div>
          </div>
        </div>
      </div>
    );
  };

  return (
    <div className="space-y-5">
      {/* Controls Bar */}
      <div className="no-print bg-white border border-slate-200 rounded-xl p-4 space-y-3">
        <div className="flex flex-wrap items-center justify-between gap-3 pb-3 border-b border-slate-100">
          <div className="flex flex-wrap items-center gap-1.5">
            <span className="text-xs font-medium text-slate-500 mr-1">
              Quick Terminal &amp; Annual Print:
            </span>
            {terminalShortcutExams.map((tex) => {
              const isSelected = activeExam?.id === tex.id;
              return (
                <button
                  key={tex.id}
                  type="button"
                  onClick={() => onSelectExamId(tex.id)}
                  className={`px-3 py-1.5 text-xs font-semibold rounded-lg border transition-colors whitespace-nowrap ${
                    isSelected
                      ? 'bg-slate-950 text-white border-slate-950'
                      : 'bg-slate-50 text-slate-700 border-slate-200 hover:bg-slate-100'
                  }`}
                >
                  {tex.examName.replace(' (2026-27)', '')}
                </button>
              );
            })}
          </div>
          <span className="text-[11px] text-slate-500">
            Standard A4 Portrait (210 × 297 mm) · Low-Ink Blueprint
          </span>
        </div>

        <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-4">
          <div className="flex flex-wrap items-center gap-3">
            <div>
              <label className="block text-xs font-medium text-slate-500 mb-1">All Exams</label>
              <select
                value={activeExam?.id || ''}
                onChange={(e) => onSelectExamId(e.target.value)}
                className="px-3 py-2 text-sm border border-slate-300 rounded-lg bg-white"
              >
                {exams.map((ex) => (
                  <option key={ex.id} value={ex.id}>
                    {ex.examName}
                  </option>
                ))}
              </select>
            </div>

            <div>
              <label className="block text-xs font-medium text-slate-500 mb-1">Class</label>
              <select
                value={selectedClass}
                onChange={(e) => {
                  onSelectClass(e.target.value as ClassKey);
                  onSelectStudentId(null);
                }}
                className="px-3 py-2 text-sm border border-slate-300 rounded-lg bg-white"
              >
                {CLASS_LIST.map((cls) => (
                  <option key={cls} value={cls}>
                    {formatClassLabel(cls)}
                  </option>
                ))}
              </select>
            </div>

            {mode === 'single' && (
              <div>
                <label className="block text-xs font-medium text-slate-500 mb-1">Student</label>
                <select
                  value={activeStudent?.id || ''}
                  onChange={(e) => onSelectStudentId(e.target.value)}
                  className="px-3 py-2 text-sm border border-slate-300 rounded-lg bg-white min-w-[200px]"
                >
                  {classStudents.length === 0 ? (
                    <option value="">No students</option>
                  ) : (
                    classStudents.map((s) => (
                      <option key={s.id} value={s.id}>
                        Roll {s.rollNo} — {s.name}
                      </option>
                    ))
                  )}
                </select>
              </div>
            )}

            <div>
              <label className="block text-xs font-medium text-slate-500 mb-1">Print Mode</label>
              <div className="flex items-center p-1 bg-slate-100 rounded-lg">
                <button
                  type="button"
                  onClick={() => setMode('single')}
                  className={`px-3 py-1 text-xs font-medium rounded-md transition-colors ${
                    mode === 'single' ? 'bg-white text-slate-900 shadow-sm' : 'text-slate-600'
                  }`}
                >
                  Single Student
                </button>
                <button
                  type="button"
                  onClick={() => setMode('batch')}
                  className={`px-3 py-1 text-xs font-medium rounded-md transition-colors ${
                    mode === 'batch' ? 'bg-white text-slate-900 shadow-sm' : 'text-slate-600'
                  }`}
                >
                  All Class ({classStudents.length})
                </button>
              </div>
            </div>
          </div>

          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={handleDownloadPdf}
              disabled={exporting || classStudents.length === 0}
              className="inline-flex items-center gap-1.5 px-4 py-2 text-xs font-medium text-slate-800 bg-white border border-slate-300 rounded-lg hover:bg-slate-50 disabled:opacity-40 transition-colors whitespace-nowrap"
            >
              <Download className="w-4 h-4" />
              {exporting ? 'Generating A4 PDF...' : 'Download A4 PDF'}
            </button>
            <button
              type="button"
              onClick={() => window.print()}
              disabled={classStudents.length === 0}
              className="inline-flex items-center gap-1.5 px-4 py-2 text-xs font-medium text-white bg-slate-900 rounded-lg hover:bg-slate-800 disabled:opacity-40 transition-colors whitespace-nowrap"
            >
              <Printer className="w-4 h-4" />
              Print A4 Marksheet
            </button>
          </div>
        </div>
      </div>

      {classStudents.length === 0 ? (
        <div className="bg-white border border-slate-200 rounded-xl p-12 text-center">
          <h3 className="font-display text-base font-semibold text-slate-900">
            No Students in {formatClassLabel(selectedClass)}
          </h3>
          <p className="text-sm text-slate-500 mt-1">
            Add students and record their marks to generate A4 marksheets.
          </p>
        </div>
      ) : mode === 'single' && activeStudent ? (
        <div className="overflow-x-auto pb-2 print-only-container">
          {renderMarksheet(activeStudent, (el) => {
            singleRef.current = el;
          })}
        </div>
      ) : (
        <div className="space-y-8 overflow-x-auto pb-2 print-only-container">
          {classStudents.map((stu, idx) => (
            <div key={stu.id} className="print-page-break">
              {renderMarksheet(stu, (el) => {
                batchRefs.current[idx] = el;
              })}
            </div>
          ))}
        </div>
      )}
    </div>
  );
};
