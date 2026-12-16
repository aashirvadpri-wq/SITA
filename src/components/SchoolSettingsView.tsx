import React, { useEffect, useState } from 'react';
import { CheckCircle2, Save, Trash2, Upload } from 'lucide-react';
import { formatClassLabel } from '../config/curriculum';
import {
  BLUEPRINT_LIMITS,
  CLASS_LIST,
  type ClassConfig,
  type ClassKey,
  type SchoolProfile,
} from '../types/school';
import { compressImageFile } from '../utils/imageCompress';

const DEFAULT_CREST = '/assets/aistudio/WhatsApp_Image_2026-07-06_at_22.11.40_9179c1f0.jpeg';

interface SchoolSettingsViewProps {
  schoolProfile: SchoolProfile;
  classConfigs: Record<string, ClassConfig>;
  onSaveProfile: (
    updates: Partial<Omit<SchoolProfile, 'ownerId' | 'createdAt' | 'updatedAt'>>
  ) => Promise<void>;
  onSaveClassConfig: (
    classKey: ClassKey,
    classTeacherName: string,
    classTeacherSigDataUrl: string
  ) => Promise<void>;
}

export const SchoolSettingsView: React.FC<SchoolSettingsViewProps> = ({
  schoolProfile,
  classConfigs,
  onSaveProfile,
  onSaveClassConfig,
}) => {
  const [schoolName, setSchoolName] = useState(schoolProfile.schoolName);
  const [schoolTagline, setSchoolTagline] = useState(schoolProfile.schoolTagline);
  const [schoolAddress, setSchoolAddress] = useState(schoolProfile.schoolAddress);
  const [schoolContact, setSchoolContact] = useState(schoolProfile.schoolContact);
  const [principalName, setPrincipalName] = useState(schoolProfile.principalName);
  const [examControllerName, setExamControllerName] = useState(schoolProfile.examControllerName);
  const [currentSession, setCurrentSession] = useState(schoolProfile.currentSession);
  const [logoDataUrl, setLogoDataUrl] = useState(schoolProfile.logoDataUrl);
  const [principalSigDataUrl, setPrincipalSigDataUrl] = useState(
    schoolProfile.principalSigDataUrl
  );
  const [examControllerSigDataUrl, setExamControllerSigDataUrl] = useState(
    schoolProfile.examControllerSigDataUrl
  );

  const [selectedClassKey, setSelectedClassKey] = useState<ClassKey>('NUR');
  const [teacherName, setTeacherName] = useState('');
  const [teacherSig, setTeacherSig] = useState('');

  const [savingProfile, setSavingProfile] = useState(false);
  const [savingTeacher, setSavingTeacher] = useState(false);
  const [notice, setNotice] = useState('');

  useEffect(() => {
    setSchoolName(schoolProfile.schoolName);
    setSchoolTagline(schoolProfile.schoolTagline);
    setSchoolAddress(schoolProfile.schoolAddress);
    setSchoolContact(schoolProfile.schoolContact);
    setPrincipalName(schoolProfile.principalName);
    setExamControllerName(schoolProfile.examControllerName);
    setCurrentSession(schoolProfile.currentSession);
    setLogoDataUrl(schoolProfile.logoDataUrl);
    setPrincipalSigDataUrl(schoolProfile.principalSigDataUrl);
    setExamControllerSigDataUrl(schoolProfile.examControllerSigDataUrl);
  }, [schoolProfile]);

  useEffect(() => {
    const cfg = classConfigs[selectedClassKey];
    setTeacherName(cfg?.classTeacherName || '');
    setTeacherSig(cfg?.classTeacherSigDataUrl || '');
  }, [selectedClassKey, classConfigs]);

  const handleImageUpload = async (
    file: File,
    setter: (val: string) => void,
    isLogo = false
  ) => {
    const compressed = await compressImageFile(file, {
      maxWidth: isLogo ? 300 : 340,
      maxHeight: isLogo ? 300 : 140,
      maxChars: 130000,
      mimeType: 'image/webp',
    });
    setter(compressed);
  };

  const handleSaveMain = async (e: React.FormEvent) => {
    e.preventDefault();
    setSavingProfile(true);
    setNotice('');
    try {
      await onSaveProfile({
        schoolName,
        schoolTagline,
        schoolAddress,
        schoolContact,
        principalName,
        examControllerName,
        currentSession,
        logoDataUrl,
        principalSigDataUrl,
        examControllerSigDataUrl,
      });
      setNotice('School profile, logo, and authority signatures saved permanently.');
    } finally {
      setSavingProfile(false);
    }
  };

  const handleSaveTeacher = async (e: React.FormEvent) => {
    e.preventDefault();
    setSavingTeacher(true);
    setNotice('');
    try {
      await onSaveClassConfig(selectedClassKey, teacherName, teacherSig);
      setNotice(`Saved Class Teacher & signature for ${formatClassLabel(selectedClassKey)}.`);
    } finally {
      setSavingTeacher(false);
    }
  };

  return (
    <div className="space-y-6">
      {notice && (
        <div className="flex items-center gap-2 p-3 bg-emerald-50 border border-emerald-200 text-emerald-800 text-sm rounded-xl">
          <CheckCircle2 className="w-4 h-4 shrink-0" />
          <span>{notice}</span>
        </div>
      )}

      <div className="grid grid-cols-1 xl:grid-cols-3 gap-6">
        {/* School Identity, Logo & Principal / Exam Controller Signatures */}
        <form
          onSubmit={handleSaveMain}
          className="xl:col-span-2 bg-white border border-slate-200 rounded-xl p-6 space-y-6"
        >
          <div>
            <h3 className="font-display text-base font-semibold text-slate-900">
              School Identity, Logo & Authority Signatures
            </h3>
            <p className="text-xs text-slate-500 mt-0.5">
              Appears automatically on all generated Admit Cards, Marksheets, and PDF directories
            </p>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div className="sm:col-span-2">
              <label className="block text-xs font-medium text-slate-700 mb-1">School Name</label>
              <input
                type="text"
                required
                maxLength={BLUEPRINT_LIMITS.schoolName}
                value={schoolName}
                onChange={(e) => setSchoolName(e.target.value)}
                className="w-full px-3 py-2 text-sm font-semibold border border-slate-300 rounded-lg"
              />
            </div>
            <div>
              <label className="block text-xs font-medium text-slate-700 mb-1">
                Tagline / Affiliation Line
              </label>
              <input
                type="text"
                maxLength={BLUEPRINT_LIMITS.schoolTagline}
                value={schoolTagline}
                onChange={(e) => setSchoolTagline(e.target.value)}
                className="w-full px-3 py-2 text-sm border border-slate-300 rounded-lg"
              />
            </div>
            <div>
              <label className="block text-xs font-medium text-slate-700 mb-1">
                Active Academic Session
              </label>
              <input
                type="text"
                maxLength={BLUEPRINT_LIMITS.currentSession}
                value={currentSession}
                onChange={(e) => setCurrentSession(e.target.value)}
                className="w-full px-3 py-2 text-sm font-mono-tabular border border-slate-300 rounded-lg"
              />
            </div>
            <div>
              <label className="block text-xs font-medium text-slate-700 mb-1">
                School Address
              </label>
              <input
                type="text"
                maxLength={BLUEPRINT_LIMITS.schoolAddress}
                value={schoolAddress}
                onChange={(e) => setSchoolAddress(e.target.value)}
                placeholder="City, District, State"
                className="w-full px-3 py-2 text-sm border border-slate-300 rounded-lg"
              />
            </div>
            <div>
              <label className="block text-xs font-medium text-slate-700 mb-1">
                School Contact Phone
              </label>
              <input
                type="text"
                maxLength={BLUEPRINT_LIMITS.schoolContact}
                value={schoolContact}
                onChange={(e) => setSchoolContact(e.target.value)}
                placeholder="+91 XXXXXXXXXX"
                className="w-full px-3 py-2 text-sm font-mono-tabular border border-slate-300 rounded-lg"
              />
            </div>
            <div>
              <label className="block text-xs font-medium text-slate-700 mb-1">
                Principal Name
              </label>
              <input
                type="text"
                required
                maxLength={BLUEPRINT_LIMITS.principalName}
                value={principalName}
                onChange={(e) => setPrincipalName(e.target.value)}
                className="w-full px-3 py-2 text-sm font-semibold border border-slate-300 rounded-lg"
              />
            </div>
            <div>
              <label className="block text-xs font-medium text-slate-700 mb-1">
                Examination Controller Name
              </label>
              <input
                type="text"
                maxLength={BLUEPRINT_LIMITS.examControllerName}
                value={examControllerName}
                onChange={(e) => setExamControllerName(e.target.value)}
                className="w-full px-3 py-2 text-sm border border-slate-300 rounded-lg"
              />
            </div>
          </div>

          <hr className="border-slate-200" />

          {/* Uploads: Logo, Principal Signature, Exam Controller Signature */}
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
            {/* School Logo */}
            <div className="p-4 bg-slate-50 border border-slate-200 rounded-lg flex flex-col items-center text-center">
              <span className="text-xs font-semibold text-slate-800 mb-2">School Logo</span>
              <img
                src={logoDataUrl || DEFAULT_CREST}
                alt="School Logo"
                className="w-20 h-20 object-contain bg-white border border-slate-200 rounded-lg p-1 mb-3"
                referrerPolicy="no-referrer"
              />
              <div className="flex items-center gap-2">
                <label className="cursor-pointer inline-flex items-center gap-1 px-3 py-1.5 text-xs font-medium bg-slate-900 text-white rounded-md hover:bg-slate-800">
                  <Upload className="w-3.5 h-3.5" />
                  Upload
                  <input
                    type="file"
                    accept="image/*"
                    onChange={(e) => {
                      const f = e.target.files?.[0];
                      if (f) handleImageUpload(f, setLogoDataUrl, true);
                    }}
                    className="hidden"
                  />
                </label>
                {logoDataUrl && (
                  <button
                    type="button"
                    onClick={() => setLogoDataUrl('')}
                    className="p-1.5 text-rose-600 hover:bg-rose-50 rounded-md"
                    title="Reset to default crest"
                  >
                    <Trash2 className="w-3.5 h-3.5" />
                  </button>
                )}
              </div>
            </div>

            {/* Principal Signature */}
            <div className="p-4 bg-slate-50 border border-slate-200 rounded-lg flex flex-col items-center text-center">
              <span className="text-xs font-semibold text-slate-800 mb-2">
                Principal Signature
              </span>
              <div className="w-full h-20 bg-white border border-slate-200 rounded-lg flex items-center justify-center p-2 mb-3">
                {principalSigDataUrl ? (
                  <img
                    src={principalSigDataUrl}
                    alt="Principal Signature"
                    className="max-h-16 object-contain"
                    referrerPolicy="no-referrer"
                  />
                ) : (
                  <span className="text-[11px] text-slate-400">No signature uploaded</span>
                )}
              </div>
              <div className="flex items-center gap-2">
                <label className="cursor-pointer inline-flex items-center gap-1 px-3 py-1.5 text-xs font-medium bg-slate-900 text-white rounded-md hover:bg-slate-800">
                  <Upload className="w-3.5 h-3.5" />
                  Upload
                  <input
                    type="file"
                    accept="image/*"
                    onChange={(e) => {
                      const f = e.target.files?.[0];
                      if (f) handleImageUpload(f, setPrincipalSigDataUrl, false);
                    }}
                    className="hidden"
                  />
                </label>
                {principalSigDataUrl && (
                  <button
                    type="button"
                    onClick={() => setPrincipalSigDataUrl('')}
                    className="p-1.5 text-rose-600 hover:bg-rose-50 rounded-md"
                  >
                    <Trash2 className="w-3.5 h-3.5" />
                  </button>
                )}
              </div>
            </div>

            {/* Exam Controller Signature */}
            <div className="p-4 bg-slate-50 border border-slate-200 rounded-lg flex flex-col items-center text-center">
              <span className="text-xs font-semibold text-slate-800 mb-2">
                Exam Controller Signature
              </span>
              <div className="w-full h-20 bg-white border border-slate-200 rounded-lg flex items-center justify-center p-2 mb-3">
                {examControllerSigDataUrl ? (
                  <img
                    src={examControllerSigDataUrl}
                    alt="Exam Controller Signature"
                    className="max-h-16 object-contain"
                    referrerPolicy="no-referrer"
                  />
                ) : (
                  <span className="text-[11px] text-slate-400">No signature uploaded</span>
                )}
              </div>
              <div className="flex items-center gap-2">
                <label className="cursor-pointer inline-flex items-center gap-1 px-3 py-1.5 text-xs font-medium bg-slate-900 text-white rounded-md hover:bg-slate-800">
                  <Upload className="w-3.5 h-3.5" />
                  Upload
                  <input
                    type="file"
                    accept="image/*"
                    onChange={(e) => {
                      const f = e.target.files?.[0];
                      if (f) handleImageUpload(f, setExamControllerSigDataUrl, false);
                    }}
                    className="hidden"
                  />
                </label>
                {examControllerSigDataUrl && (
                  <button
                    type="button"
                    onClick={() => setExamControllerSigDataUrl('')}
                    className="p-1.5 text-rose-600 hover:bg-rose-50 rounded-md"
                  >
                    <Trash2 className="w-3.5 h-3.5" />
                  </button>
                )}
              </div>
            </div>
          </div>

          <div className="flex justify-end">
            <button
              type="submit"
              disabled={savingProfile}
              className="inline-flex items-center gap-2 px-5 py-2.5 text-sm font-medium text-white bg-slate-900 rounded-lg hover:bg-slate-800 disabled:opacity-50 transition-colors"
            >
              <Save className="w-4 h-4" />
              {savingProfile ? 'Saving...' : 'Save School Profile'}
            </button>
          </div>
        </form>

        {/* Class Teacher Name & Signature Config per Class */}
        <form
          onSubmit={handleSaveTeacher}
          className="bg-white border border-slate-200 rounded-xl p-6 space-y-5 h-fit"
        >
          <div>
            <h3 className="font-display text-base font-semibold text-slate-900">
              Class Teacher & Signature
            </h3>
            <p className="text-xs text-slate-500 mt-0.5">
              Assign or update each class teacher&apos;s name and signature for marksheets
            </p>
          </div>

          <div>
            <label className="block text-xs font-medium text-slate-700 mb-1">Select Class</label>
            <select
              value={selectedClassKey}
              onChange={(e) => setSelectedClassKey(e.target.value as ClassKey)}
              className="w-full px-3 py-2 text-sm border border-slate-300 rounded-lg bg-white"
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
              Class Teacher Name
            </label>
            <input
              type="text"
              maxLength={BLUEPRINT_LIMITS.classTeacherName}
              value={teacherName}
              onChange={(e) => setTeacherName(e.target.value)}
              placeholder={`Teacher for ${formatClassLabel(selectedClassKey)}`}
              className="w-full px-3 py-2 text-sm border border-slate-300 rounded-lg"
            />
          </div>

          <div className="p-4 bg-slate-50 border border-slate-200 rounded-lg flex flex-col items-center text-center">
            <span className="text-xs font-semibold text-slate-800 mb-2">
              Class Teacher Signature
            </span>
            <div className="w-full h-20 bg-white border border-slate-200 rounded-lg flex items-center justify-center p-2 mb-3">
              {teacherSig ? (
                <img
                  src={teacherSig}
                  alt="Class Teacher Signature"
                  className="max-h-16 object-contain"
                  referrerPolicy="no-referrer"
                />
              ) : (
                <span className="text-[11px] text-slate-400">No signature uploaded</span>
              )}
            </div>
            <div className="flex items-center gap-2">
              <label className="cursor-pointer inline-flex items-center gap-1 px-3 py-1.5 text-xs font-medium bg-slate-900 text-white rounded-md hover:bg-slate-800">
                <Upload className="w-3.5 h-3.5" />
                Upload Signature
                <input
                  type="file"
                  accept="image/*"
                  onChange={(e) => {
                    const f = e.target.files?.[0];
                    if (f) handleImageUpload(f, setTeacherSig, false);
                  }}
                  className="hidden"
                />
              </label>
              {teacherSig && (
                <button
                  type="button"
                  onClick={() => setTeacherSig('')}
                  className="p-1.5 text-rose-600 hover:bg-rose-50 rounded-md"
                >
                  <Trash2 className="w-3.5 h-3.5" />
                </button>
              )}
            </div>
          </div>

          <button
            type="submit"
            disabled={savingTeacher}
            className="w-full inline-flex items-center justify-center gap-2 px-4 py-2.5 text-sm font-medium text-white bg-slate-900 rounded-lg hover:bg-slate-800 disabled:opacity-50 transition-colors"
          >
            <Save className="w-4 h-4" />
            {savingTeacher ? 'Saving...' : `Save ${formatClassLabel(selectedClassKey)} Teacher`}
          </button>
        </form>
      </div>
    </div>
  );
};
