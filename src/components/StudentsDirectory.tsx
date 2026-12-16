import React, { useMemo, useState } from 'react';
import {
  Award,
  CreditCard,
  Edit3,
  FileSpreadsheet,
  FileText,
  PenLine,
  Plus,
  Search,
  Smartphone,
  Trash2,
  Upload,
  User,
} from 'lucide-react';
import { formatClassLabel } from '../config/curriculum';
import { CLASS_LIST, type ClassKey, type SchoolProfile, type Student } from '../types/school';
import { exportStudentsToExcel, exportStudentsToPDF } from '../utils/exportUtils';

interface StudentsDirectoryProps {
  students: Student[];
  photos: Record<string, string>;
  schoolProfile: SchoolProfile;
  loading: boolean;
  importing: boolean;
  importNotice: string;
  onAddStudent: () => void;
  onEditStudent: (student: Student) => void;
  onDeleteStudent: (student: Student) => Promise<void>;
  onImportCsvFile: (file: File) => Promise<void>;
  onSyncMasterRegister: () => Promise<void>;
  onOpenMarks: (student: Student) => void;
  onOpenAdmitCard: (student: Student) => void;
  onOpenMarksheet: (student: Student) => void;
  onOpenMobileForm: () => void;
}

export const StudentsDirectory: React.FC<StudentsDirectoryProps> = ({
  students,
  photos,
  schoolProfile,
  loading,
  importing,
  importNotice,
  onAddStudent,
  onEditStudent,
  onDeleteStudent,
  onImportCsvFile,
  onSyncMasterRegister,
  onOpenMarks,
  onOpenAdmitCard,
  onOpenMarksheet,
  onOpenMobileForm,
}) => {
  const [classFilter, setClassFilter] = useState<'ALL' | ClassKey>('ALL');
  const [searchQuery, setSearchQuery] = useState('');
  const [confirmDelete, setConfirmDelete] = useState<Student | null>(null);
  const [deleting, setDeleting] = useState(false);

  const filteredStudents = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    return students
      .filter((s) => (classFilter === 'ALL' ? true : s.className === classFilter))
      .filter((s) => {
        if (!q) return true;
        return (
          s.name.toLowerCase().includes(q) ||
          s.rollNo.toLowerCase().includes(q) ||
          s.fatherName.toLowerCase().includes(q) ||
          s.penNo.toLowerCase().includes(q) ||
          s.aparId.toLowerCase().includes(q) ||
          s.aadharNo.toLowerCase().includes(q) ||
          s.contactNo.toLowerCase().includes(q)
        );
      })
      .sort((a, b) => {
        const classDiff = CLASS_LIST.indexOf(a.className) - CLASS_LIST.indexOf(b.className);
        if (classDiff !== 0) return classDiff;
        return a.rollNo.localeCompare(b.rollNo, undefined, { numeric: true });
      });
  }, [students, classFilter, searchQuery]);

  const handleConfirmDelete = async () => {
    if (!confirmDelete) return;
    setDeleting(true);
    try {
      await onDeleteStudent(confirmDelete);
      setConfirmDelete(null);
    } finally {
      setDeleting(false);
    }
  };

  return (
    <div className="space-y-5">
      {importNotice && (
        <div className="p-3 bg-emerald-50 border border-emerald-200 text-emerald-900 text-xs rounded-xl">
          {importNotice}
        </div>
      )}

      {/* Filter & Export Toolbar */}
      <div className="bg-white border border-slate-200 rounded-xl p-4 space-y-4">
        <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-3">
          <div className="relative flex-1 max-w-md">
            <Search className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
            <input
              type="text"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              placeholder="Search by student name, roll no, PEN, APAAR, Aadhaar, or phone..."
              className="w-full pl-9 pr-4 py-2 text-sm border border-slate-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-slate-900"
            />
          </div>

          <div className="flex flex-wrap items-center gap-2">
            <button
              type="button"
              onClick={onSyncMasterRegister}
              disabled={importing}
              className="inline-flex items-center gap-1.5 px-3.5 py-2 text-xs font-medium text-indigo-800 bg-indigo-50 border border-indigo-200 rounded-lg hover:bg-indigo-100 disabled:opacity-40 transition-colors whitespace-nowrap shrink-0"
            >
              <Upload className="w-4 h-4" />
              {importing ? 'Importing...' : 'Sync Master Register CSV'}
            </button>
            <label className="cursor-pointer inline-flex items-center gap-1.5 px-3.5 py-2 text-xs font-medium text-slate-700 bg-white border border-slate-300 rounded-lg hover:bg-slate-50 transition-colors whitespace-nowrap shrink-0">
              <Upload className="w-4 h-4" />
              Import CSV
              <input
                type="file"
                accept=".csv"
                onChange={(e) => {
                  const file = e.target.files?.[0];
                  if (file) onImportCsvFile(file);
                  e.target.value = '';
                }}
                className="hidden"
              />
            </label>
            <button
              type="button"
              onClick={() =>
                exportStudentsToExcel(filteredStudents, classFilter, schoolProfile.schoolName)
              }
              disabled={filteredStudents.length === 0}
              className="inline-flex items-center gap-1.5 px-3.5 py-2 text-xs font-medium text-emerald-800 bg-emerald-50 border border-emerald-200 rounded-lg hover:bg-emerald-100 disabled:opacity-40 transition-colors whitespace-nowrap shrink-0"
            >
              <FileSpreadsheet className="w-4 h-4" />
              Export Excel (.xlsx)
            </button>
            <button
              type="button"
              onClick={() =>
                exportStudentsToPDF(filteredStudents, schoolProfile, classFilter)
              }
              disabled={filteredStudents.length === 0}
              className="inline-flex items-center gap-1.5 px-3.5 py-2 text-xs font-medium text-slate-700 bg-white border border-slate-300 rounded-lg hover:bg-slate-50 disabled:opacity-40 transition-colors whitespace-nowrap shrink-0"
            >
              <FileText className="w-4 h-4" />
              Export PDF
            </button>
            <button
              type="button"
              onClick={onOpenMobileForm}
              className="inline-flex items-center gap-1.5 px-3.5 py-2 text-xs font-medium text-sky-900 bg-sky-50 border border-sky-200 rounded-lg hover:bg-sky-100 transition-colors whitespace-nowrap shrink-0"
            >
              <Smartphone className="w-4 h-4" />
              Mobile Form Link
            </button>
            <button
              type="button"
              onClick={onAddStudent}
              className="inline-flex items-center gap-1.5 px-4 py-2 text-xs font-medium text-white bg-slate-900 rounded-lg hover:bg-slate-800 transition-colors whitespace-nowrap shrink-0"
            >
              <Plus className="w-4 h-4" />
              Add Student
            </button>
          </div>
        </div>

        {/* Interactive Class Filter Tabs */}
        <div className="flex items-center gap-1 p-1 bg-slate-100 rounded-lg overflow-x-auto">
          <button
            type="button"
            onClick={() => setClassFilter('ALL')}
            className={`px-3 py-1.5 text-xs font-medium rounded-md transition-colors whitespace-nowrap shrink-0 ${
              classFilter === 'ALL'
                ? 'bg-white text-slate-900 shadow-sm'
                : 'text-slate-600 hover:text-slate-900'
            }`}
          >
            All ({students.length})
          </button>
          {CLASS_LIST.map((cls) => {
            const count = students.filter((s) => s.className === cls).length;
            return (
              <button
                key={cls}
                type="button"
                onClick={() => setClassFilter(cls)}
                className={`px-3 py-1.5 text-xs font-medium rounded-md transition-colors whitespace-nowrap shrink-0 ${
                  classFilter === cls
                    ? 'bg-white text-slate-900 shadow-sm'
                    : 'text-slate-600 hover:text-slate-900'
                }`}
              >
                {cls} ({count})
              </button>
            );
          })}
        </div>
      </div>

      {/* Data Table */}
      <div className="bg-white border border-slate-200 rounded-xl overflow-hidden">
        {loading ? (
          <div className="p-6 space-y-3">
            {[1, 2, 3, 4].map((n) => (
              <div key={n} className="h-12 bg-slate-100 rounded-lg animate-pulse" />
            ))}
          </div>
        ) : filteredStudents.length === 0 ? (
          <div className="p-12 text-center">
            <User className="w-10 h-10 text-slate-300 mx-auto mb-3" />
            <h3 className="font-display text-base font-semibold text-slate-900">
              {students.length === 0 ? 'No Students Registered Yet' : 'No Matching Students'}
            </h3>
            <p className="text-sm text-slate-500 mt-1 mb-4">
              {students.length === 0
                ? 'Add your first student with Aadhaar, APAAR, PEN, and parental details to begin.'
                : 'Try adjusting your class filter or search query.'}
            </p>
            {students.length === 0 && (
              <button
                type="button"
                onClick={onAddStudent}
                className="inline-flex items-center gap-2 px-4 py-2 text-sm font-medium text-white bg-slate-900 rounded-lg hover:bg-slate-800 transition-colors"
              >
                <Plus className="w-4 h-4" />
                Register First Student
              </button>
            )}
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-left border-collapse">
              <thead>
                <tr className="bg-slate-50 border-b border-slate-200 text-xs font-semibold text-slate-600">
                  <th className="py-3 px-4">Student</th>
                  <th className="py-3 px-3">Class & Roll</th>
                  <th className="py-3 px-3">DOB & Gender</th>
                  <th className="py-3 px-3">Parents & Aadhaar</th>
                  <th className="py-3 px-3">PEN · APAAR · Aadhaar</th>
                  <th className="py-3 px-3">Contact & Address</th>
                  <th className="py-3 px-4 text-right">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-200 text-sm">
                {filteredStudents.map((s) => {
                  const photoUrl = photos[s.id];
                  return (
                    <tr key={s.id} className="hover:bg-slate-50/70 transition-colors">
                      <td className="py-3 px-4">
                        <div className="flex items-center gap-3">
                          <div className="w-10 h-11 rounded-md border border-slate-200 bg-slate-100 overflow-hidden shrink-0 flex items-center justify-center">
                            {photoUrl ? (
                              <img
                                src={photoUrl}
                                alt={s.name}
                                className="w-full h-full object-cover"
                                referrerPolicy="no-referrer"
                              />
                            ) : (
                              <User className="w-4 h-4 text-slate-400" />
                            )}
                          </div>
                          <div>
                            <div className="font-medium text-slate-900">{s.name}</div>
                            <div className="text-xs text-slate-500">
                              Session {s.session || schoolProfile.currentSession}
                            </div>
                          </div>
                        </div>
                      </td>

                      <td className="py-3 px-3 whitespace-nowrap">
                        <div className="font-medium text-slate-900">
                          {formatClassLabel(s.className)}
                          {s.section ? ` (${s.section})` : ''}
                        </div>
                        <div className="text-xs font-mono-tabular text-slate-500">
                          Roll #{s.rollNo}
                        </div>
                      </td>

                      <td className="py-3 px-3 whitespace-nowrap">
                        <div className="font-mono-tabular text-slate-800 text-xs">
                          {s.dob || '-'}
                        </div>
                        <div className="text-xs text-slate-500">{s.gender || '-'}</div>
                      </td>

                      <td className="py-3 px-3">
                        <div className="text-xs text-slate-800">
                          F: {s.fatherName || '-'}{' '}
                          {s.fatherAadhar && (
                            <span className="font-mono-tabular text-slate-500">
                              ({s.fatherAadhar})
                            </span>
                          )}
                        </div>
                        <div className="text-xs text-slate-600 mt-0.5">
                          M: {s.motherName || '-'}{' '}
                          {s.motherAadhar && (
                            <span className="font-mono-tabular text-slate-500">
                              ({s.motherAadhar})
                            </span>
                          )}
                        </div>
                      </td>

                      <td className="py-3 px-3">
                        <div className="text-xs font-mono-tabular text-slate-800">
                          PEN: {s.penNo || '-'}
                        </div>
                        <div className="text-xs font-mono-tabular text-slate-600">
                          APAAR: {s.aparId || '-'}
                        </div>
                        <div className="text-xs font-mono-tabular text-slate-500">
                          UID: {s.aadharNo || '-'}
                        </div>
                      </td>

                      <td className="py-3 px-3 max-w-[200px]">
                        <div className="text-xs font-mono-tabular text-slate-800">
                          {s.contactNo || '-'}
                        </div>
                        <div className="text-xs text-slate-500 truncate" title={s.address}>
                          {s.address || '-'}
                        </div>
                      </td>

                      <td className="py-3 px-4">
                        <div className="flex items-center justify-end gap-1">
                          <button
                            type="button"
                            onClick={() => onOpenMarks(s)}
                            title="Enter Marks"
                            className="p-1.5 text-slate-600 hover:text-indigo-700 hover:bg-indigo-50 rounded-md transition-colors"
                          >
                            <PenLine className="w-4 h-4" />
                          </button>
                          <button
                            type="button"
                            onClick={() => onOpenAdmitCard(s)}
                            title="View Admit Card"
                            className="p-1.5 text-slate-600 hover:text-sky-700 hover:bg-sky-50 rounded-md transition-colors"
                          >
                            <CreditCard className="w-4 h-4" />
                          </button>
                          <button
                            type="button"
                            onClick={() => onOpenMarksheet(s)}
                            title="View Marksheet"
                            className="p-1.5 text-slate-600 hover:text-emerald-700 hover:bg-emerald-50 rounded-md transition-colors"
                          >
                            <Award className="w-4 h-4" />
                          </button>
                          <button
                            type="button"
                            onClick={() => onEditStudent(s)}
                            title="Edit Student"
                            className="p-1.5 text-slate-600 hover:text-slate-900 hover:bg-slate-100 rounded-md transition-colors"
                          >
                            <Edit3 className="w-4 h-4" />
                          </button>
                          <button
                            type="button"
                            onClick={() => setConfirmDelete(s)}
                            title="Delete Student"
                            className="p-1.5 text-slate-500 hover:text-rose-700 hover:bg-rose-50 rounded-md transition-colors"
                          >
                            <Trash2 className="w-4 h-4" />
                          </button>
                        </div>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        )}
      </div>

      {/* Explicit Delete Confirmation Dialog */}
      {confirmDelete && (
        <div className="fixed inset-0 z-50 bg-slate-950/50 flex items-center justify-center p-4">
          <div className="bg-white border border-slate-200 rounded-xl max-w-md w-full p-6 shadow-xl">
            <h3 className="font-display text-lg font-semibold text-slate-900">
              Delete Student Permanently?
            </h3>
            <p className="text-sm text-slate-600 mt-2">
              You are about to permanently remove <strong>{confirmDelete.name}</strong> (
              {formatClassLabel(confirmDelete.className)}, Roll #{confirmDelete.rollNo}) and their
              associated marksheets. This action cannot be undone.
            </p>
            <div className="flex items-center justify-end gap-3 mt-6">
              <button
                type="button"
                onClick={() => setConfirmDelete(null)}
                disabled={deleting}
                className="px-4 py-2 text-sm font-medium text-slate-700 bg-white border border-slate-300 rounded-lg hover:bg-slate-50 transition-colors"
              >
                Cancel
              </button>
              <button
                type="button"
                onClick={handleConfirmDelete}
                disabled={deleting}
                className="px-4 py-2 text-sm font-medium text-white bg-rose-600 rounded-lg hover:bg-rose-700 disabled:opacity-50 transition-colors"
              >
                {deleting ? 'Deleting...' : 'Delete Permanently'}
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
