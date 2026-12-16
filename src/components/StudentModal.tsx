import React, { useEffect, useState } from 'react';
import { Camera, Trash2, X } from 'lucide-react';
import { formatClassLabel } from '../config/curriculum';
import {
  BLUEPRINT_LIMITS,
  CLASS_LIST,
  type ClassKey,
  type GenderOption,
  type Student,
} from '../types/school';
import { compressImageFile } from '../utils/imageCompress';

interface StudentModalProps {
  isOpen: boolean;
  onClose: () => void;
  initialStudent?: Student | null;
  initialPhotoUrl?: string;
  defaultSession: string;
  onSave: (
    data: Omit<Student, 'id' | 'ownerId' | 'createdAt' | 'updatedAt' | 'hasPhoto'>,
    existingId?: string,
    photoDataUrl?: string | null
  ) => Promise<void>;
}

export const StudentModal: React.FC<StudentModalProps> = ({
  isOpen,
  onClose,
  initialStudent,
  initialPhotoUrl,
  defaultSession,
  onSave,
}) => {
  const [name, setName] = useState('');
  const [className, setClassName] = useState<ClassKey>('NUR');
  const [section, setSection] = useState('A');
  const [rollNo, setRollNo] = useState('');
  const [dob, setDob] = useState('');
  const [gender, setGender] = useState<GenderOption>('Male');
  const [aparId, setAparId] = useState('');
  const [aadharNo, setAadharNo] = useState('');
  const [penNo, setPenNo] = useState('');
  const [fatherName, setFatherName] = useState('');
  const [fatherAadhar, setFatherAadhar] = useState('');
  const [motherName, setMotherName] = useState('');
  const [motherAadhar, setMotherAadhar] = useState('');
  const [address, setAddress] = useState('');
  const [contactNo, setContactNo] = useState('');
  const [session, setSession] = useState(defaultSession);
  const [photoPreview, setPhotoPreview] = useState<string>('');
  const [photoAction, setPhotoAction] = useState<string | null>(null);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState('');

  useEffect(() => {
    if (!isOpen) return;
    setError('');
    setPhotoAction(null);
    if (initialStudent) {
      setName(initialStudent.name);
      setClassName(initialStudent.className);
      setSection(initialStudent.section);
      setRollNo(initialStudent.rollNo);
      setDob(initialStudent.dob);
      setGender(initialStudent.gender);
      setAparId(initialStudent.aparId);
      setAadharNo(initialStudent.aadharNo);
      setPenNo(initialStudent.penNo);
      setFatherName(initialStudent.fatherName);
      setFatherAadhar(initialStudent.fatherAadhar);
      setMotherName(initialStudent.motherName);
      setMotherAadhar(initialStudent.motherAadhar);
      setAddress(initialStudent.address);
      setContactNo(initialStudent.contactNo);
      setSession(initialStudent.session || defaultSession);
      setPhotoPreview(initialPhotoUrl || '');
    } else {
      setName('');
      setClassName('NUR');
      setSection('A');
      setRollNo('');
      setDob('');
      setGender('Male');
      setAparId('');
      setAadharNo('');
      setPenNo('');
      setFatherName('');
      setFatherAadhar('');
      setMotherName('');
      setMotherAadhar('');
      setAddress('');
      setContactNo('');
      setSession(defaultSession);
      setPhotoPreview('');
    }
  }, [isOpen, initialStudent, initialPhotoUrl, defaultSession]);

  if (!isOpen) return null;

  const handlePhotoUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    try {
      const compressed = await compressImageFile(file, {
        maxWidth: 300,
        maxHeight: 340,
        maxChars: 140000,
        mimeType: 'image/jpeg',
      });
      setPhotoPreview(compressed);
      setPhotoAction(compressed);
    } catch {
      setError('Unable to process selected photo. Please choose a valid JPG or PNG file.');
    }
  };

  const handleRemovePhoto = () => {
    setPhotoPreview('');
    setPhotoAction('');
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!name.trim()) {
      setError('Student Name is required.');
      return;
    }
    if (!rollNo.trim()) {
      setError('Roll Number is required.');
      return;
    }
    setError('');
    setSaving(true);
    try {
      await onSave(
        {
          name: name.trim(),
          className,
          section: section.trim(),
          rollNo: rollNo.trim(),
          dob: dob.trim(),
          gender,
          aparId: aparId.trim(),
          aadharNo: aadharNo.trim(),
          penNo: penNo.trim(),
          fatherName: fatherName.trim(),
          fatherAadhar: fatherAadhar.trim(),
          motherName: motherName.trim(),
          motherAadhar: motherAadhar.trim(),
          address: address.trim(),
          contactNo: contactNo.trim(),
          session: session.trim() || defaultSession,
        },
        initialStudent?.id,
        photoAction
      );
      onClose();
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to save student record.');
    } finally {
      setSaving(false);
    }
  };

  return (
    <div className="fixed inset-0 z-50 bg-slate-950/50 flex items-center justify-center p-4 overflow-y-auto">
      <div className="bg-white border border-slate-200 rounded-xl w-full max-w-4xl my-6 shadow-xl overflow-hidden">
        <div className="flex items-center justify-between px-6 py-4 border-b border-slate-200 bg-slate-50">
          <div>
            <h2 className="font-display text-lg font-semibold text-slate-900">
              {initialStudent ? 'Update Student Record' : 'Register New Student'}
            </h2>
            <p className="text-xs text-slate-500">
              Permanent admission profile · Existing records remain intact unless deleted
            </p>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="p-2 text-slate-500 hover:text-slate-900 rounded-lg hover:bg-slate-200/60 transition-colors"
            aria-label="Close modal"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        <form onSubmit={handleSubmit} className="p-6 space-y-6 max-h-[82vh] overflow-y-auto">
          {error && (
            <div className="p-3 bg-rose-50 border border-rose-200 text-rose-800 text-sm rounded-lg">
              {error}
            </div>
          )}

          {/* Top Section: Photo + Primary Identity */}
          <div className="flex flex-col md:flex-row gap-6">
            <div className="w-full md:w-44 shrink-0 flex flex-col items-center gap-3">
              <div className="w-36 h-44 rounded-lg border border-slate-200 bg-slate-50 overflow-hidden flex items-center justify-center">
                {photoPreview ? (
                  <img
                    src={photoPreview}
                    alt="Student passport"
                    className="w-full h-full object-cover"
                    referrerPolicy="no-referrer"
                  />
                ) : (
                  <div className="text-center px-3 text-slate-400">
                    <Camera className="w-7 h-7 mx-auto mb-1.5" />
                    <span className="text-xs block">Passport Photo</span>
                  </div>
                )}
              </div>
              <div className="flex items-center gap-2">
                <label className="cursor-pointer px-3 py-1.5 text-xs font-medium bg-slate-900 text-white rounded-lg hover:bg-slate-800 transition-colors">
                  Upload Photo
                  <input
                    type="file"
                    accept="image/*"
                    onChange={handlePhotoUpload}
                    className="hidden"
                  />
                </label>
                {photoPreview && (
                  <button
                    type="button"
                    onClick={handleRemovePhoto}
                    className="p-1.5 text-rose-600 hover:bg-rose-50 rounded-lg transition-colors"
                    title="Remove photo"
                  >
                    <Trash2 className="w-4 h-4" />
                  </button>
                )}
              </div>
            </div>

            <div className="flex-1 grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
              <div className="sm:col-span-2">
                <label className="block text-xs font-medium text-slate-700 mb-1">
                  Student Full Name <span className="text-rose-600">*</span>
                </label>
                <input
                  type="text"
                  required
                  maxLength={BLUEPRINT_LIMITS.studentName}
                  value={name}
                  onChange={(e) => setName(e.target.value)}
                  placeholder="e.g. Aarav Kumar Singh"
                  className="w-full px-3 py-2 text-sm border border-slate-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-slate-900"
                />
              </div>

              <div>
                <label className="block text-xs font-medium text-slate-700 mb-1">
                  Academic Session
                </label>
                <input
                  type="text"
                  maxLength={BLUEPRINT_LIMITS.currentSession}
                  value={session}
                  onChange={(e) => setSession(e.target.value)}
                  placeholder="2026-27"
                  className="w-full px-3 py-2 text-sm font-mono-tabular border border-slate-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-slate-900"
                />
              </div>

              <div>
                <label className="block text-xs font-medium text-slate-700 mb-1">
                  Class <span className="text-rose-600">*</span>
                </label>
                <select
                  value={className}
                  onChange={(e) => setClassName(e.target.value as ClassKey)}
                  className="w-full px-3 py-2 text-sm border border-slate-300 rounded-lg bg-white focus:outline-none focus:ring-2 focus:ring-slate-900"
                >
                  {CLASS_LIST.map((cls) => (
                    <option key={cls} value={cls}>
                      {formatClassLabel(cls)}
                    </option>
                  ))}
                </select>
              </div>

              <div>
                <label className="block text-xs font-medium text-slate-700 mb-1">
                  Section
                </label>
                <input
                  type="text"
                  maxLength={BLUEPRINT_LIMITS.section}
                  value={section}
                  onChange={(e) => setSection(e.target.value)}
                  placeholder="A"
                  className="w-full px-3 py-2 text-sm border border-slate-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-slate-900"
                />
              </div>

              <div>
                <label className="block text-xs font-medium text-slate-700 mb-1">
                  Roll No <span className="text-rose-600">*</span>
                </label>
                <input
                  type="text"
                  required
                  maxLength={BLUEPRINT_LIMITS.rollNo}
                  value={rollNo}
                  onChange={(e) => setRollNo(e.target.value)}
                  placeholder="e.g. 01"
                  className="w-full px-3 py-2 text-sm font-mono-tabular border border-slate-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-slate-900"
                />
              </div>

              <div>
                <label className="block text-xs font-medium text-slate-700 mb-1">
                  Date of Birth
                </label>
                <input
                  type="date"
                  value={dob}
                  onChange={(e) => setDob(e.target.value)}
                  className="w-full px-3 py-2 text-sm font-mono-tabular border border-slate-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-slate-900"
                />
              </div>

              <div>
                <label className="block text-xs font-medium text-slate-700 mb-1">
                  Gender
                </label>
                <select
                  value={gender}
                  onChange={(e) => setGender(e.target.value as GenderOption)}
                  className="w-full px-3 py-2 text-sm border border-slate-300 rounded-lg bg-white focus:outline-none focus:ring-2 focus:ring-slate-900"
                >
                  <option value="Male">Male</option>
                  <option value="Female">Female</option>
                  <option value="Other">Other</option>
                </select>
              </div>

              <div>
                <label className="block text-xs font-medium text-slate-700 mb-1">
                  Contact No.
                </label>
                <input
                  type="tel"
                  maxLength={BLUEPRINT_LIMITS.contactNo}
                  value={contactNo}
                  onChange={(e) => setContactNo(e.target.value)}
                  placeholder="98XXXXXXXX"
                  className="w-full px-3 py-2 text-sm font-mono-tabular border border-slate-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-slate-900"
                />
              </div>
            </div>
          </div>

          <hr className="border-slate-200" />

          {/* Government & School IDs */}
          <div>
            <h3 className="text-sm font-semibold text-slate-900 mb-3">
              Identity & Government Registration Numbers
            </h3>
            <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
              <div>
                <label className="block text-xs font-medium text-slate-700 mb-1">
                  Student Aadhaar Card No.
                </label>
                <input
                  type="text"
                  maxLength={BLUEPRINT_LIMITS.aadharNo}
                  value={aadharNo}
                  onChange={(e) => setAadharNo(e.target.value)}
                  placeholder="XXXX XXXX XXXX"
                  className="w-full px-3 py-2 text-sm font-mono-tabular border border-slate-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-slate-900"
                />
              </div>
              <div>
                <label className="block text-xs font-medium text-slate-700 mb-1">
                  APAAR ID
                </label>
                <input
                  type="text"
                  maxLength={BLUEPRINT_LIMITS.aparId}
                  value={aparId}
                  onChange={(e) => setAparId(e.target.value)}
                  placeholder="12-digit APAAR ID"
                  className="w-full px-3 py-2 text-sm font-mono-tabular border border-slate-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-slate-900"
                />
              </div>
              <div>
                <label className="block text-xs font-medium text-slate-700 mb-1">
                  Student PEN Number
                </label>
                <input
                  type="text"
                  maxLength={BLUEPRINT_LIMITS.penNo}
                  value={penNo}
                  onChange={(e) => setPenNo(e.target.value)}
                  placeholder="UDISE PEN Number"
                  className="w-full px-3 py-2 text-sm font-mono-tabular border border-slate-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-slate-900"
                />
              </div>
            </div>
          </div>

          <hr className="border-slate-200" />

          {/* Parents & Address */}
          <div>
            <h3 className="text-sm font-semibold text-slate-900 mb-3">
              Parents & Residential Details
            </h3>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div>
                <label className="block text-xs font-medium text-slate-700 mb-1">
                  Father&apos;s Name
                </label>
                <input
                  type="text"
                  maxLength={BLUEPRINT_LIMITS.parentName}
                  value={fatherName}
                  onChange={(e) => setFatherName(e.target.value)}
                  placeholder="Father's full name"
                  className="w-full px-3 py-2 text-sm border border-slate-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-slate-900"
                />
              </div>
              <div>
                <label className="block text-xs font-medium text-slate-700 mb-1">
                  Father&apos;s Aadhaar Card No.
                </label>
                <input
                  type="text"
                  maxLength={BLUEPRINT_LIMITS.aadharNo}
                  value={fatherAadhar}
                  onChange={(e) => setFatherAadhar(e.target.value)}
                  placeholder="XXXX XXXX XXXX"
                  className="w-full px-3 py-2 text-sm font-mono-tabular border border-slate-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-slate-900"
                />
              </div>
              <div>
                <label className="block text-xs font-medium text-slate-700 mb-1">
                  Mother&apos;s Name
                </label>
                <input
                  type="text"
                  maxLength={BLUEPRINT_LIMITS.parentName}
                  value={motherName}
                  onChange={(e) => setMotherName(e.target.value)}
                  placeholder="Mother's full name"
                  className="w-full px-3 py-2 text-sm border border-slate-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-slate-900"
                />
              </div>
              <div>
                <label className="block text-xs font-medium text-slate-700 mb-1">
                  Mother&apos;s Aadhaar Card No.
                </label>
                <input
                  type="text"
                  maxLength={BLUEPRINT_LIMITS.aadharNo}
                  value={motherAadhar}
                  onChange={(e) => setMotherAadhar(e.target.value)}
                  placeholder="XXXX XXXX XXXX"
                  className="w-full px-3 py-2 text-sm font-mono-tabular border border-slate-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-slate-900"
                />
              </div>
              <div className="sm:col-span-2">
                <label className="block text-xs font-medium text-slate-700 mb-1">
                  Full Residential Address
                </label>
                <textarea
                  rows={2}
                  maxLength={BLUEPRINT_LIMITS.address}
                  value={address}
                  onChange={(e) => setAddress(e.target.value)}
                  placeholder="Village / Ward, Post, District, PIN"
                  className="w-full px-3 py-2 text-sm border border-slate-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-slate-900"
                />
              </div>
            </div>
          </div>

          <div className="flex items-center justify-end gap-3 pt-4 border-t border-slate-200">
            <button
              type="button"
              onClick={onClose}
              className="px-4 py-2 text-sm font-medium text-slate-700 bg-white border border-slate-300 rounded-lg hover:bg-slate-50 transition-colors"
            >
              Cancel
            </button>
            <button
              type="submit"
              disabled={saving}
              className="px-5 py-2 text-sm font-medium text-white bg-slate-900 rounded-lg hover:bg-slate-800 disabled:opacity-50 transition-colors"
            >
              {saving ? 'Saving...' : initialStudent ? 'Update Student' : 'Save Student'}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
};
