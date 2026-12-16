import React, { useEffect, useState } from 'react';
import {
  AlertTriangle,
  Camera,
  CheckCircle2,
  ImagePlus,
  Send,
  Trash2,
  UserPlus,
} from 'lucide-react';
import { formatClassLabel } from '../config/curriculum';
import { fetchPublicIntakeForm, submitPublicIntakeSubmission } from '../services/schoolDb';
import {
  BLUEPRINT_LIMITS,
  CLASS_LIST,
  type ClassKey,
  type GenderOption,
  type IntakeForm,
} from '../types/school';
import { compressImageFile } from '../utils/imageCompress';

const DEFAULT_CREST = '/assets/aistudio/WhatsApp_Image_2026-07-06_at_22.11.40_9179c1f0.jpeg';

interface MobileIntakeFormPageProps {
  formCode: string;
}

export const MobileIntakeFormPage: React.FC<MobileIntakeFormPageProps> = ({ formCode }) => {
  const [formMeta, setFormMeta] = useState<IntakeForm | null>(null);
  const [loadingForm, setLoadingForm] = useState(true);
  const [loadError, setLoadError] = useState('');

  const [name, setName] = useState('');
  const [className, setClassName] = useState<ClassKey>('NUR');
  const [section, setSection] = useState('A');
  const [rollNo, setRollNo] = useState('');
  const [dob, setDob] = useState('');
  const [gender, setGender] = useState<GenderOption>('Male');
  const [contactNo, setContactNo] = useState('');
  const [aadharNo, setAadharNo] = useState('');
  const [aparId, setAparId] = useState('');
  const [penNo, setPenNo] = useState('');
  const [fatherName, setFatherName] = useState('');
  const [fatherAadhar, setFatherAadhar] = useState('');
  const [motherName, setMotherName] = useState('');
  const [motherAadhar, setMotherAadhar] = useState('');
  const [address, setAddress] = useState('');
  const [photoDataUrl, setPhotoDataUrl] = useState('');

  const [processingPhoto, setProcessingPhoto] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [submitError, setSubmitError] = useState('');
  const [lastSubmitted, setLastSubmitted] = useState<{
    name: string;
    className: ClassKey;
    rollNo: string;
    photoDataUrl: string;
  } | null>(null);

  useEffect(() => {
    let active = true;
    setLoadingForm(true);
    setLoadError('');
    fetchPublicIntakeForm(formCode)
      .then((meta) => {
        if (!active) return;
        setFormMeta(meta);
      })
      .catch(() => {
        if (!active) return;
        setLoadError('Unable to load the form right now. Please check your internet connection.');
      })
      .finally(() => {
        if (active) setLoadingForm(false);
      });
    return () => {
      active = false;
    };
  }, [formCode]);

  const handlePhotoSelect = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    setSubmitError('');
    setProcessingPhoto(true);
    try {
      const compressed = await compressImageFile(file, {
        maxWidth: 300,
        maxHeight: 340,
        maxChars: 140000,
        mimeType: 'image/jpeg',
      });
      setPhotoDataUrl(compressed);
    } catch {
      setSubmitError('Could not read that photo. Please try taking a fresh photo or picking a JPG/PNG.');
    } finally {
      setProcessingPhoto(false);
      e.target.value = '';
    }
  };

  const resetForNextStudent = () => {
    setName('');
    setRollNo('');
    setDob('');
    setGender('Male');
    setContactNo('');
    setAadharNo('');
    setAparId('');
    setPenNo('');
    setFatherName('');
    setFatherAadhar('');
    setMotherName('');
    setMotherAadhar('');
    setAddress('');
    setPhotoDataUrl('');
    setSubmitError('');
    setLastSubmitted(null);
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!formMeta) return;
    if (!name.trim()) {
      setSubmitError('Please enter Student Full Name.');
      return;
    }
    if (!rollNo.trim()) {
      setSubmitError('Please enter Roll Number.');
      return;
    }

    setSubmitError('');
    setSubmitting(true);
    try {
      await submitPublicIntakeSubmission(formMeta.formCode, formMeta.ownerId, {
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
        session: formMeta.currentSession || '2026-27',
        photoDataUrl,
      });

      setLastSubmitted({
        name: name.trim(),
        className,
        rollNo: rollNo.trim(),
        photoDataUrl,
      });
      window.scrollTo({ top: 0, behavior: 'smooth' });
    } catch {
      setSubmitError(
        'Submission failed. The form link may have been paused by the school admin, or your internet dropped.'
      );
    } finally {
      setSubmitting(false);
    }
  };

  if (loadingForm) {
    return (
      <div className="min-h-screen bg-slate-100 flex items-center justify-center p-4">
        <div className="bg-white border border-slate-200 rounded-xl p-6 max-w-sm w-full text-center">
          <div className="text-sm font-medium text-slate-700">Loading School Form...</div>
        </div>
      </div>
    );
  }

  if (loadError || !formMeta) {
    return (
      <div className="min-h-screen bg-slate-100 flex items-center justify-center p-4">
        <div className="bg-white border border-slate-200 rounded-xl p-6 max-w-md w-full text-center space-y-3">
          <AlertTriangle className="w-10 h-10 text-amber-600 mx-auto" />
          <h1 className="font-display text-lg font-bold text-slate-900">Form Link Not Found</h1>
          <p className="text-sm text-slate-600">
            {loadError || 'This mobile form link is invalid or has been replaced by the school administrator.'}
          </p>
        </div>
      </div>
    );
  }

  if (!formMeta.active) {
    return (
      <div className="min-h-screen bg-slate-100 flex items-center justify-center p-4">
        <div className="bg-white border border-slate-200 rounded-xl p-6 max-w-md w-full text-center space-y-3">
          <img
            src={DEFAULT_CREST}
            alt="School Emblem"
            className="w-16 h-16 mx-auto rounded-xl border border-slate-200 object-contain p-1 bg-white"
            referrerPolicy="no-referrer"
          />
          <h1 className="font-display text-lg font-bold text-slate-900">{formMeta.schoolName}</h1>
          <p className="text-sm text-slate-600">
            This student data form is currently paused by the school office. Please ask the administrator to re-open the link.
          </p>
        </div>
      </div>
    );
  }

  if (lastSubmitted) {
    return (
      <div className="min-h-screen bg-slate-100 flex items-center justify-center p-4">
        <div className="bg-white border border-slate-200 rounded-2xl p-6 max-w-md w-full text-center space-y-5 shadow-sm">
          <CheckCircle2 className="w-14 h-14 text-emerald-600 mx-auto" />
          <div>
            <div className="text-xs font-semibold uppercase tracking-wider text-emerald-700">
              Sent to School Office
            </div>
            <h1 className="font-display text-xl font-bold text-slate-950 mt-1">
              Student Details Submitted
            </h1>
            <p className="text-sm text-slate-600 mt-1.5">
              Details and photo are now visible live in the school SITA portal.
            </p>
          </div>

          <div className="bg-slate-50 border border-slate-200 rounded-xl p-4 flex items-center gap-4 text-left">
            <div className="w-16 h-20 rounded-lg border border-slate-200 bg-white overflow-hidden shrink-0 flex items-center justify-center">
              {lastSubmitted.photoDataUrl ? (
                <img
                  src={lastSubmitted.photoDataUrl}
                  alt={lastSubmitted.name}
                  className="w-full h-full object-cover"
                  referrerPolicy="no-referrer"
                />
              ) : (
                <Camera className="w-5 h-5 text-slate-300" />
              )}
            </div>
            <div className="min-w-0">
              <div className="font-semibold text-slate-900 truncate">{lastSubmitted.name}</div>
              <div className="text-xs text-slate-600 mt-0.5">
                {formatClassLabel(lastSubmitted.className)} · Roll #{lastSubmitted.rollNo}
              </div>
              <div className="text-xs font-mono-tabular text-slate-500 mt-0.5">
                Session {formMeta.currentSession}
              </div>
            </div>
          </div>

          <button
            type="button"
            onClick={resetForNextStudent}
            className="w-full h-12 inline-flex items-center justify-center gap-2 px-5 bg-slate-950 text-white text-sm font-semibold rounded-xl hover:bg-slate-800 transition-colors"
          >
            <UserPlus className="w-4 h-4" />
            Submit Another Student
          </button>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-slate-100 pb-24">
      {/* Compact School Header */}
      <header className="bg-slate-950 text-white px-4 py-4 border-b border-slate-800">
        <div className="max-w-lg mx-auto flex items-center gap-3">
          <img
            src={DEFAULT_CREST}
            alt="School Emblem"
            className="w-12 h-12 rounded-lg border border-slate-700 object-contain p-0.5 bg-white shrink-0"
            referrerPolicy="no-referrer"
          />
          <div className="min-w-0">
            <div className="text-[11px] font-semibold tracking-wider text-sky-400 uppercase">
              Student Admission &amp; Photo Form · {formMeta.currentSession}
            </div>
            <h1 className="font-display text-base font-bold text-white leading-snug truncate">
              {formMeta.schoolName}
            </h1>
          </div>
        </div>
      </header>

      <form onSubmit={handleSubmit} className="max-w-lg mx-auto p-4 space-y-4">
        {submitError && (
          <div className="p-3.5 bg-rose-50 border border-rose-200 text-rose-800 text-sm rounded-xl">
            {submitError}
          </div>
        )}

        {/* Card 1: Passport Photo Upload (Camera + Gallery) */}
        <section className="bg-white border border-slate-200 rounded-xl p-4 space-y-3">
          <div className="flex items-center justify-between">
            <div>
              <h2 className="font-display text-sm font-semibold text-slate-900">
                1. Student Passport Photo
              </h2>
              <p className="text-xs text-slate-500">
                Take a photo directly with mobile camera or pick from gallery
              </p>
            </div>
            {photoDataUrl && (
              <button
                type="button"
                onClick={() => setPhotoDataUrl('')}
                className="min-h-[44px] px-2.5 inline-flex items-center gap-1 text-xs font-medium text-rose-600 hover:bg-rose-50 rounded-lg"
              >
                <Trash2 className="w-4 h-4" />
                Remove
              </button>
            )}
          </div>

          <div className="flex items-center gap-4">
            <div className="w-24 h-28 rounded-xl border border-slate-200 bg-slate-50 overflow-hidden shrink-0 flex items-center justify-center">
              {photoDataUrl ? (
                <img
                  src={photoDataUrl}
                  alt="Selected student"
                  className="w-full h-full object-cover"
                  referrerPolicy="no-referrer"
                />
              ) : (
                <Camera className="w-7 h-7 text-slate-300" />
              )}
            </div>

            <div className="flex-1 flex flex-col gap-2.5">
              <label className="min-h-[44px] w-full cursor-pointer inline-flex items-center justify-center gap-2 px-4 py-2.5 bg-slate-950 text-white text-sm font-medium rounded-xl hover:bg-slate-800 transition-colors">
                <Camera className="w-4 h-4" />
                {processingPhoto ? 'Processing...' : 'Take Photo (Camera)'}
                <input
                  type="file"
                  accept="image/*"
                  capture="environment"
                  onChange={handlePhotoSelect}
                  disabled={processingPhoto}
                  className="hidden"
                />
              </label>

              <label className="min-h-[44px] w-full cursor-pointer inline-flex items-center justify-center gap-2 px-4 py-2.5 bg-white border border-slate-300 text-slate-800 text-sm font-medium rounded-xl hover:bg-slate-50 transition-colors">
                <ImagePlus className="w-4 h-4" />
                Choose from Gallery
                <input
                  type="file"
                  accept="image/*"
                  onChange={handlePhotoSelect}
                  disabled={processingPhoto}
                  className="hidden"
                />
              </label>
            </div>
          </div>
        </section>

        {/* Card 2: Student Basic Information */}
        <section className="bg-white border border-slate-200 rounded-xl p-4 space-y-3.5">
          <h2 className="font-display text-sm font-semibold text-slate-900">
            2. Student Details
          </h2>

          <div>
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
              className="w-full min-h-[44px] px-3.5 py-2.5 text-base border border-slate-300 rounded-xl focus:outline-none focus:ring-2 focus:ring-slate-900"
            />
          </div>

          <div className="grid grid-cols-3 gap-2.5">
            <div>
              <label className="block text-xs font-medium text-slate-700 mb-1">
                Class <span className="text-rose-600">*</span>
              </label>
              <select
                value={className}
                onChange={(e) => setClassName(e.target.value as ClassKey)}
                className="w-full min-h-[44px] px-2.5 py-2.5 text-base border border-slate-300 rounded-xl bg-white focus:outline-none focus:ring-2 focus:ring-slate-900"
              >
                {CLASS_LIST.map((cls) => (
                  <option key={cls} value={cls}>
                    {cls}
                  </option>
                ))}
              </select>
            </div>

            <div>
              <label className="block text-xs font-medium text-slate-700 mb-1">Section</label>
              <input
                type="text"
                maxLength={BLUEPRINT_LIMITS.section}
                value={section}
                onChange={(e) => setSection(e.target.value)}
                placeholder="A"
                className="w-full min-h-[44px] px-3 py-2.5 text-base border border-slate-300 rounded-xl focus:outline-none focus:ring-2 focus:ring-slate-900"
              />
            </div>

            <div>
              <label className="block text-xs font-medium text-slate-700 mb-1">
                Roll No <span className="text-rose-600">*</span>
              </label>
              <input
                type="text"
                required
                inputMode="numeric"
                maxLength={BLUEPRINT_LIMITS.rollNo}
                value={rollNo}
                onChange={(e) => setRollNo(e.target.value)}
                placeholder="01"
                className="w-full min-h-[44px] px-3 py-2.5 text-base font-mono-tabular border border-slate-300 rounded-xl focus:outline-none focus:ring-2 focus:ring-slate-900"
              />
            </div>
          </div>

          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className="block text-xs font-medium text-slate-700 mb-1">Date of Birth</label>
              <input
                type="date"
                value={dob}
                onChange={(e) => setDob(e.target.value)}
                className="w-full min-h-[44px] px-3 py-2.5 text-base font-mono-tabular border border-slate-300 rounded-xl focus:outline-none focus:ring-2 focus:ring-slate-900"
              />
            </div>

            <div>
              <label className="block text-xs font-medium text-slate-700 mb-1">Gender</label>
              <select
                value={gender}
                onChange={(e) => setGender(e.target.value as GenderOption)}
                className="w-full min-h-[44px] px-3 py-2.5 text-base border border-slate-300 rounded-xl bg-white focus:outline-none focus:ring-2 focus:ring-slate-900"
              >
                <option value="Male">Male</option>
                <option value="Female">Female</option>
                <option value="Other">Other</option>
              </select>
            </div>
          </div>

          <div>
            <label className="block text-xs font-medium text-slate-700 mb-1">
              Mobile / Contact No.
            </label>
            <input
              type="tel"
              inputMode="tel"
              maxLength={BLUEPRINT_LIMITS.contactNo}
              value={contactNo}
              onChange={(e) => setContactNo(e.target.value)}
              placeholder="98XXXXXXXX"
              className="w-full min-h-[44px] px-3.5 py-2.5 text-base font-mono-tabular border border-slate-300 rounded-xl focus:outline-none focus:ring-2 focus:ring-slate-900"
            />
          </div>
        </section>

        {/* Card 3: Government & School IDs */}
        <section className="bg-white border border-slate-200 rounded-xl p-4 space-y-3.5">
          <h2 className="font-display text-sm font-semibold text-slate-900">
            3. Aadhaar, APAAR &amp; PEN Numbers
          </h2>

          <div>
            <label className="block text-xs font-medium text-slate-700 mb-1">
              Student Aadhaar Card No.
            </label>
            <input
              type="text"
              inputMode="numeric"
              maxLength={BLUEPRINT_LIMITS.aadharNo}
              value={aadharNo}
              onChange={(e) => setAadharNo(e.target.value)}
              placeholder="XXXX XXXX XXXX"
              className="w-full min-h-[44px] px-3.5 py-2.5 text-base font-mono-tabular border border-slate-300 rounded-xl focus:outline-none focus:ring-2 focus:ring-slate-900"
            />
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <div>
              <label className="block text-xs font-medium text-slate-700 mb-1">APAAR ID</label>
              <input
                type="text"
                inputMode="numeric"
                maxLength={BLUEPRINT_LIMITS.aparId}
                value={aparId}
                onChange={(e) => setAparId(e.target.value)}
                placeholder="12-digit APAAR ID"
                className="w-full min-h-[44px] px-3.5 py-2.5 text-base font-mono-tabular border border-slate-300 rounded-xl focus:outline-none focus:ring-2 focus:ring-slate-900"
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
                className="w-full min-h-[44px] px-3.5 py-2.5 text-base font-mono-tabular border border-slate-300 rounded-xl focus:outline-none focus:ring-2 focus:ring-slate-900"
              />
            </div>
          </div>
        </section>

        {/* Card 4: Parents & Residential Address */}
        <section className="bg-white border border-slate-200 rounded-xl p-4 space-y-3.5">
          <h2 className="font-display text-sm font-semibold text-slate-900">
            4. Parents &amp; Address
          </h2>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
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
                className="w-full min-h-[44px] px-3.5 py-2.5 text-base border border-slate-300 rounded-xl focus:outline-none focus:ring-2 focus:ring-slate-900"
              />
            </div>
            <div>
              <label className="block text-xs font-medium text-slate-700 mb-1">
                Father&apos;s Aadhaar No.
              </label>
              <input
                type="text"
                inputMode="numeric"
                maxLength={BLUEPRINT_LIMITS.aadharNo}
                value={fatherAadhar}
                onChange={(e) => setFatherAadhar(e.target.value)}
                placeholder="XXXX XXXX XXXX"
                className="w-full min-h-[44px] px-3.5 py-2.5 text-base font-mono-tabular border border-slate-300 rounded-xl focus:outline-none focus:ring-2 focus:ring-slate-900"
              />
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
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
                className="w-full min-h-[44px] px-3.5 py-2.5 text-base border border-slate-300 rounded-xl focus:outline-none focus:ring-2 focus:ring-slate-900"
              />
            </div>
            <div>
              <label className="block text-xs font-medium text-slate-700 mb-1">
                Mother&apos;s Aadhaar No.
              </label>
              <input
                type="text"
                inputMode="numeric"
                maxLength={BLUEPRINT_LIMITS.aadharNo}
                value={motherAadhar}
                onChange={(e) => setMotherAadhar(e.target.value)}
                placeholder="XXXX XXXX XXXX"
                className="w-full min-h-[44px] px-3.5 py-2.5 text-base font-mono-tabular border border-slate-300 rounded-xl focus:outline-none focus:ring-2 focus:ring-slate-900"
              />
            </div>
          </div>

          <div>
            <label className="block text-xs font-medium text-slate-700 mb-1">
              Full Residential Address
            </label>
            <textarea
              rows={2}
              maxLength={BLUEPRINT_LIMITS.address}
              value={address}
              onChange={(e) => setAddress(e.target.value)}
              placeholder="Village / Ward, Post, District, PIN"
              className="w-full px-3.5 py-2.5 text-base border border-slate-300 rounded-xl focus:outline-none focus:ring-2 focus:ring-slate-900"
            />
          </div>
        </section>

        {/* Sticky Bottom Submit CTA (h-12) */}
        <div className="fixed bottom-0 inset-x-0 bg-white/95 backdrop-blur border-t border-slate-200 p-3 z-20">
          <div className="max-w-lg mx-auto">
            <button
              type="submit"
              disabled={submitting || processingPhoto}
              className="w-full h-12 inline-flex items-center justify-center gap-2 px-5 bg-slate-950 text-white text-sm font-semibold rounded-xl hover:bg-slate-800 disabled:opacity-50 transition-colors"
            >
              <Send className="w-4 h-4" />
              {submitting ? 'Submitting to School...' : 'Submit Student Details'}
            </button>
          </div>
        </div>
      </form>
    </div>
  );
};
