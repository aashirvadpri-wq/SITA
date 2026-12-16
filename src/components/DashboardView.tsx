import React, { useMemo } from 'react';
import {
  Award,
  BookOpen,
  CreditCard,
  PenLine,
  Plus,
  Settings,
  Smartphone,
  Trash2,
  Users,
} from 'lucide-react';
import {
  FIXED_2026_27_EXAMS,
  formatClassLabel,
  getCurriculumForClass,
} from '../config/curriculum';

const FIXED_EXAM_IDS = new Set(FIXED_2026_27_EXAMS.map((e) => e.id));
import {
  CLASS_LIST,
  type ClassKey,
  type Exam,
  type Marksheet,
  type SchoolProfile,
  type Student,
} from '../types/school';

export type NavTab =
  | 'dashboard'
  | 'students'
  | 'mobile-form'
  | 'marks'
  | 'admit-cards'
  | 'marksheets'
  | 'settings';

interface DashboardViewProps {
  students: Student[];
  exams: Exam[];
  marksheets: Marksheet[];
  schoolProfile: SchoolProfile;
  selectedExamId: string;
  pendingMobileCount?: number;
  onSelectExamId: (examId: string) => void;
  onDeleteExam: (exam: Exam) => Promise<void>;
  onNavigate: (tab: NavTab) => void;
  onAddStudent: () => void;
}

