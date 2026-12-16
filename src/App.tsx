import React, { useCallback, useEffect, useMemo, useState } from 'react';
import { onAuthStateChanged, signInWithPopup, signOut, type User as FirebaseUser } from 'firebase/auth';
import {
  Award,
  CreditCard,
  LayoutDashboard,
  LogOut,
  Menu,
  PenLine,
  Plus,
  Settings,
  ShieldCheck,
  Smartphone,
  Users,
  X,
} from 'lucide-react';
import { auth, googleProvider } from './firebase';
import {
  batchImportStudents,
  deleteExam,
  deleteIntakeSubmission,
  deleteStudentPermanently,
  ensureFixedExams,
  ensureIntakeForm,
  ensureSchoolProfile,
  fetchClassConfigs,
  fetchExams,
  fetchMarksheets,
  fetchStudentPhotos,
  fetchStudents,
  markIntakeSubmissionSaved,
  regenerateIntakeForm,
  saveClassConfig,
  saveExam,
  saveMarksheet,
  saveStudent,
  subscribeIntakeSubmissions,
  toggleIntakeFormActive,
  updateSchoolProfile,
} from './services/schoolDb';
import { parseStudentsCsv } from './utils/csvImport';
import type {
  ClassConfig,
  ClassKey,
  Exam,
  IntakeForm,
  IntakeSubmission,
  Marksheet,
  SchoolProfile,
  Student,
} from './types/school';
import { AdmitCardStudio } from './components/AdmitCardStudio';
import { DashboardView, type NavTab } from './components/DashboardView';
import { ErrorBoundary } from './components/ErrorBoundary';
import { MarksEntryView } from './components/MarksEntryView';
import { MarksheetStudio } from './components/MarksheetStudio';
import { MobileFormHubView } from './components/MobileFormHubView';
import { MobileIntakeFormPage } from './components/MobileIntakeFormPage';
import { SchoolSettingsView } from './components/SchoolSettingsView';
import { StudentModal } from './components/StudentModal';
import { StudentsDirectory } from './components/StudentsDirectory';

const DEFAULT_CREST = '/assets/aistudio/WhatsApp_Image_2026-07-06_at_22.11.40_9179c1f0.jpeg';
const MASTER_REGISTER_CSV = '/assets/aistudio/RPGD_All_Students_Register_2026-2027_26769e81.csv';

const NAV_ITEMS: { id: NavTab; label: string; icon: React.ComponentType<{ className?: string }> }[] = [
  { id: 'dashboard', label: 'Overview', icon: LayoutDashboard },
  { id: 'students', label: 'Students', icon: Users },
  { id: 'mobile-form', label: 'Mobile Form', icon: Smartphone },
  { id: 'marks', label: 'Marks Entry', icon: PenLine },
  { id: 'admit-cards', label: 'Admit Cards', icon: CreditCard },
  { id: 'marksheets', label: 'Marksheets', icon: Award },
  { id: 'settings', label: 'School Settings', icon: Settings },
];

