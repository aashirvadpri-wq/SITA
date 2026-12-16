import React, { useMemo, useRef, useState } from 'react';
import { Download, Printer, User } from 'lucide-react';
import { formatClassLabel, getCurriculumForClass } from '../config/curriculum';
import { CLASS_LIST, type ClassKey, type Exam, type SchoolProfile, type Student } from '../types/school';
import { exportBulkElementsToPdf, exportElementToPdf } from '../utils/exportUtils';
import { DigitalQrBadge } from './DigitalQrBadge';

const DEFAULT_CREST = '/assets/aistudio/WhatsApp_Image_2026-07-06_at_22.11.40_9179c1f0.jpeg';

interface AdmitCardStudioProps {
  students: Student[];
  photos: Record<string, string>;
  exams: Exam[];
  schoolProfile: SchoolProfile;
  selectedClass: ClassKey;
  selectedExamId: string;
  selectedStudentId: string | null;
  onSelectClass: (cls: ClassKey) => void;
  onSelectExamId: (examId: string) => void;
  onSelectStudentId: (id: string | null) => void;
}

export const AdmitCardStudio: React.FC<AdmitCardStudioProps> = ({
  students,
  photos,
  exams,
  schoolProfile,
  selectedClass,
  selectedExamId,
  selectedStudentId,
  onSelectClass,
  onSelectExamId,
  onSelectStudentId,
}) => {
  const [mode, setMode] = useState<'single' | 'batch'>('single');
  const [exporting, setExporting] = useState(false);

  const singleRef = useRef<HTMLDivElement>(null);
  const batchRefs = useRef<(HTMLDivElement | null)[]>([]);

  const activeExam = exams.find((e) => e.id === selectedExamId) || exams[0];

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

  const logoSrc = schoolProfile.logoDataUrl || DEFAULT_CREST;

  const handleDownloadPdf = async () => {
    if (!activeExam) return;
    setExporting(true);
    try {
      if (mode === 'single' && singleRef.current && activeStudent) {
        await exportElementToPdf(
          singleRef.current,
          `AdmitCard_${activeStudent.className}_${activeStudent.rollNo}_${activeStudent.name}.pdf`
        );
      } else if (mode === 'batch') {
        const nodes = batchRefs.current.filter((n): n is HTMLDivElement => n !== null);
        await exportBulkElementsToPdf(
          nodes,
          `AdmitCards_Class_${selectedClass}_${activeExam.examName}.pdf`
        );
      }
    } finally {
      setExporting(false);
    }
  };

  const renderCard = (student: Student) => {
    const photoUrl = photos[student.id];
    const curriculum = getCurriculumForClass(student.className);
    const subjectNames = [
      ...curriculum.numericSubjects.map((s) => s.label),
      ...curriculum.gradeSubjects.map((g) => g.label),
    ];

    return (
      <div className="bg-white border-2 border-slate-900 rounded-lg p-6 text-slate-900 max-w-[794px] mx-auto">
        {/* School Header */}
        <div className="flex items-center justify-between gap-4 pb-4 border-b-2 border-slate-900">
          <div className="flex items-center gap-4">
            <img
              src={logoSrc}
              alt="School Crest"
              className="w-16 h-16 object-contain rounded-md border border-slate-200 bg-white p-1 shrink-0"
              referrerPolicy="no-referrer"
            />
            <div>
              <h2 className="font-display text-lg font-bold tracking-tight text-slate-950 uppercase">
                {schoolProfile.schoolName}
              </h2>
              <p className="text-xs text-slate-600">{schoolProfile.schoolTagline}</p>
              {schoolProfile.schoolAddress && (
                <p className="text-[11px] text-slate-500 mt-0.5">{schoolProfile.schoolAddress}</p>
              )}
            </div>
          </div>

          <div className="text-right shrink-0">
            <div className="inline-block px-3 py-1 bg-slate-900 text-white text-xs font-bold tracking-wider uppercase rounded">
              ADMIT CARD
            </div>
            <div className="text-xs font-semibold text-slate-800 mt-1.5">
              {activeExam?.examName}
            </div>
            <div className="text-[11px] font-mono-tabular text-slate-500">
              Session: {activeExam?.session || schoolProfile.currentSession}
            </div>
          </div>
        </div>

        {/* Student Identity Grid */}
        <div className="grid grid-cols-12 gap-4 py-4 border-b border-slate-300">
          <div className="col-span-9 grid grid-cols-2 gap-x-6 gap-y-2 text-xs">
            <div>
              <span className="text-slate-500 block text-[11px]">Candidate Name</span>
              <span className="font-bold text-sm text-slate-950">{student.name}</span>
            </div>
            <div>
              <span className="text-slate-500 block text-[11px]">Class & Roll No.</span>
              <span className="font-bold text-sm font-mono-tabular text-slate-950">
                {formatClassLabel(student.className)}
                {student.section ? ` (${student.section})` : ''} · Roll {student.rollNo}
              </span>
            </div>
            <div>
              <span className="text-slate-500 block text-[11px]">Father&apos;s Name</span>
              <span className="font-semibold text-slate-800">{student.fatherName || '—'}</span>
            </div>
            <div>
              <span className="text-slate-500 block text-[11px]">Mother&apos;s Name</span>
              <span className="font-semibold text-slate-800">{student.motherName || '—'}</span>
            </div>
            <div>
              <span className="text-slate-500 block text-[11px]">Date of Birth & Gender</span>
              <span className="font-mono-tabular font-medium text-slate-800">
                {student.dob || '—'} · {student.gender || '—'}
              </span>
            </div>
            <div>
              <span className="text-slate-500 block text-[11px]">PEN / APAAR ID</span>
              <span className="font-mono-tabular font-medium text-slate-800">
                {student.penNo || '—'} / {student.aparId || '—'}
              </span>
            </div>
          </div>

          <div className="col-span-3 flex flex-col items-end justify-between">
            <div className="w-24 h-28 border border-slate-400 rounded bg-slate-50 overflow-hidden flex items-center justify-center">
              {photoUrl ? (
                <img
                  src={photoUrl}
                  alt={student.name}
                  className="w-full h-full object-cover"
                  referrerPolicy="no-referrer"
                />
              ) : (
                <User className="w-8 h-8 text-slate-300" />
              )}
            </div>
          </div>
        </div>

        {/* Subjects & Schedule */}
        <div className="py-3 border-b border-slate-300 space-y-2">
          <div className="flex items-center justify-between text-xs">
            <span className="font-semibold text-slate-800">
              Registered Examination Subjects ({subjectNames.length})
            </span>
            {activeExam?.startDate && (
              <span className="font-mono-tabular text-slate-600">
                Exam Dates: {activeExam.startDate} to {activeExam.endDate || '—'}
              </span>
            )}
          </div>
          <p className="text-xs text-slate-700 leading-relaxed">{subjectNames.join('  ·  ')}</p>
          {activeExam?.timetableNote && (
            <p className="text-xs font-medium text-slate-800 bg-slate-50 px-3 py-1.5 rounded border border-slate-200">
              {activeExam.timetableNote}
            </p>
          )}
        </div>

        {/* Instructions + Signatures */}
        <div className="pt-4 flex flex-col sm:flex-row justify-between gap-4 items-end">
          <div className="flex-1 text-[11px] text-slate-600 whitespace-pre-line leading-relaxed">
            <span className="font-semibold text-slate-800 block mb-0.5">
              Examination Instructions:
            </span>
            {activeExam?.instructions}
          </div>

          <div className="flex items-end gap-5 shrink-0">
            <DigitalQrBadge seed={`${student.id}-${activeExam?.id}-${student.rollNo}`} size={48} />

            <div className="text-center min-w-[110px]">
              <div className="h-10 flex items-end justify-center mb-1">
                {schoolProfile.examControllerSigDataUrl && (
                  <img
                    src={schoolProfile.examControllerSigDataUrl}
                    alt="Exam Controller Signature"
                    className="max-h-10 object-contain"
                    referrerPolicy="no-referrer"
                  />
                )}
              </div>
              <div className="border-t border-slate-700 pt-1 text-[10px] font-semibold text-slate-800">
                {schoolProfile.examControllerName || 'Exam Controller'}
              </div>
              <div className="text-[9px] text-slate-500">Controller of Exams</div>
            </div>

            <div className="text-center min-w-[120px]">
              <div className="h-10 flex items-end justify-center mb-1">
                {schoolProfile.principalSigDataUrl && (
                  <img
                    src={schoolProfile.principalSigDataUrl}
                    alt="Principal Signature"
                    className="max-h-10 object-contain"
                    referrerPolicy="no-referrer"
                  />
                )}
              </div>
              <div className="border-t border-slate-700 pt-1 text-[10px] font-semibold text-slate-800">
                {schoolProfile.principalName}
              </div>
              <div className="text-[9px] text-slate-500">Principal</div>
            </div>
          </div>
        </div>
      </div>
    );
  };

  return (
    <div className="space-y-5">
      {/* Controls Bar */}
      <div className="no-print bg-white border border-slate-200 rounded-xl p-4 flex flex-col lg:flex-row lg:items-center justify-between gap-4">
        <div className="flex flex-wrap items-center gap-3">
          <div>
            <label className="block text-xs font-medium text-slate-500 mb-1">Exam Term</label>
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
            className="inline-flex items-center gap-1.5 px-4 py-2 text-xs font-medium text-slate-800 bg-white border border-slate-300 rounded-lg hover:bg-slate-50 disabled:opacity-40 transition-colors"
          >
            <Download className="w-4 h-4" />
            {exporting ? 'Generating PDF...' : 'Download PDF'}
          </button>
          <button
            type="button"
            onClick={() => window.print()}
            disabled={classStudents.length === 0}
            className="inline-flex items-center gap-1.5 px-4 py-2 text-xs font-medium text-white bg-slate-900 rounded-lg hover:bg-slate-800 disabled:opacity-40 transition-colors"
          >
            <Printer className="w-4 h-4" />
            Print Admit Card
          </button>
        </div>
      </div>

      {/* Preview Canvas */}
      {classStudents.length === 0 ? (
        <div className="bg-white border border-slate-200 rounded-xl p-12 text-center">
          <h3 className="font-display text-base font-semibold text-slate-900">
            No Students in {formatClassLabel(selectedClass)}
          </h3>
          <p className="text-sm text-slate-500 mt-1">
            Register students in this class to generate their examination Admit Cards.
          </p>
        </div>
      ) : mode === 'single' && activeStudent ? (
        <div ref={singleRef} className="print-only-container">
          {renderCard(activeStudent)}
        </div>
      ) : (
        <div className="space-y-6 print-only-container">
          {classStudents.map((stu, idx) => (
            <div
              key={stu.id}
              ref={(el) => {
                batchRefs.current[idx] = el;
              }}
              className="print-page-break"
            >
              {renderCard(stu)}
            </div>
          ))}
        </div>
      )}
    </div>
  );
};