export const DashboardView: React.FC<DashboardViewProps> = ({
  students,
  exams,
  marksheets,
  schoolProfile,
  selectedExamId,
  pendingMobileCount = 0,
  onSelectExamId,
  onDeleteExam,
  onNavigate,
  onAddStudent,
}) => {
  const activeExam = exams.find((e) => e.id === selectedExamId) || exams[0];

  const examMarksheetsCount = useMemo(() => {
    if (!activeExam) return 0;
    return marksheets.filter((m) => m.examId === activeExam.id).length;
  }, [marksheets, activeExam]);

  const classDistribution = useMemo(() => {
    return CLASS_LIST.map((cls) => {
      const count = students.filter((s) => s.className === cls).length;
      const markedCount = activeExam
        ? marksheets.filter((m) => m.examId === activeExam.id && m.className === cls).length
        : 0;
      const curr = getCurriculumForClass(cls);
      return {
        cls,
        label: formatClassLabel(cls),
        count,
        markedCount,
        subjectCount: curr.numericSubjects.length,
        gradeCount: curr.gradeSubjects.length,
      };
    });
  }, [students, marksheets, activeExam]);

  return (
    <div className="space-y-6">
      {/* Institutional Technological Welcome Header */}
      <div className="relative overflow-hidden bg-slate-950 text-white border border-slate-800 rounded-xl p-6 flex flex-col lg:flex-row lg:items-center justify-between gap-5">
        <div
          className="pointer-events-none absolute inset-0 opacity-25"
          style={{
            backgroundImage:
              'radial-gradient(circle at 85% 0%, rgba(14, 165, 233, 0.35), transparent 55%), linear-gradient(to right, rgba(148, 163, 184, 0.08) 1px, transparent 1px), linear-gradient(to bottom, rgba(148, 163, 184, 0.08) 1px, transparent 1px)',
            backgroundSize: '100% 100%, 28px 28px, 28px 28px',
          }}
        />
        <div className="relative">
          <div className="text-xs font-medium text-sky-400 tracking-wide">
            Session {schoolProfile.currentSession} · Principal: {schoolProfile.principalName}
          </div>
          <h2 className="font-display text-2xl font-bold text-white mt-1 tracking-tight">
            {schoolProfile.schoolName}
          </h2>
          <p className="text-sm text-slate-300 mt-1 max-w-2xl">
            Manage permanent student records (Nursery to Class 10), 2026-27 examination marks,
            Admit Cards, smart digital Marksheets, and Excel/PDF exports.
          </p>
        </div>

        <div className="relative flex flex-wrap items-center gap-2.5 shrink-0">
          <button
            type="button"
            onClick={onAddStudent}
            className="inline-flex items-center gap-2 px-4 py-2.5 text-xs font-bold text-slate-950 bg-sky-400 rounded-lg hover:bg-sky-300 transition-colors whitespace-nowrap"
          >
            <Plus className="w-4 h-4" />
            Register Student
          </button>
          <button
            type="button"
            onClick={() => onNavigate('marks')}
            className="inline-flex items-center gap-2 px-4 py-2.5 text-xs font-semibold text-white bg-slate-900 border border-slate-700 rounded-lg hover:bg-slate-800 transition-colors whitespace-nowrap"
          >
            <PenLine className="w-4 h-4" />
            Enter Marks
          </button>
        </div>
      </div>

      {/* 4 KPI Strip */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        <div className="bg-white border border-slate-200 rounded-xl p-5">
          <div className="flex items-center justify-between text-slate-500">
            <span className="text-xs font-medium">Total Students</span>
            <Users className="w-4 h-4" />
          </div>
          <div className="text-2xl font-bold font-mono-tabular text-slate-950 mt-2">
            {students.length}
          </div>
          <div className="text-xs text-slate-500 mt-1">Nursery to Class 10</div>
        </div>

        <div className="bg-white border border-slate-200 rounded-xl p-5">
          <div className="flex items-center justify-between text-slate-500">
            <span className="text-xs font-medium">Active Exam Term</span>
            <BookOpen className="w-4 h-4" />
          </div>
          <div className="text-base font-semibold text-slate-950 mt-2 truncate">
            {activeExam?.examName || 'No Exam'}
          </div>
          <div className="text-xs font-mono-tabular text-slate-500 mt-1">
            {exams.length} exam term{exams.length === 1 ? '' : 's'} scheduled
          </div>
        </div>

        <div className="bg-white border border-slate-200 rounded-xl p-5">
          <div className="flex items-center justify-between text-slate-500">
            <span className="text-xs font-medium">Marksheets Recorded</span>
            <Award className="w-4 h-4" />
          </div>
          <div className="text-2xl font-bold font-mono-tabular text-slate-950 mt-2">
            {examMarksheetsCount}
          </div>
          <div className="text-xs text-slate-500 mt-1 truncate">
            For {activeExam?.examName || 'current exam'}
          </div>
        </div>

        <div className="bg-white border border-slate-200 rounded-xl p-5">
          <div className="flex items-center justify-between text-slate-500">
            <span className="text-xs font-medium">School Authorities</span>
            <Settings className="w-4 h-4" />
          </div>
          <div className="text-sm font-semibold text-slate-950 mt-2 truncate">
            {schoolProfile.principalName}
          </div>
          <button
            type="button"
            onClick={() => onNavigate('settings')}
            className="text-xs font-medium text-sky-700 hover:underline mt-1"
          >
            Update Logo & Signatures
          </button>
        </div>
      </div>

      {/* Fixed 2026-27 Examination Cycle Strip */}
      <div className="bg-white border border-slate-200 rounded-xl p-5">
        <div className="flex flex-wrap items-center justify-between gap-2 mb-4">
          <div>
            <h3 className="font-display text-base font-semibold text-slate-900">
              2026-27 Examination Cycle
            </h3>
            <p className="text-xs text-slate-500">
              Unit Test 1 → 1st Terminal → Unit Test 2 → 2nd Terminal → Unit Test 3 → Annual Examination
            </p>
          </div>
          <span className="text-xs font-mono-tabular text-slate-500">
            Click an exam to enter marks or open marksheets
          </span>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-6 gap-3">
          {exams.map((exam, idx) => {
            const count = marksheets.filter((m) => m.examId === exam.id).length;
            const isSelected = activeExam?.id === exam.id;
            return (
              <div
                key={exam.id}
                onClick={() => onSelectExamId(exam.id)}
                className={`cursor-pointer rounded-lg border p-3.5 transition-colors flex flex-col justify-between gap-3 ${
                  isSelected
                    ? 'border-sky-500 bg-sky-50/50'
                    : 'border-slate-200 bg-slate-50/40 hover:border-slate-300 hover:bg-slate-50'
                }`}
              >
                <div>
                  <div className="flex items-center justify-between gap-2 text-[11px] font-mono-tabular text-slate-500">
                    <span>TERM {String(idx + 1).padStart(2, '0')}</span>
                    <div className="flex items-center gap-1.5">
                      <span>{exam.examType}</span>
                      {!FIXED_EXAM_IDS.has(exam.id) && (
                        <button
                          type="button"
                          onClick={(e) => {
                            e.stopPropagation();
                            onDeleteExam(exam);
                          }}
                          title="Remove extra exam"
                          className="p-0.5 text-rose-600 hover:text-rose-800 rounded"
                        >
                          <Trash2 className="w-3.5 h-3.5" />
                        </button>
                      )}
                    </div>
                  </div>
                  <div className="text-xs font-semibold text-slate-950 mt-1 leading-snug">
                    {exam.examName}
                  </div>
                  <div className="text-[11px] font-mono-tabular text-slate-500 mt-1.5">
                    {count} marksheet{count === 1 ? '' : 's'}
                  </div>
                </div>

                <div className="flex items-center gap-2 pt-2 border-t border-slate-200/80">
                  <button
                    type="button"
                    onClick={(e) => {
                      e.stopPropagation();
                      onSelectExamId(exam.id);
                      onNavigate('marks');
                    }}
                    className="flex-1 text-[11px] font-semibold text-slate-800 hover:text-sky-700 text-left"
                  >
                    Enter Marks
                  </button>
                  <button
                    type="button"
                    onClick={(e) => {
                      e.stopPropagation();
                      onSelectExamId(exam.id);
                      onNavigate('marksheets');
                    }}
                    className="text-[11px] font-semibold text-sky-700 hover:underline"
                  >
                    Marksheet
                  </button>
                </div>
              </div>
            );
          })}
        </div>
      </div>

      {/* Quick Module Launchers + Class-wise Enrollment Matrix */}
      <div className="grid grid-cols-1 xl:grid-cols-3 gap-6">
        {/* Class-wise Summary Table */}
        <div className="xl:col-span-2 bg-white border border-slate-200 rounded-xl overflow-hidden">
          <div className="px-5 py-4 border-b border-slate-200 flex items-center justify-between">
            <div>
              <h3 className="font-display text-base font-semibold text-slate-900">
                Class-Wise Strength & Curriculum Overview
              </h3>
              <p className="text-xs text-slate-500">
                Complete NUR to Class 10 structure configured for {activeExam?.examName || 'exams'}
              </p>
            </div>
            <button
              type="button"
              onClick={() => onNavigate('students')}
              className="text-xs font-medium text-slate-700 hover:text-slate-950"
            >
              View Directory
            </button>
          </div>

          <div className="overflow-x-auto">
            <table className="w-full text-left border-collapse text-xs">
              <thead>
                <tr className="bg-slate-50 border-b border-slate-200 text-slate-600 font-semibold">
                  <th className="py-2.5 px-4">Class</th>
                  <th className="py-2.5 px-3 text-right">Students</th>
                  <th className="py-2.5 px-3 text-right">Marks Entered</th>
                  <th className="py-2.5 px-3 text-right">Numeric Subjects</th>
                  <th className="py-2.5 px-4 text-right">Grade Subjects</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-200">
                {classDistribution.map((row) => (
                  <tr key={row.cls} className="hover:bg-slate-50/60">
                    <td className="py-2.5 px-4 font-semibold text-slate-900">{row.label}</td>
                    <td className="py-2.5 px-3 text-right font-mono-tabular text-slate-800">
                      {row.count}
                    </td>
                    <td className="py-2.5 px-3 text-right font-mono-tabular text-slate-700">
                      {row.markedCount}
                    </td>
                    <td className="py-2.5 px-3 text-right font-mono-tabular text-slate-600">
                      {row.subjectCount}
                    </td>
                    <td className="py-2.5 px-4 text-right font-mono-tabular text-slate-600">
                      {row.gradeCount > 0 ? row.gradeCount : '—'}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>

        {/* Quick Actions */}
        <div className="bg-white border border-slate-200 rounded-xl p-5 space-y-3 h-fit">
          <h3 className="font-display text-base font-semibold text-slate-900">
            Quick Workflows
          </h3>
          <p className="text-xs text-slate-500">
            Jump directly to examination documents or school records
          </p>

          <div className="space-y-2.5 pt-2">
            <button
              type="button"
              onClick={() => onNavigate('mobile-form')}
              className="w-full flex items-center justify-between p-3.5 rounded-lg border border-slate-200 hover:border-slate-300 hover:bg-slate-50 text-left transition-colors"
            >
              <div className="flex items-center gap-3">
                <Smartphone className="w-4 h-4 text-sky-700" />
                <div>
                  <div className="text-sm font-medium text-slate-900">
                    Shareable Mobile Form
                    {pendingMobileCount > 0 ? ` (${pendingMobileCount} new)` : ''}
                  </div>
                  <div className="text-xs text-slate-500">
                    Send WhatsApp link to collect details &amp; photos on mobile
                  </div>
                </div>
              </div>
            </button>

            <button
              type="button"
              onClick={() => onNavigate('students')}
              className="w-full flex items-center justify-between p-3.5 rounded-lg border border-slate-200 hover:border-slate-300 hover:bg-slate-50 text-left transition-colors"
            >
              <div className="flex items-center gap-3">
                <Users className="w-4 h-4 text-slate-700" />
                <div>
                  <div className="text-sm font-medium text-slate-900">Student Directory</div>
                  <div className="text-xs text-slate-500">
                    Manage Aadhaar, APAAR, PEN &amp; Excel/PDF export
                  </div>
                </div>
              </div>
            </button>

            <button
              type="button"
              onClick={() => onNavigate('admit-cards')}
              className="w-full flex items-center justify-between p-3.5 rounded-lg border border-slate-200 hover:border-slate-300 hover:bg-slate-50 text-left transition-colors"
            >
              <div className="flex items-center gap-3">
                <CreditCard className="w-4 h-4 text-slate-700" />
                <div>
                  <div className="text-sm font-medium text-slate-900">Admit Card Studio</div>
                  <div className="text-xs text-slate-500">
                    Single & full-class printable Admit Cards
                  </div>
                </div>
              </div>
            </button>

            <button
              type="button"
              onClick={() => onNavigate('marksheets')}
              className="w-full flex items-center justify-between p-3.5 rounded-lg border border-slate-200 hover:border-slate-300 hover:bg-slate-50 text-left transition-colors"
            >
              <div className="flex items-center gap-3">
                <Award className="w-4 h-4 text-slate-700" />
                <div>
                  <div className="text-sm font-medium text-slate-900">
                    Digital Marksheet Studio
                  </div>
                  <div className="text-xs text-slate-500">
                    Smart verified marksheets with 3 signatures & PDF
                  </div>
                </div>
              </div>
            </button>

            <button
              type="button"
              onClick={() => onNavigate('settings')}
              className="w-full flex items-center justify-between p-3.5 rounded-lg border border-slate-200 hover:border-slate-300 hover:bg-slate-50 text-left transition-colors"
            >
              <div className="flex items-center gap-3">
                <Settings className="w-4 h-4 text-slate-700" />
                <div>
                  <div className="text-sm font-medium text-slate-900">
                    Logo, Principal & Teacher Signatures
                  </div>
                  <div className="text-xs text-slate-500">
                    Upload school logo, Principal & Class Teacher signatures
                  </div>
                </div>
              </div>
            </button>
          </div>
        </div>
      </div>
    </div>
  );
};