function SitaWorkspace() {
  const [user, setUser] = useState<FirebaseUser | null>(null);
  const [authReady, setAuthReady] = useState(false);
  const [authError, setAuthError] = useState('');

  const [activeTab, setActiveTab] = useState<NavTab>('dashboard');
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);

  const [loadingData, setLoadingData] = useState(false);
  const [importingCsv, setImportingCsv] = useState(false);
  const [importNotice, setImportNotice] = useState('');
  const [schoolProfile, setSchoolProfile] = useState<SchoolProfile | null>(null);
  const [classConfigs, setClassConfigs] = useState<Record<string, ClassConfig>>({});
  const [students, setStudents] = useState<Student[]>([]);
  const [photos, setPhotos] = useState<Record<string, string>>({});
  const [exams, setExams] = useState<Exam[]>([]);
  const [marksheets, setMarksheets] = useState<Marksheet[]>([]);

  const [selectedClass, setSelectedClass] = useState<ClassKey>('NUR');
  const [selectedExamId, setSelectedExamId] = useState<string>('');
  const [selectedStudentId, setSelectedStudentId] = useState<string | null>(null);

  const [studentModalOpen, setStudentModalOpen] = useState(false);
  const [editingStudent, setEditingStudent] = useState<Student | null>(null);
  const [intakeForm, setIntakeForm] = useState<IntakeForm | null>(null);
  const [loadingIntakeForm, setLoadingIntakeForm] = useState(false);
  const [intakeSubmissions, setIntakeSubmissions] = useState<IntakeSubmission[]>([]);

  useEffect(() => {
    const unsub = onAuthStateChanged(auth, (fbUser) => {
      setUser(fbUser);
      setAuthReady(true);
    });
    return unsub;
  }, []);

  const syncMasterCsvForUser = useCallback(
    async (uid: string, currentStudents: Student[], session = '2026-27') => {
      setImportingCsv(true);
      try {
        const res = await fetch(MASTER_REGISTER_CSV);
        if (!res.ok) return;
        const text = await res.text();
        const parsed = parseStudentsCsv(text, session);
        const existingIds = new Set(currentStudents.map((s) => s.id));
        const { added, skipped } = await batchImportStudents(uid, parsed, existingIds);
        localStorage.setItem(`sita_rpgd_master_imported_${uid}`, '1');
        if (added > 0) {
          const freshStudents = await fetchStudents(uid);
          setStudents(freshStudents);
          setImportNotice(
            `Imported ${added} students from RPGD Master Register${
              skipped > 0 ? ` (${skipped} existing records preserved)` : ''
            }.`
          );
        } else {
          setImportNotice(`All ${skipped} Master Register students are already saved.`);
        }
      } finally {
        setImportingCsv(false);
      }
    },
    []
  );

  const loadAllSchoolData = useCallback(
    async (uid: string) => {
      setLoadingData(true);
      try {
        const profile = await ensureSchoolProfile(uid);
        const [cfgMap, studentList, photoMap, examList, marksheetList] = await Promise.all([
          fetchClassConfigs(uid),
          fetchStudents(uid),
          fetchStudentPhotos(uid),
          fetchExams(uid),
          fetchMarksheets(uid),
        ]);
        const { exams: syncedExams, marksheetsChanged } = await ensureFixedExams(
          uid,
          examList,
          marksheetList
        );
        const finalMarksheets = marksheetsChanged ? await fetchMarksheets(uid) : marksheetList;
        setSchoolProfile(profile);
        setClassConfigs(cfgMap);
        setStudents(studentList);
        setPhotos(photoMap);
        setExams(syncedExams);
        setMarksheets(finalMarksheets);

        setLoadingIntakeForm(true);
        ensureIntakeForm(
          uid,
          profile.schoolName || 'DR. RAJENDRA PRASAD GYANDEEP VIDYALAYA',
          profile.currentSession || '2026-27'
        )
          .then((formDoc) => setIntakeForm(formDoc))
          .finally(() => setLoadingIntakeForm(false));

        if (syncedExams.length > 0) {
          setSelectedExamId((prev) =>
            prev && syncedExams.some((e) => e.id === prev) ? prev : syncedExams[0].id
          );
        }

        const flagKey = `sita_rpgd_master_imported_${uid}`;
        if (!localStorage.getItem(flagKey)) {
          await syncMasterCsvForUser(uid, studentList, profile.currentSession || '2026-27');
        }
      } finally {
        setLoadingData(false);
      }
    },
    [syncMasterCsvForUser]
  );

  useEffect(() => {
    if (authReady && user) {
      loadAllSchoolData(user.uid);
    }
  }, [authReady, user, loadAllSchoolData]);

  useEffect(() => {
    if (!authReady || !user || !intakeForm?.formCode) {
      setIntakeSubmissions([]);
      return;
    }
    const unsub = subscribeIntakeSubmissions(user.uid, intakeForm.formCode, setIntakeSubmissions);
    return () => unsub();
  }, [authReady, user, intakeForm?.formCode]);

  const handleSignIn = async () => {
    setAuthError('');
    try {
      await signInWithPopup(auth, googleProvider);
    } catch (err) {
      setAuthError(err instanceof Error ? err.message : 'Sign-in failed. Please try again.');
    }
  };

  const handleSignOut = async () => {
    await signOut(auth);
    setSchoolProfile(null);
    setStudents([]);
    setPhotos({});
    setExams([]);
    setMarksheets([]);
    setIntakeForm(null);
    setIntakeSubmissions([]);
  };

  const handleSaveStudent = async (
    data: Omit<Student, 'id' | 'ownerId' | 'createdAt' | 'updatedAt' | 'hasPhoto'>,
    existingId?: string,
    photoDataUrl?: string | null
  ) => {
    if (!user) return;
    await saveStudent(user.uid, data, existingId, photoDataUrl);
    const [freshStudents, freshPhotos] = await Promise.all([
      fetchStudents(user.uid),
      fetchStudentPhotos(user.uid),
    ]);
    setStudents(freshStudents);
    setPhotos(freshPhotos);
  };

  const handleDeleteStudent = async (student: Student) => {
    if (!user) return;
    await deleteStudentPermanently(user.uid, student.id, marksheets);
    setStudents((prev) => prev.filter((s) => s.id !== student.id));
    setMarksheets((prev) => prev.filter((m) => m.studentId !== student.id));
    setPhotos((prev) => {
      const next = { ...prev };
      delete next[student.id];
      return next;
    });
  };

  const handleSaveMarksheet = async (
    data: Omit<Marksheet, 'id' | 'ownerId' | 'createdAt' | 'updatedAt'>
  ) => {
    if (!user) return;
    await saveMarksheet(user.uid, data);
    const freshMarksheets = await fetchMarksheets(user.uid);
    setMarksheets(freshMarksheets);
  };

  const handleCreateExam = async (
    data: Omit<Exam, 'id' | 'ownerId' | 'createdAt' | 'updatedAt'>
  ) => {
    if (!user) return '';
    const id = await saveExam(user.uid, data);
    const freshExams = await fetchExams(user.uid);
    setExams(freshExams);
    return id;
  };

  const handleDeleteExam = async (exam: Exam) => {
    if (!user) return;
    await deleteExam(user.uid, exam.id);
    const nextExams = exams.filter((e) => e.id !== exam.id);
    setExams(nextExams);
    if (selectedExamId === exam.id && nextExams.length > 0) {
      setSelectedExamId(nextExams[0].id);
    }
  };

  const handleSaveProfile = async (
    updates: Partial<Omit<SchoolProfile, 'ownerId' | 'createdAt' | 'updatedAt'>>
  ) => {
    if (!user) return;
    await updateSchoolProfile(user.uid, updates);
    const fresh = await ensureSchoolProfile(user.uid);
    setSchoolProfile(fresh);
  };

  const handleSaveClassConfig = async (
    classKey: ClassKey,
    classTeacherName: string,
    classTeacherSigDataUrl: string
  ) => {
    if (!user) return;
    await saveClassConfig(user.uid, classKey, classTeacherName, classTeacherSigDataUrl);
    const fresh = await fetchClassConfigs(user.uid);
    setClassConfigs(fresh);
  };

  const handleImportCsvFile = async (file: File) => {
    if (!user) return;
    setImportingCsv(true);
    setImportNotice('');
    try {
      const text = await file.text();
      const parsed = parseStudentsCsv(text, schoolProfile?.currentSession || '2026-27');
      if (parsed.length === 0) {
        setImportNotice('No valid student rows found in that CSV file.');
        return;
      }
      const existingIds = new Set(students.map((s) => s.id));
      const { added, skipped } = await batchImportStudents(user.uid, parsed, existingIds);
      if (added > 0) {
        const freshStudents = await fetchStudents(user.uid);
        setStudents(freshStudents);
      }
      setImportNotice(
        `CSV import complete: ${added} new students added, ${skipped} existing records preserved.`
      );
    } finally {
      setImportingCsv(false);
    }
  };

  const mergeSubmissionIntoStudent = async (
    uid: string,
    submission: IntakeSubmission,
    matchedStudent: Student | null
  ) => {
    const mergedData: Omit<Student, 'id' | 'ownerId' | 'createdAt' | 'updatedAt' | 'hasPhoto'> = {
      name: submission.name.trim() || matchedStudent?.name || 'Student',
      className: submission.className || matchedStudent?.className || 'NUR',
      section: submission.section.trim() || matchedStudent?.section || 'A',
      rollNo: submission.rollNo.trim() || matchedStudent?.rollNo || '1',
      dob: submission.dob.trim() || matchedStudent?.dob || '',
      gender: submission.gender || matchedStudent?.gender || 'Male',
      aparId: submission.aparId.trim() || matchedStudent?.aparId || '',
      aadharNo: submission.aadharNo.trim() || matchedStudent?.aadharNo || '',
      penNo: submission.penNo.trim() || matchedStudent?.penNo || '',
      fatherName: submission.fatherName.trim() || matchedStudent?.fatherName || '',
      fatherAadhar: submission.fatherAadhar.trim() || matchedStudent?.fatherAadhar || '',
      motherName: submission.motherName.trim() || matchedStudent?.motherName || '',
      motherAadhar: submission.motherAadhar.trim() || matchedStudent?.motherAadhar || '',
      address: submission.address.trim() || matchedStudent?.address || '',
      contactNo: submission.contactNo.trim() || matchedStudent?.contactNo || '',
      session:
        submission.session.trim() ||
        matchedStudent?.session ||
        schoolProfile?.currentSession ||
        '2026-27',
    };

    await saveStudent(
      uid,
      mergedData,
      matchedStudent?.id,
      submission.photoDataUrl ? submission.photoDataUrl : undefined
    );
    await markIntakeSubmissionSaved(submission.formCode, submission.id);
  };

  const handleApproveSubmission = async (
    submission: IntakeSubmission,
    matchedStudent: Student | null
  ) => {
    if (!user) return;
    await mergeSubmissionIntoStudent(user.uid, submission, matchedStudent);
    const [freshStudents, freshPhotos] = await Promise.all([
      fetchStudents(user.uid),
      fetchStudentPhotos(user.uid),
    ]);
    setStudents(freshStudents);
    setPhotos(freshPhotos);
  };

  const handleApproveAllPending = async (
    items: Array<{ submission: IntakeSubmission; matchedStudent: Student | null }>
  ) => {
    if (!user || items.length === 0) return;
    for (const item of items) {
      await mergeSubmissionIntoStudent(user.uid, item.submission, item.matchedStudent);
    }
    const [freshStudents, freshPhotos] = await Promise.all([
      fetchStudents(user.uid),
      fetchStudentPhotos(user.uid),
    ]);
    setStudents(freshStudents);
    setPhotos(freshPhotos);
  };

  const handleDeleteSubmission = async (submission: IntakeSubmission) => {
    await deleteIntakeSubmission(submission.formCode, submission.id);
  };

  const handleToggleIntakeActive = async (active: boolean) => {
    if (!intakeForm) return;
    await toggleIntakeFormActive(intakeForm.formCode, active);
    setIntakeForm((prev) => (prev ? { ...prev, active } : prev));
  };

  const handleRegenerateIntakeLink = async () => {
    if (!user || !intakeForm) return;
    const freshForm = await regenerateIntakeForm(
      user.uid,
      intakeForm.formCode,
      schoolProfile?.schoolName || 'DR. RAJENDRA PRASAD GYANDEEP VIDYALAYA',
      schoolProfile?.currentSession || '2026-27'
    );
    setIntakeForm(freshForm);
  };

  if (!authReady) {
    return (
      <div className="min-h-screen bg-slate-950 flex items-center justify-center">
        <div className="text-sm font-medium text-sky-300 tracking-wide">
          Initializing SITA School Workspace...
        </div>
      </div>
    );
  }

  if (!user) {
    return (
      <div className="min-h-screen bg-slate-950 flex items-center justify-center p-6 relative overflow-hidden">
        <div
          className="pointer-events-none absolute inset-0 opacity-25"
          style={{
            backgroundImage:
              'radial-gradient(circle at 50% 0%, rgba(14, 165, 233, 0.35), transparent 55%), linear-gradient(to right, rgba(148, 163, 184, 0.08) 1px, transparent 1px), linear-gradient(to bottom, rgba(148, 163, 184, 0.08) 1px, transparent 1px)',
            backgroundSize: '100% 100%, 36px 36px, 36px 36px',
          }}
        />
        <div className="relative max-w-md w-full bg-slate-900/90 backdrop-blur-md border border-slate-800 rounded-2xl p-8 text-center shadow-2xl">
          <img
            src={DEFAULT_CREST}
            alt="DR. RAJENDRA PRASAD GYANDEEP VIDYALAYA Crest"
            className="w-20 h-20 mx-auto rounded-xl border border-slate-700 object-contain p-1 bg-white mb-5"
            referrerPolicy="no-referrer"
          />
          <div className="text-[11px] font-semibold tracking-[0.22em] text-sky-400 uppercase">
            SITA Academic Suite · 2026-27
          </div>
          <h1 className="font-display text-2xl font-bold text-white mt-1.5 tracking-tight">
            DR. RAJENDRA PRASAD GYANDEEP VIDYALAYA
          </h1>
          <p className="text-sm text-slate-300 mt-3 leading-relaxed">
            Sign in with your Google administrator account to access permanent student records,
            Admit Cards, smart digital Marksheets, and Excel/PDF exports.
          </p>

          {authError && (
            <div className="mt-4 p-3 bg-rose-950/70 border border-rose-500/40 text-rose-200 text-xs rounded-lg text-left">
              {authError}
            </div>
          )}

          <button
            type="button"
            onClick={handleSignIn}
            className="mt-6 w-full inline-flex items-center justify-center gap-2.5 px-5 py-3 bg-sky-500 text-slate-950 text-sm font-bold rounded-xl hover:bg-sky-400 transition-colors"
          >
            <ShieldCheck className="w-4 h-4" />
            Sign in with Google
          </button>

          <p className="text-xs text-slate-400 mt-4">
            Principal: SHYAMA NAND SINGH · Classes Nursery to 10th
          </p>
        </div>
      </div>
    );
  }

  const pendingMobileCount = intakeSubmissions.filter((s) => s.status === 'pending').length;
  const activeNavTitle = NAV_ITEMS.find((n) => n.id === activeTab)?.label || 'Overview';
  const crestLogo = schoolProfile?.logoDataUrl || DEFAULT_CREST;

  return (
    <div className="min-h-screen flex bg-slate-100/70 text-slate-900">
      {/* Desktop Sidebar */}
      <aside className="no-print hidden lg:flex w-64 shrink-0 flex-col bg-slate-950 text-slate-200 border-r border-slate-800">
        <div className="px-5 py-5 border-b border-slate-800/80 flex items-center gap-3">
          <img
            src={crestLogo}
            alt="School Emblem"
            className="w-10 h-10 rounded-lg border border-slate-700 object-contain p-0.5 bg-white shrink-0"
            referrerPolicy="no-referrer"
          />
          <div className="min-w-0">
            <div className="font-display text-lg font-bold tracking-tight text-white leading-none flex items-center gap-2">
              <span>SITA</span>
              <span className="text-[10px] font-mono-tabular font-medium text-sky-400">2026-27</span>
            </div>
            <div className="text-[11px] text-slate-400 truncate mt-1">
              {schoolProfile?.schoolName || 'DR. RAJENDRA PRASAD GYANDEEP VIDYALAYA'}
            </div>
          </div>
        </div>

        <nav className="flex-1 p-3 space-y-1">
          {NAV_ITEMS.map((item) => {
            const Icon = item.icon;
            const active = activeTab === item.id;
            const showCount = item.id === 'mobile-form' && pendingMobileCount > 0;
            return (
              <button
                key={item.id}
                type="button"
                onClick={() => setActiveTab(item.id)}
                className={`w-full flex items-center justify-between gap-3 px-3.5 py-2.5 text-sm font-medium rounded-lg transition-colors whitespace-nowrap ${
                  active
                    ? 'bg-sky-500/15 text-sky-300 border border-sky-400/25'
                    : 'text-slate-400 hover:text-white hover:bg-slate-900 border border-transparent'
                }`}
              >
                <span className="flex items-center gap-3">
                  <Icon className={`w-4 h-4 shrink-0 ${active ? 'text-sky-400' : ''}`} />
                  <span>{item.label}</span>
                </span>
                {showCount && (
                  <span className="text-xs font-mono-tabular font-semibold text-sky-300">
                    {pendingMobileCount}
                  </span>
                )}
              </button>
            );
          })}
        </nav>

        <div className="p-4 border-t border-slate-800/80 space-y-3">
          <div className="text-xs">
            <div className="font-medium text-slate-100 truncate">
              {user.displayName || 'School Admin'}
            </div>
            <div className="text-slate-400 truncate">{user.email}</div>
          </div>
          <button
            type="button"
            onClick={handleSignOut}
            className="w-full inline-flex items-center justify-center gap-2 px-3 py-2 text-xs font-medium text-slate-200 bg-slate-900 border border-slate-800 hover:bg-slate-800 rounded-lg transition-colors"
          >
            <LogOut className="w-3.5 h-3.5" />
            Sign Out
          </button>
        </div>
      </aside>

      {/* Mobile Drawer */}
      {mobileMenuOpen && (
        <div className="no-print fixed inset-0 z-40 lg:hidden flex">
          <div
            className="fixed inset-0 bg-slate-950/60"
            onClick={() => setMobileMenuOpen(false)}
          />
          <aside className="relative z-50 w-64 bg-slate-950 text-slate-200 h-full flex flex-col border-r border-slate-800">
            <div className="px-5 py-4 border-b border-slate-800 flex items-center justify-between">
              <span className="font-display text-lg font-bold text-white">SITA</span>
              <button
                type="button"
                onClick={() => setMobileMenuOpen(false)}
                className="p-1.5 text-slate-400 hover:text-white"
              >
                <X className="w-5 h-5" />
              </button>
            </div>
            <nav className="flex-1 p-3 space-y-1">
              {NAV_ITEMS.map((item) => {
                const Icon = item.icon;
                const active = activeTab === item.id;
                const showCount = item.id === 'mobile-form' && pendingMobileCount > 0;
                return (
                  <button
                    key={item.id}
                    type="button"
                    onClick={() => {
                      setActiveTab(item.id);
                      setMobileMenuOpen(false);
                    }}
                    className={`w-full flex items-center justify-between gap-3 px-3.5 py-2.5 text-sm font-medium rounded-lg ${
                      active
                        ? 'bg-sky-500/15 text-sky-300 border border-sky-400/25'
                        : 'text-slate-400 hover:bg-slate-900 hover:text-white border border-transparent'
                    }`}
                  >
                    <span className="flex items-center gap-3">
                      <Icon className="w-4 h-4" />
                      <span>{item.label}</span>
                    </span>
                    {showCount && (
                      <span className="text-xs font-mono-tabular font-semibold text-sky-300">
                        {pendingMobileCount}
                      </span>
                    )}
                  </button>
                );
              })}
            </nav>
            <div className="p-4 border-t border-slate-800">
              <button
                type="button"
                onClick={handleSignOut}
                className="w-full inline-flex items-center justify-center gap-2 px-3 py-2 text-xs font-medium text-slate-200 bg-slate-900 border border-slate-800 rounded-lg"
              >
                <LogOut className="w-3.5 h-3.5" />
                Sign Out
              </button>
            </div>
          </aside>
        </div>
      )}

      {/* Main Content Area */}
      <div className="flex-1 flex flex-col min-w-0">
        {/* Top Bar Contract */}
        <header className="no-print bg-white/95 backdrop-blur border-b border-slate-200 px-6 py-3.5 flex items-center justify-between gap-6 sticky top-0 z-30">
          <div className="flex items-center gap-3 min-w-0">
            <button
              type="button"
              onClick={() => setMobileMenuOpen(true)}
              className="lg:hidden p-2 text-slate-600 hover:bg-slate-100 rounded-lg"
              aria-label="Open menu"
            >
              <Menu className="w-5 h-5" />
            </button>
            <div className="flex items-center gap-2 text-sm min-w-0">
              <span className="font-display font-semibold text-slate-900 whitespace-nowrap">
                SITA
              </span>
              <span className="text-slate-300">/</span>
              <span className="text-slate-600 truncate">{activeNavTitle}</span>
            </div>
          </div>

          <button
            type="button"
            onClick={() => {
              setEditingStudent(null);
              setStudentModalOpen(true);
            }}
            className="inline-flex items-center gap-1.5 px-4 py-2 text-xs font-semibold text-white bg-slate-950 rounded-lg hover:bg-slate-800 transition-colors whitespace-nowrap shrink-0"
          >
            <Plus className="w-4 h-4" />
            Add Student
          </button>
        </header>

        <main className="flex-1 p-5 sm:p-6 max-w-[1440px] w-full mx-auto">
          {!schoolProfile || loadingData ? (
            <div className="bg-white border border-slate-200 rounded-xl p-12 text-center text-sm text-slate-500">
              Loading school records...
            </div>
          ) : (
            <>
              {activeTab === 'dashboard' && (
                <DashboardView
                  students={students}
                  exams={exams}
                  marksheets={marksheets}
                  schoolProfile={schoolProfile}
                  selectedExamId={selectedExamId}
                  pendingMobileCount={pendingMobileCount}
                  onSelectExamId={setSelectedExamId}
                  onDeleteExam={handleDeleteExam}
                  onNavigate={setActiveTab}
                  onAddStudent={() => {
                    setEditingStudent(null);
                    setStudentModalOpen(true);
                  }}
                />
              )}

              {activeTab === 'students' && (
                <StudentsDirectory
                  students={students}
                  photos={photos}
                  schoolProfile={schoolProfile}
                  loading={loadingData}
                  importing={importingCsv}
                  importNotice={importNotice}
                  onAddStudent={() => {
                    setEditingStudent(null);
                    setStudentModalOpen(true);
                  }}
                  onEditStudent={(s) => {
                    setEditingStudent(s);
                    setStudentModalOpen(true);
                  }}
                  onDeleteStudent={handleDeleteStudent}
                  onImportCsvFile={handleImportCsvFile}
                  onSyncMasterRegister={async () => {
                    if (!user) return;
                    await syncMasterCsvForUser(
                      user.uid,
                      students,
                      schoolProfile.currentSession || '2026-27'
                    );
                  }}
                  onOpenMarks={(s) => {
                    setSelectedClass(s.className);
                    setSelectedStudentId(s.id);
                    setActiveTab('marks');
                  }}
                  onOpenAdmitCard={(s) => {
                    setSelectedClass(s.className);
                    setSelectedStudentId(s.id);
                    setActiveTab('admit-cards');
                  }}
                  onOpenMarksheet={(s) => {
                    setSelectedClass(s.className);
                    setSelectedStudentId(s.id);
                    setActiveTab('marksheets');
                  }}
                  onOpenMobileForm={() => setActiveTab('mobile-form')}
                />
              )}

              {activeTab === 'mobile-form' && (
                <MobileFormHubView
                  intakeForm={intakeForm}
                  loadingForm={loadingIntakeForm}
                  submissions={intakeSubmissions}
                  students={students}
                  onToggleActive={handleToggleIntakeActive}
                  onRegenerateLink={handleRegenerateIntakeLink}
                  onApproveSubmission={handleApproveSubmission}
                  onApproveAllPending={handleApproveAllPending}
                  onDeleteSubmission={handleDeleteSubmission}
                />
              )}

              {activeTab === 'marks' && (
                <MarksEntryView
                  students={students}
                  exams={exams}
                  marksheets={marksheets}
                  schoolProfile={schoolProfile}
                  selectedClass={selectedClass}
                  selectedStudentId={selectedStudentId}
                  selectedExamId={selectedExamId}
                  onSelectClass={setSelectedClass}
                  onSelectExamId={setSelectedExamId}
                  onSelectStudentId={setSelectedStudentId}
                  onSaveMarksheet={handleSaveMarksheet}
                  onCreateExam={handleCreateExam}
                  onOpenMarksheetPreview={(s) => {
                    setSelectedClass(s.className);
                    setSelectedStudentId(s.id);
                    setActiveTab('marksheets');
                  }}
                />
              )}

              {activeTab === 'admit-cards' && (
                <AdmitCardStudio
                  students={students}
                  photos={photos}
                  exams={exams}
                  schoolProfile={schoolProfile}
                  selectedClass={selectedClass}
                  selectedExamId={selectedExamId}
                  selectedStudentId={selectedStudentId}
                  onSelectClass={setSelectedClass}
                  onSelectExamId={setSelectedExamId}
                  onSelectStudentId={setSelectedStudentId}
                />
              )}

              {activeTab === 'marksheets' && (
                <MarksheetStudio
                  students={students}
                  photos={photos}
                  exams={exams}
                  marksheets={marksheets}
                  schoolProfile={schoolProfile}
                  classConfigs={classConfigs}
                  selectedClass={selectedClass}
                  selectedExamId={selectedExamId}
                  selectedStudentId={selectedStudentId}
                  onSelectClass={setSelectedClass}
                  onSelectExamId={setSelectedExamId}
                  onSelectStudentId={setSelectedStudentId}
                  onGoToMarksEntry={(s) => {
                    setSelectedClass(s.className);
                    setSelectedStudentId(s.id);
                    setActiveTab('marks');
                  }}
                />
              )}

              {activeTab === 'settings' && (
                <SchoolSettingsView
                  schoolProfile={schoolProfile}
                  classConfigs={classConfigs}
                  onSaveProfile={handleSaveProfile}
                  onSaveClassConfig={handleSaveClassConfig}
                />
              )}
            </>
          )}
        </main>
      </div>

      <StudentModal
        isOpen={studentModalOpen}
        onClose={() => setStudentModalOpen(false)}
        initialStudent={editingStudent}
        initialPhotoUrl={editingStudent ? photos[editingStudent.id] : ''}
        defaultSession={schoolProfile?.currentSession || '2026-27'}
        onSave={handleSaveStudent}
      />
    </div>
  );
}

export default function App() {
  const mobileFormCode = useMemo(() => {
    const params = new URLSearchParams(window.location.search);
    return params.get('form')?.trim() || '';
  }, []);

  return (
    <ErrorBoundary>
      {mobileFormCode ? (
        <MobileIntakeFormPage formCode={mobileFormCode} />
      ) : (
        <SitaWorkspace />
      )}
    </ErrorBoundary>
  );
}

