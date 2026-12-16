import React, { useMemo, useState } from 'react';
import {
  Camera,
  Check,
  CheckCheck,
  Copy,
  ExternalLink,
  MessageCircle,
  Pause,
  Play,
  RefreshCw,
  Smartphone,
  Trash2,
  UserCheck,
  UserPlus,
} from 'lucide-react';
import { formatClassLabel } from '../config/curriculum';
import type { IntakeForm, IntakeSubmission, Student } from '../types/school';

interface MobileFormHubViewProps {
  intakeForm: IntakeForm | null;
  loadingForm: boolean;
  submissions: IntakeSubmission[];
  students: Student[];
  onToggleActive: (active: boolean) => Promise<void>;
  onRegenerateLink: () => Promise<void>;
  onApproveSubmission: (submission: IntakeSubmission, matchedStudent: Student | null) => Promise<void>;
  onApproveAllPending: (
    items: Array<{ submission: IntakeSubmission; matchedStudent: Student | null }>
  ) => Promise<void>;
  onDeleteSubmission: (submission: IntakeSubmission) => Promise<void>;
}

function normalizeRoll(roll: string): string {
  const clean = roll.trim().toLowerCase();
  const stripped = clean.replace(/^0+/, '');
  return stripped || clean;
}

export function findMatchingStudent(
  submission: IntakeSubmission,
  students: Student[]
): Student | null {
  const subPen = submission.penNo.trim().toLowerCase();
  if (subPen) {
    const byPen = students.find((s) => s.penNo.trim().toLowerCase() === subPen);
    if (byPen) return byPen;
  }
  const subRoll = normalizeRoll(submission.rollNo);
  if (!subRoll) return null;
  const byClassRoll = students.find(
    (s) => s.className === submission.className && normalizeRoll(s.rollNo) === subRoll
  );
  return byClassRoll || null;
}

function buildPublicShareUrl(formCode: string): string {
  const origin = window.location.origin.replace('://ais-dev-', '://ais-pre-');
  return `${origin}/?form=${encodeURIComponent(formCode)}`;
}

function formatSubmissionTime(ts: unknown): string {
  if (!ts) return 'Just now';
  try {
    if (typeof ts === 'object' && ts !== null && 'toDate' in ts) {
      const fn = (ts as { toDate?: () => Date }).toDate;
      if (typeof fn === 'function') {
        return fn.call(ts).toLocaleString(undefined, {
          day: '2-digit',
          month: 'short',
          hour: '2-digit',
          minute: '2-digit',
        });
      }
    }
  } catch {
    // ignore formatting errors
  }
  return 'Submitted';
}

export const MobileFormHubView: React.FC<MobileFormHubViewProps> = ({
  intakeForm,
  loadingForm,
  submissions,
  students,
  onToggleActive,
  onRegenerateLink,
  onApproveSubmission,
  onApproveAllPending,
  onDeleteSubmission,
}) => {
  const [copied, setCopied] = useState(false);
  const [filterStatus, setFilterStatus] = useState<'pending' | 'saved' | 'all'>('pending');
  const [busyId, setBusyId] = useState<string | null>(null);
  const [bulkSaving, setBulkSaving] = useState(false);
  const [toggling, setToggling] = useState(false);
  const [regenerating, setRegenerating] = useState(false);
  const [confirmRegen, setConfirmRegen] = useState(false);
  const [actionNotice, setActionNotice] = useState('');

  const shareUrl = intakeForm ? buildPublicShareUrl(intakeForm.formCode) : '';
  const localPreviewUrl = intakeForm
    ? `${window.location.origin}/?form=${encodeURIComponent(intakeForm.formCode)}`
    : '';

  const whatsappHref = shareUrl
    ? `https://wa.me/?text=${encodeURIComponent(
        `DR. RAJENDRA PRASAD GYANDEEP VIDYALAYA — Please fill student details and upload passport photo using this mobile form:\n${shareUrl}`
      )}`
    : '#';

  const enrichedSubmissions = useMemo(() => {
    return submissions.map((sub) => ({
      submission: sub,
      matchedStudent: findMatchingStudent(sub, students),
    }));
  }, [submissions, students]);

  const pendingItems = useMemo(
    () => enrichedSubmissions.filter((item) => item.submission.status === 'pending'),
    [enrichedSubmissions]
  );

  const savedItems = useMemo(
    () => enrichedSubmissions.filter((item) => item.submission.status === 'saved'),
    [enrichedSubmissions]
  );

  const visibleItems = useMemo(() => {
    if (filterStatus === 'pending') return pendingItems;
    if (filterStatus === 'saved') return savedItems;
    return enrichedSubmissions;
  }, [filterStatus, pendingItems, savedItems, enrichedSubmissions]);

  const handleCopyLink = async () => {
    if (!shareUrl) return;
    try {
      await navigator.clipboard.writeText(shareUrl);
      setCopied(true);
      setTimeout(() => setCopied(false), 2500);
    } catch {
      setActionNotice('Select and copy the link manually from the box above.');
    }
  };

  const handleApproveOne = async (
    submission: IntakeSubmission,
    matchedStudent: Student | null
  ) => {
    setBusyId(submission.id);
    setActionNotice('');
    try {
      await onApproveSubmission(submission, matchedStudent);
      setActionNotice(
        matchedStudent
          ? `Updated ${matchedStudent.name} (${formatClassLabel(submission.className)}, Roll #${submission.rollNo}) with mobile submission data.`
          : `Saved ${submission.name} (${formatClassLabel(submission.className)}, Roll #${submission.rollNo}) into Students Directory.`
      );
    } finally {
      setBusyId(null);
    }
  };

  const handleApproveAll = async () => {
    if (pendingItems.length === 0) return;
    setBulkSaving(true);
    setActionNotice('');
    try {
      await onApproveAllPending(pendingItems);
      setActionNotice(`Saved ${pendingItems.length} mobile submission(s) into Students Directory.`);
    } finally {
      setBulkSaving(false);
    }
  };

  const handleDeleteOne = async (submission: IntakeSubmission) => {
    setBusyId(submission.id);
    try {
      await onDeleteSubmission(submission);
    } finally {
      setBusyId(null);
    }
  };

  return (
    <div className="space-y-6">
      {/* Header & Shareable Link Card */}
      <div className="bg-white border border-slate-200 rounded-xl p-5 sm:p-6 space-y-5">
        <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-4">
          <div className="flex items-start gap-3.5">
            <div className="w-11 h-11 rounded-xl bg-slate-950 text-sky-400 flex items-center justify-center shrink-0">
              <Smartphone className="w-5 h-5" />
            </div>
            <div>
              <h2 className="font-display text-lg font-bold text-slate-950">
                Mobile Student Admission &amp; Photo Form
              </h2>
              <p className="text-xs text-slate-600 mt-0.5 max-w-2xl">
                Send this link to teachers, staff, or parents on WhatsApp. Any student details and
                passport photos submitted on mobile appear here live for 1-click saving.
              </p>
            </div>
          </div>

          {intakeForm && (
            <div className="flex flex-wrap items-center gap-2 shrink-0">
              <button
                type="button"
                disabled={toggling}
                onClick={async () => {
                  setToggling(true);
                  try {
                    await onToggleActive(!intakeForm.active);
                  } finally {
                    setToggling(false);
                  }
                }}
                className={`inline-flex items-center gap-1.5 px-3.5 py-2 text-xs font-semibold rounded-lg border transition-colors ${
                  intakeForm.active
                    ? 'bg-emerald-50 border-emerald-200 text-emerald-800 hover:bg-emerald-100'
                    : 'bg-amber-50 border-amber-200 text-amber-800 hover:bg-amber-100'
                }`}
              >
                {intakeForm.active ? <Pause className="w-3.5 h-3.5" /> : <Play className="w-3.5 h-3.5" />}
                {intakeForm.active ? 'Form Active (Click to Pause)' : 'Form Paused (Click to Open)'}
              </button>

              {!confirmRegen ? (
                <button
                  type="button"
                  onClick={() => setConfirmRegen(true)}
                  className="inline-flex items-center gap-1.5 px-3 py-2 text-xs font-medium text-slate-700 bg-white border border-slate-300 rounded-lg hover:bg-slate-50 transition-colors"
                >
                  <RefreshCw className="w-3.5 h-3.5" />
                  New Link
                </button>
              ) : (
                <div className="inline-flex items-center gap-1.5">
                  <button
                    type="button"
                    disabled={regenerating}
                    onClick={async () => {
                      setRegenerating(true);
                      try {
                        await onRegenerateLink();
                        setConfirmRegen(false);
                        setActionNotice('Generated a fresh mobile form link. Old link has been paused.');
                      } finally {
                        setRegenerating(false);
                      }
                    }}
                    className="px-3 py-2 text-xs font-semibold bg-rose-600 text-white rounded-lg hover:bg-rose-700"
                  >
                    {regenerating ? 'Generating...' : 'Confirm Reset Link'}
                  </button>
                  <button
                    type="button"
                    onClick={() => setConfirmRegen(false)}
                    className="px-2.5 py-2 text-xs font-medium text-slate-600 bg-slate-100 rounded-lg"
                  >
                    Cancel
                  </button>
                </div>
              )}
            </div>
          )}
        </div>

        {loadingForm || !intakeForm ? (
          <div className="p-4 bg-slate-50 border border-slate-200 rounded-lg text-xs text-slate-500">
            Generating your school mobile form link...
          </div>
        ) : (
          <div className="bg-slate-50 border border-slate-200 rounded-xl p-4 space-y-4">
            <div className="space-y-2">
              <div className="text-xs font-semibold text-slate-800">
                Public WhatsApp / Mobile Link (Requires Share / Publish in AI Studio):
              </div>
              <div className="flex flex-col md:flex-row gap-2.5">
                <input
                  type="text"
                  readOnly
                  value={shareUrl}
                  onFocus={(e) => e.currentTarget.select()}
                  className="flex-1 px-3.5 py-2.5 text-xs font-mono-tabular text-slate-900 bg-white border border-slate-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-slate-900"
                />
                <div className="flex flex-wrap items-center gap-2 shrink-0">
                  <button
                    type="button"
                    onClick={handleCopyLink}
                    className="inline-flex items-center gap-1.5 px-4 py-2.5 text-xs font-semibold text-white bg-slate-950 rounded-lg hover:bg-slate-800 transition-colors"
                  >
                    {copied ? <Check className="w-4 h-4 text-emerald-400" /> : <Copy className="w-4 h-4" />}
                    {copied ? 'Copied Public Link' : 'Copy Public Link'}
                  </button>

                  <a
                    href={whatsappHref}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="inline-flex items-center gap-1.5 px-4 py-2.5 text-xs font-semibold text-emerald-900 bg-emerald-100 border border-emerald-200 rounded-lg hover:bg-emerald-200/70 transition-colors"
                  >
                    <MessageCircle className="w-4 h-4" />
                    Share on WhatsApp
                  </a>
                </div>
              </div>
              {localPreviewUrl !== shareUrl && (
                <p className="text-xs text-amber-800 bg-amber-50 border border-amber-200 rounded-lg px-3 py-2">
                  Note: AI Studio ka Publish option paid cloud upgrade mangta hai. Free me WhatsApp
                  link chalane ke liye app ko GitHub/Export se <strong>Vercel</strong> ya{' '}
                  <strong>Netlify</strong> par free host karein, ya apne phone par testing ke liye
                  niche wala <strong>Direct Testing Link</strong> use karein.
                </p>
              )}
            </div>

            {localPreviewUrl !== shareUrl && (
              <div className="pt-3 border-t border-slate-200 space-y-1.5">
                <div className="text-xs font-medium text-slate-700">
                  Direct Testing Link (Works right now on your own signed-in phone/PC):
                </div>
                <div className="flex flex-col sm:flex-row gap-2">
                  <input
                    type="text"
                    readOnly
                    value={localPreviewUrl}
                    onFocus={(e) => e.currentTarget.select()}
                    className="flex-1 px-3 py-2 text-xs font-mono-tabular text-slate-700 bg-white border border-slate-300 rounded-lg focus:outline-none"
                  />
                  <a
                    href={localPreviewUrl}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="inline-flex items-center justify-center gap-1.5 px-3.5 py-2 text-xs font-medium text-slate-800 bg-white border border-slate-300 rounded-lg hover:bg-slate-100 transition-colors shrink-0"
                  >
                    <ExternalLink className="w-4 h-4" />
                    Open Form Now
                  </a>
                </div>
              </div>
            )}
          </div>
        )}
      </div>

      {actionNotice && (
        <div className="p-3.5 bg-emerald-50 border border-emerald-200 text-emerald-900 text-xs font-medium rounded-xl">
          {actionNotice}
        </div>
      )}

      {/* Live Incoming Submissions Table/Cards */}
      <div className="bg-white border border-slate-200 rounded-xl overflow-hidden">
        <div className="px-5 py-4 border-b border-slate-200 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
          <div>
            <h3 className="font-display text-base font-semibold text-slate-900">
              Live Mobile Submissions
            </h3>
            <p className="text-xs text-slate-500">
              New mobile entries stream here automatically · Approve to save into Students Directory
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            <div className="inline-flex items-center gap-1 p-1 bg-slate-100 rounded-lg">
              <button
                type="button"
                onClick={() => setFilterStatus('pending')}
                className={`px-3 py-1.5 text-xs font-medium rounded-md transition-colors ${
                  filterStatus === 'pending'
                    ? 'bg-white text-slate-900 shadow-sm'
                    : 'text-slate-600 hover:text-slate-900'
                }`}
              >
                Pending ({pendingItems.length})
              </button>
              <button
                type="button"
                onClick={() => setFilterStatus('saved')}
                className={`px-3 py-1.5 text-xs font-medium rounded-md transition-colors ${
                  filterStatus === 'saved'
                    ? 'bg-white text-slate-900 shadow-sm'
                    : 'text-slate-600 hover:text-slate-900'
                }`}
              >
                Saved ({savedItems.length})
              </button>
              <button
                type="button"
                onClick={() => setFilterStatus('all')}
                className={`px-3 py-1.5 text-xs font-medium rounded-md transition-colors ${
                  filterStatus === 'all'
                    ? 'bg-white text-slate-900 shadow-sm'
                    : 'text-slate-600 hover:text-slate-900'
                }`}
              >
                All ({enrichedSubmissions.length})
              </button>
            </div>

            {pendingItems.length > 0 && (
              <button
                type="button"
                disabled={bulkSaving}
                onClick={handleApproveAll}
                className="inline-flex items-center gap-1.5 px-4 py-2 text-xs font-semibold text-white bg-emerald-700 rounded-lg hover:bg-emerald-800 disabled:opacity-50 transition-colors"
              >
                <CheckCheck className="w-4 h-4" />
                {bulkSaving ? 'Saving All...' : `Approve & Save All (${pendingItems.length})`}
              </button>
            )}
          </div>
        </div>

        {visibleItems.length === 0 ? (
          <div className="p-12 text-center">
            <Smartphone className="w-10 h-10 text-slate-300 mx-auto mb-3" />
            <h4 className="font-display text-base font-semibold text-slate-900">
              {filterStatus === 'pending'
                ? 'No Pending Mobile Submissions'
                : 'No Submissions Found'}
            </h4>
            <p className="text-xs text-slate-500 mt-1 max-w-md mx-auto">
              Copy and share the mobile form link above on WhatsApp. As soon as someone submits student
              details or a photo from their phone, it will appear right here.
            </p>
          </div>
        ) : (
          <div className="divide-y divide-slate-200">
            {visibleItems.map(({ submission, matchedStudent }) => {
              const isBusy = busyId === submission.id || bulkSaving;
              const isSaved = submission.status === 'saved';

              return (
                <div
                  key={submission.id}
                  className="p-4 sm:p-5 flex flex-col lg:flex-row lg:items-start justify-between gap-4 hover:bg-slate-50/60 transition-colors"
                >
                  <div className="flex items-start gap-4 min-w-0 flex-1">
                    <div className="w-20 h-24 rounded-lg border border-slate-200 bg-slate-100 overflow-hidden shrink-0 flex items-center justify-center">
                      {submission.photoDataUrl ? (
                        <img
                          src={submission.photoDataUrl}
                          alt={submission.name}
                          className="w-full h-full object-cover"
                          referrerPolicy="no-referrer"
                        />
                      ) : (
                        <Camera className="w-5 h-5 text-slate-300" />
                      )}
                    </div>

                    <div className="min-w-0 flex-1 space-y-1.5">
                      <div className="flex flex-wrap items-center gap-x-3 gap-y-1">
                        <h4 className="font-display text-base font-bold text-slate-950">
                          {submission.name}
                        </h4>
                        <span className="text-xs font-mono-tabular font-semibold text-slate-700">
                          {formatClassLabel(submission.className)}
                          {submission.section ? ` (${submission.section})` : ''} · Roll #{submission.rollNo}
                        </span>
                        <span className="text-xs text-slate-500">
                          {formatSubmissionTime(submission.createdAt)}
                        </span>
                      </div>

                      <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-3 gap-x-5 gap-y-1 text-xs text-slate-600">
                        <div>
                          DOB: <span className="font-mono-tabular text-slate-900">{submission.dob || '-'}</span>{' '}
                          · {submission.gender || '-'}
                        </div>
                        <div>
                          Contact:{' '}
                          <span className="font-mono-tabular text-slate-900">
                            {submission.contactNo || '-'}
                          </span>
                        </div>
                        <div>
                          Aadhaar:{' '}
                          <span className="font-mono-tabular text-slate-900">
                            {submission.aadharNo || '-'}
                          </span>
                        </div>
                        <div>
                          APAAR:{' '}
                          <span className="font-mono-tabular text-slate-900">
                            {submission.aparId || '-'}
                          </span>
                        </div>
                        <div>
                          PEN:{' '}
                          <span className="font-mono-tabular text-slate-900">
                            {submission.penNo || '-'}
                          </span>
                        </div>
                        <div>
                          Father:{' '}
                          <span className="text-slate-900">
                            {submission.fatherName || '-'}
                            {submission.fatherAadhar ? ` (${submission.fatherAadhar})` : ''}
                          </span>
                        </div>
                        <div>
                          Mother:{' '}
                          <span className="text-slate-900">
                            {submission.motherName || '-'}
                            {submission.motherAadhar ? ` (${submission.motherAadhar})` : ''}
                          </span>
                        </div>
                        <div className="sm:col-span-2 truncate" title={submission.address}>
                          Address: <span className="text-slate-900">{submission.address || '-'}</span>
                        </div>
                      </div>

                      {!isSaved && matchedStudent && (
                        <div className="text-xs font-medium text-sky-800 pt-1">
                          Matches existing record: {matchedStudent.name} (Roll #{matchedStudent.rollNo}) —
                          approving updates details &amp; photo without duplicating.
                        </div>
                      )}
                      {isSaved && (
                        <div className="text-xs font-medium text-emerald-700 pt-1">
                          Saved to Students Directory
                        </div>
                      )}
                    </div>
                  </div>

                  <div className="flex flex-wrap items-center gap-2 shrink-0">
                    {!isSaved && (
                      <button
                        type="button"
                        disabled={isBusy}
                        onClick={() => handleApproveOne(submission, matchedStudent)}
                        className="inline-flex items-center gap-1.5 px-4 py-2 text-xs font-semibold text-white bg-slate-950 rounded-lg hover:bg-slate-800 disabled:opacity-50 transition-colors"
                      >
                        {matchedStudent ? (
                          <UserCheck className="w-4 h-4 text-sky-400" />
                        ) : (
                          <UserPlus className="w-4 h-4 text-emerald-400" />
                        )}
                        {busyId === submission.id
                          ? 'Saving...'
                          : matchedStudent
                          ? 'Update Existing Student'
                          : 'Add New Student'}
                      </button>
                    )}

                    <button
                      type="button"
                      disabled={isBusy}
                      onClick={() => handleDeleteOne(submission)}
                      title="Delete submission"
                      className="inline-flex items-center gap-1 px-3 py-2 text-xs font-medium text-rose-700 bg-white border border-slate-200 rounded-lg hover:bg-rose-50 disabled:opacity-50 transition-colors"
                    >
                      <Trash2 className="w-3.5 h-3.5" />
                      Remove
                    </button>
                  </div>
                </div>
              );
            })}
          </div>
        )}
      </div>
    </div>
  );
};
