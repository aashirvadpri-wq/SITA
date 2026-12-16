import {
  collection,
  deleteDoc,
  doc,
  getDoc,
  getDocs,
  limit,
  onSnapshot,
  query,
  serverTimestamp,
  setDoc,
  updateDoc,
  where,
  writeBatch,
  type Unsubscribe,
} from 'firebase/firestore';
import { db, handleFirestoreError, OperationType } from '../firebase';
import { FIXED_2026_27_EXAMS, sortExamsChronologically } from '../config/curriculum';
import {
  BLUEPRINT_LIMITS,
  type ClassConfig,
  type ClassKey,
  type Exam,
  type IntakeForm,
  type IntakeSubmission,
  type Marksheet,
  type SchoolProfile,
  type Student,
  type SubjectMarkBreakdown,
} from '../types/school';

function clamp(val: string | undefined | null, maxLen: number): string {
  return (val ?? '').trim().slice(0, maxLen);
}

export function makeSafeId(prefix: string): string {
  const rand = Math.random().toString(36).slice(2, 8);
  const ts = Date.now().toString(36);
  return `${prefix}_${ts}_${rand}`.replace(/[^a-zA-Z0-9_-]/g, '');
}

export async function ensureSchoolProfile(uid: string): Promise<SchoolProfile> {
  const path = `schoolProfiles/${uid}`;
  try {
    const profileRef = doc(db, 'schoolProfiles', uid);
    const snap = await getDoc(profileRef);
    if (snap.exists()) {
      return snap.data() as SchoolProfile;
    }

    const defaultProfile: SchoolProfile = {
      ownerId: uid,
      schoolName: 'DR. RAJENDRA PRASAD GYANDEEP VIDYALAYA',
      schoolTagline: 'Excellence in Holistic Education · Nursery to Class X',
      schoolAddress: '',
      schoolContact: '',
      principalName: 'SHYAMA NAND SINGH',
      examControllerName: 'Examination Controller',
      currentSession: '2026-27',
      logoDataUrl: '',
      principalSigDataUrl: '',
      examControllerSigDataUrl: '',
      createdAt: serverTimestamp(),
      updatedAt: serverTimestamp(),
    };

    const defaultExamId = 'annual_2026_27';
    const examRef = doc(db, 'schoolProfiles', uid, 'exams', defaultExamId);
    const defaultExam = {
      ownerId: uid,
      examName: 'Annual Examination 2026-27',
      session: '2026-27',
      examType: 'Annual',
      startDate: '2027-03-01',
      endDate: '2027-03-15',
      instructions:
        '1. Students must carry this Admit Card to the examination hall daily.\n2. Report 15 minutes before the scheduled exam timing.\n3. Electronic gadgets and calculators are strictly prohibited.',
      timetableNote: 'Reporting Time: 08:45 AM | Exam Timing: 09:00 AM to 12:00 PM',
      createdAt: serverTimestamp(),
      updatedAt: serverTimestamp(),
    };

    const batch = writeBatch(db);
    batch.set(profileRef, defaultProfile);
    batch.set(examRef, defaultExam);
    await batch.commit();

    const freshSnap = await getDoc(profileRef);
    return (freshSnap.data() as SchoolProfile) ?? defaultProfile;
  } catch (error) {
    handleFirestoreError(error, OperationType.WRITE, path);
  }
}

export async function updateSchoolProfile(
  uid: string,
  updates: Partial<Omit<SchoolProfile, 'ownerId' | 'createdAt' | 'updatedAt'>>
): Promise<void> {
  const path = `schoolProfiles/${uid}`;
  try {
    const profileRef = doc(db, 'schoolProfiles', uid);
    const payload: Record<string, unknown> = {
      updatedAt: serverTimestamp(),
    };
    if (updates.schoolName !== undefined) {
      payload.schoolName = clamp(updates.schoolName, BLUEPRINT_LIMITS.schoolName) || 'DR. RAJENDRA PRASAD GYANDEEP VIDYALAYA';
    }
    if (updates.schoolTagline !== undefined) {
      payload.schoolTagline = clamp(updates.schoolTagline, BLUEPRINT_LIMITS.schoolTagline);
    }
    if (updates.schoolAddress !== undefined) {
      payload.schoolAddress = clamp(updates.schoolAddress, BLUEPRINT_LIMITS.schoolAddress);
    }
    if (updates.schoolContact !== undefined) {
      payload.schoolContact = clamp(updates.schoolContact, BLUEPRINT_LIMITS.schoolContact);
    }
    if (updates.principalName !== undefined) {
      payload.principalName = clamp(updates.principalName, BLUEPRINT_LIMITS.principalName) || 'SHYAMA NAND SINGH';
    }
    if (updates.examControllerName !== undefined) {
      payload.examControllerName = clamp(updates.examControllerName, BLUEPRINT_LIMITS.examControllerName);
    }
    if (updates.currentSession !== undefined) {
      payload.currentSession = clamp(updates.currentSession, BLUEPRINT_LIMITS.currentSession);
    }
    if (updates.logoDataUrl !== undefined) {
      payload.logoDataUrl = updates.logoDataUrl.slice(0, BLUEPRINT_LIMITS.assetDataUrl);
    }
    if (updates.principalSigDataUrl !== undefined) {
      payload.principalSigDataUrl = updates.principalSigDataUrl.slice(0, BLUEPRINT_LIMITS.assetDataUrl);
    }
    if (updates.examControllerSigDataUrl !== undefined) {
      payload.examControllerSigDataUrl = updates.examControllerSigDataUrl.slice(0, BLUEPRINT_LIMITS.assetDataUrl);
    }

    await updateDoc(profileRef, payload);
  } catch (error) {
    handleFirestoreError(error, OperationType.UPDATE, path);
  }
}

export async function fetchClassConfigs(uid: string): Promise<Record<string, ClassConfig>> {
  const path = `schoolProfiles/${uid}/classConfigs`;
  try {
    const q = query(
      collection(db, 'schoolProfiles', uid, 'classConfigs'),
      where('ownerId', '==', uid),
      limit(20)
    );
    const snap = await getDocs(q);
    const result: Record<string, ClassConfig> = {};
    snap.forEach((d) => {
      const data = d.data() as ClassConfig;
      result[d.id] = data;
    });
    return result;
  } catch (error) {
    handleFirestoreError(error, OperationType.LIST, path);
  }
}

export async function saveClassConfig(
  uid: string,
  classKey: ClassKey,
  classTeacherName: string,
  classTeacherSigDataUrl: string
): Promise<void> {
  const path = `schoolProfiles/${uid}/classConfigs/${classKey}`;
  try {
    const ref = doc(db, 'schoolProfiles', uid, 'classConfigs', classKey);
    const existing = await getDoc(ref);
    if (existing.exists()) {
      await updateDoc(ref, {
        classTeacherName: clamp(classTeacherName, BLUEPRINT_LIMITS.classTeacherName),
        classTeacherSigDataUrl: classTeacherSigDataUrl.slice(0, BLUEPRINT_LIMITS.assetDataUrl),
        updatedAt: serverTimestamp(),
      });
    } else {
      await setDoc(ref, {
        ownerId: uid,
        classKey,
        classTeacherName: clamp(classTeacherName, BLUEPRINT_LIMITS.classTeacherName),
        classTeacherSigDataUrl: classTeacherSigDataUrl.slice(0, BLUEPRINT_LIMITS.assetDataUrl),
        updatedAt: serverTimestamp(),
      });
    }
  } catch (error) {
    handleFirestoreError(error, OperationType.WRITE, path);
  }
}

export async function fetchStudents(uid: string): Promise<Student[]> {
  const path = `schoolProfiles/${uid}/students`;
  try {
    const q = query(
      collection(db, 'schoolProfiles', uid, 'students'),
      where('ownerId', '==', uid),
      limit(500)
    );
    const snap = await getDocs(q);
    return snap.docs
      .map((d) => ({ ...(d.data() as Omit<Student, 'id'>), id: d.id }))
      .sort((a, b) => a.name.localeCompare(b.name));
  } catch (error) {
    handleFirestoreError(error, OperationType.LIST, path);
  }
}

export async function fetchStudentPhotos(uid: string): Promise<Record<string, string>> {
  const path = `schoolProfiles/${uid}/studentPhotos`;
  try {
    const q = query(
      collection(db, 'schoolProfiles', uid, 'studentPhotos'),
      where('ownerId', '==', uid),
      limit(500)
    );
    const snap = await getDocs(q);
    const map: Record<string, string> = {};
    snap.forEach((d) => {
      const data = d.data() as { photoDataUrl?: string };
      if (data.photoDataUrl) {
        map[d.id] = data.photoDataUrl;
      }
    });
    return map;
  } catch (error) {
    handleFirestoreError(error, OperationType.LIST, path);
  }
}

export async function saveStudent(
  uid: string,
  studentData: Omit<Student, 'id' | 'ownerId' | 'createdAt' | 'updatedAt' | 'hasPhoto'>,
  existingId?: string,
  photoDataUrl?: string | null
): Promise<string> {
  const studentId = existingId || makeSafeId('stu');
  const path = `schoolProfiles/${uid}/students/${studentId}`;
  try {
    const studentRef = doc(db, 'schoolProfiles', uid, 'students', studentId);
    const hasNewPhoto = photoDataUrl !== undefined && photoDataUrl !== null && photoDataUrl.length > 0;

    if (existingId) {
      const snap = await getDoc(studentRef);
      const prevHasPhoto = snap.exists() ? Boolean((snap.data() as Student).hasPhoto) : false;
      const nextHasPhoto = photoDataUrl === '' ? false : hasNewPhoto ? true : prevHasPhoto;

      const batch = writeBatch(db);
      batch.update(studentRef, {
        name: clamp(studentData.name, BLUEPRINT_LIMITS.studentName),
        className: studentData.className,
        section: clamp(studentData.section, BLUEPRINT_LIMITS.section),
        rollNo: clamp(studentData.rollNo, BLUEPRINT_LIMITS.rollNo),
        dob: clamp(studentData.dob, BLUEPRINT_LIMITS.dob),
        gender: studentData.gender,
        aparId: clamp(studentData.aparId, BLUEPRINT_LIMITS.aparId),
        aadharNo: clamp(studentData.aadharNo, BLUEPRINT_LIMITS.aadharNo),
        penNo: clamp(studentData.penNo, BLUEPRINT_LIMITS.penNo),
        fatherName: clamp(studentData.fatherName, BLUEPRINT_LIMITS.parentName),
        fatherAadhar: clamp(studentData.fatherAadhar, BLUEPRINT_LIMITS.aadharNo),
        motherName: clamp(studentData.motherName, BLUEPRINT_LIMITS.parentName),
        motherAadhar: clamp(studentData.motherAadhar, BLUEPRINT_LIMITS.aadharNo),
        address: clamp(studentData.address, BLUEPRINT_LIMITS.address),
        contactNo: clamp(studentData.contactNo, BLUEPRINT_LIMITS.contactNo),
        session: clamp(studentData.session, BLUEPRINT_LIMITS.currentSession),
        hasPhoto: nextHasPhoto,
        updatedAt: serverTimestamp(),
      });

      if (photoDataUrl !== undefined && photoDataUrl !== null) {
        const photoRef = doc(db, 'schoolProfiles', uid, 'studentPhotos', studentId);
        if (photoDataUrl === '') {
          batch.delete(photoRef);
        } else {
          batch.set(photoRef, {
            ownerId: uid,
            studentId,
            photoDataUrl: photoDataUrl.slice(0, BLUEPRINT_LIMITS.photoDataUrl),
            updatedAt: serverTimestamp(),
          });
        }
      }

      await batch.commit();
      return studentId;
    }

    const batch = writeBatch(db);
    batch.set(studentRef, {
      ownerId: uid,
      name: clamp(studentData.name, BLUEPRINT_LIMITS.studentName),
      className: studentData.className,
      section: clamp(studentData.section, BLUEPRINT_LIMITS.section),
      rollNo: clamp(studentData.rollNo, BLUEPRINT_LIMITS.rollNo),
      dob: clamp(studentData.dob, BLUEPRINT_LIMITS.dob),
      gender: studentData.gender,
      aparId: clamp(studentData.aparId, BLUEPRINT_LIMITS.aparId),
      aadharNo: clamp(studentData.aadharNo, BLUEPRINT_LIMITS.aadharNo),
      penNo: clamp(studentData.penNo, BLUEPRINT_LIMITS.penNo),
      fatherName: clamp(studentData.fatherName, BLUEPRINT_LIMITS.parentName),
      fatherAadhar: clamp(studentData.fatherAadhar, BLUEPRINT_LIMITS.aadharNo),
      motherName: clamp(studentData.motherName, BLUEPRINT_LIMITS.parentName),
      motherAadhar: clamp(studentData.motherAadhar, BLUEPRINT_LIMITS.aadharNo),
      address: clamp(studentData.address, BLUEPRINT_LIMITS.address),
      contactNo: clamp(studentData.contactNo, BLUEPRINT_LIMITS.contactNo),
      session: clamp(studentData.session, BLUEPRINT_LIMITS.currentSession),
      hasPhoto: hasNewPhoto,
      createdAt: serverTimestamp(),
      updatedAt: serverTimestamp(),
    });

    if (hasNewPhoto && photoDataUrl) {
      const photoRef = doc(db, 'schoolProfiles', uid, 'studentPhotos', studentId);
      batch.set(photoRef, {
        ownerId: uid,
        studentId,
        photoDataUrl: photoDataUrl.slice(0, BLUEPRINT_LIMITS.photoDataUrl),
        updatedAt: serverTimestamp(),
      });
    }

    await batch.commit();
    return studentId;
  } catch (error) {
    handleFirestoreError(error, existingId ? OperationType.UPDATE : OperationType.CREATE, path);
  }
}

export async function deleteStudentPermanently(
  uid: string,
  studentId: string,
  relatedMarksheets: Marksheet[]
): Promise<void> {
  const path = `schoolProfiles/${uid}/students/${studentId}`;
  try {
    const batch = writeBatch(db);
    batch.delete(doc(db, 'schoolProfiles', uid, 'students', studentId));
    batch.delete(doc(db, 'schoolProfiles', uid, 'studentPhotos', studentId));
    for (const ms of relatedMarksheets) {
      if (ms.studentId === studentId) {
        batch.delete(doc(db, 'schoolProfiles', uid, 'marksheets', ms.id));
      }
    }
    await batch.commit();
  } catch (error) {
    handleFirestoreError(error, OperationType.DELETE, path);
  }
}

export async function batchImportStudents(
  uid: string,
  entries: Array<{
    id: string;
    data: Omit<Student, 'id' | 'ownerId' | 'createdAt' | 'updatedAt' | 'hasPhoto'>;
  }>,
  existingIds: Set<string>
): Promise<{ added: number; skipped: number }> {
  const toCreate = entries.filter((entry) => !existingIds.has(entry.id));
  const skipped = entries.length - toCreate.length;
  if (toCreate.length === 0) {
    return { added: 0, skipped };
  }

  const chunkSize = 200;
  for (let i = 0; i < toCreate.length; i += chunkSize) {
    const chunk = toCreate.slice(i, i + chunkSize);
    const path = `schoolProfiles/${uid}/students`;
    try {
      const batch = writeBatch(db);
      for (const item of chunk) {
        const ref = doc(db, 'schoolProfiles', uid, 'students', item.id);
        batch.set(ref, {
          ownerId: uid,
          name: clamp(item.data.name, BLUEPRINT_LIMITS.studentName),
          className: item.data.className,
          section: clamp(item.data.section, BLUEPRINT_LIMITS.section),
          rollNo: clamp(item.data.rollNo, BLUEPRINT_LIMITS.rollNo),
          dob: clamp(item.data.dob, BLUEPRINT_LIMITS.dob),
          gender: item.data.gender,
          aparId: clamp(item.data.aparId, BLUEPRINT_LIMITS.aparId),
          aadharNo: clamp(item.data.aadharNo, BLUEPRINT_LIMITS.aadharNo),
          penNo: clamp(item.data.penNo, BLUEPRINT_LIMITS.penNo),
          fatherName: clamp(item.data.fatherName, BLUEPRINT_LIMITS.parentName),
          fatherAadhar: clamp(item.data.fatherAadhar, BLUEPRINT_LIMITS.aadharNo),
          motherName: clamp(item.data.motherName, BLUEPRINT_LIMITS.parentName),
          motherAadhar: clamp(item.data.motherAadhar, BLUEPRINT_LIMITS.aadharNo),
          address: clamp(item.data.address, BLUEPRINT_LIMITS.address),
          contactNo: clamp(item.data.contactNo, BLUEPRINT_LIMITS.contactNo),
          session: clamp(item.data.session, BLUEPRINT_LIMITS.currentSession),
          hasPhoto: false,
          createdAt: serverTimestamp(),
          updatedAt: serverTimestamp(),
        });
      }
      await batch.commit();
    } catch (error) {
      handleFirestoreError(error, OperationType.CREATE, path);
    }
  }

  return { added: toCreate.length, skipped };
}

export async function fetchExams(uid: string): Promise<Exam[]> {
  const path = `schoolProfiles/${uid}/exams`;
  try {
    const q = query(
      collection(db, 'schoolProfiles', uid, 'exams'),
      where('ownerId', '==', uid),
      limit(50)
    );
    const snap = await getDocs(q);
    const list = snap.docs.map((d) => ({ ...(d.data() as Omit<Exam, 'id'>), id: d.id }));
    return sortExamsChronologically(list);
  } catch (error) {
    handleFirestoreError(error, OperationType.LIST, path);
  }
}

const FIXED_EXAM_IDS = new Set(FIXED_2026_27_EXAMS.map((e) => e.id));

function mapDuplicateExamTarget(exam: Exam): string | null {
  const n = exam.examName.trim().toLowerCase();
  if (/2nd\s*terminal|second\s*terminal/.test(n)) return 'term2_2026_27';
  if (/1st\s*terminal|first\s*terminal/.test(n)) return 'term1_2026_27';
  if (/unit\s*test\s*1\b/.test(n)) return 'ut1_2026_27';
  if (/unit\s*test\s*2\b/.test(n)) return 'ut2_2026_27';
  if (/unit\s*test\s*3\b/.test(n)) return 'ut3_2026_27';
  if (/^annual\s*exam/.test(n)) return 'annual_2026_27';
  return null;
}

export async function ensureFixedExams(
  uid: string,
  existingExams: Exam[],
  existingMarksheets: Marksheet[] = []
): Promise<{ exams: Exam[]; marksheetsChanged: boolean }> {
  const existingIds = new Set(existingExams.map((e) => e.id));
  const missing = FIXED_2026_27_EXAMS.filter((fe) => !existingIds.has(fe.id));

  const duplicates = existingExams.filter(
    (e) => !FIXED_EXAM_IDS.has(e.id) && mapDuplicateExamTarget(e) !== null
  );

  if (missing.length === 0 && duplicates.length === 0) {
    return { exams: sortExamsChronologically(existingExams), marksheetsChanged: false };
  }

  const path = `schoolProfiles/${uid}/exams`;
  let marksheetsChanged = false;
  try {
    const batch = writeBatch(db);
    for (const fe of missing) {
      const ref = doc(db, 'schoolProfiles', uid, 'exams', fe.id);
      batch.set(ref, {
        ownerId: uid,
        examName: fe.examName,
        session: fe.session,
        examType: fe.examType,
        startDate: fe.startDate,
        endDate: fe.endDate,
        instructions:
          '1. Students must carry this Admit Card to the examination hall daily.\n2. Report 15 minutes before the scheduled exam timing.\n3. Electronic gadgets and calculators are strictly prohibited.',
        timetableNote: 'Reporting Time: 08:45 AM | Exam Timing: 09:00 AM to 12:00 PM',
        createdAt: serverTimestamp(),
        updatedAt: serverTimestamp(),
      });
    }

    const existingMsIds = new Set(existingMarksheets.map((m) => m.id));
    for (const dup of duplicates) {
      const targetExamId = mapDuplicateExamTarget(dup);
      const targetSeed = FIXED_2026_27_EXAMS.find((fe) => fe.id === targetExamId);
      const dupMarksheets = existingMarksheets.filter((m) => m.examId === dup.id);
      for (const ms of dupMarksheets) {
        if (targetExamId && targetSeed) {
          const newMsId = `${targetExamId}__${ms.studentId}`;
          if (!existingMsIds.has(newMsId)) {
            const newRef = doc(db, 'schoolProfiles', uid, 'marksheets', newMsId);
            batch.set(newRef, {
              ownerId: uid,
              studentId: ms.studentId,
              examId: targetExamId,
              examName: targetSeed.examName,
              session: ms.session || targetSeed.session,
              className: ms.className,
              subjectMarks: ms.subjectMarks || {},
              gradeMarks: ms.gradeMarks || {},
              totalObtained: ms.totalObtained ?? 0,
              totalMax: ms.totalMax ?? 0,
              percentage: ms.percentage ?? 0,
              overallGrade: ms.overallGrade || 'E',
              resultStatus: ms.resultStatus || 'PASS',
              attendanceDays: ms.attendanceDays || '',
              totalWorkingDays: ms.totalWorkingDays || '',
              remark: ms.remark || '',
              issueDate: ms.issueDate || '',
              createdAt: serverTimestamp(),
              updatedAt: serverTimestamp(),
            });
            existingMsIds.add(newMsId);
          }
        }
        batch.delete(doc(db, 'schoolProfiles', uid, 'marksheets', ms.id));
        marksheetsChanged = true;
      }
      batch.delete(doc(db, 'schoolProfiles', uid, 'exams', dup.id));
    }

    await batch.commit();
    const freshExams = await fetchExams(uid);
    return { exams: freshExams, marksheetsChanged };
  } catch (error) {
    handleFirestoreError(error, OperationType.WRITE, path);
  }
}

export async function saveExam(
  uid: string,
  examData: Omit<Exam, 'id' | 'ownerId' | 'createdAt' | 'updatedAt'>,
  existingId?: string
): Promise<string> {
  const examId = existingId || makeSafeId('exm');
  const path = `schoolProfiles/${uid}/exams/${examId}`;
  try {
    const ref = doc(db, 'schoolProfiles', uid, 'exams', examId);
    if (existingId) {
      await updateDoc(ref, {
        examName: clamp(examData.examName, BLUEPRINT_LIMITS.examName),
        session: clamp(examData.session, BLUEPRINT_LIMITS.currentSession),
        examType: examData.examType,
        startDate: clamp(examData.startDate, BLUEPRINT_LIMITS.dob),
        endDate: clamp(examData.endDate, BLUEPRINT_LIMITS.dob),
        instructions: clamp(examData.instructions, BLUEPRINT_LIMITS.instructions),
        timetableNote: clamp(examData.timetableNote, BLUEPRINT_LIMITS.timetableNote),
        updatedAt: serverTimestamp(),
      });
    } else {
      await setDoc(ref, {
        ownerId: uid,
        examName: clamp(examData.examName, BLUEPRINT_LIMITS.examName),
        session: clamp(examData.session, BLUEPRINT_LIMITS.currentSession),
        examType: examData.examType,
        startDate: clamp(examData.startDate, BLUEPRINT_LIMITS.dob),
        endDate: clamp(examData.endDate, BLUEPRINT_LIMITS.dob),
        instructions: clamp(examData.instructions, BLUEPRINT_LIMITS.instructions),
        timetableNote: clamp(examData.timetableNote, BLUEPRINT_LIMITS.timetableNote),
        createdAt: serverTimestamp(),
        updatedAt: serverTimestamp(),
      });
    }
    return examId;
  } catch (error) {
    handleFirestoreError(error, existingId ? OperationType.UPDATE : OperationType.CREATE, path);
  }
}

export async function deleteExam(uid: string, examId: string): Promise<void> {
  const path = `schoolProfiles/${uid}/exams/${examId}`;
  try {
    await deleteDoc(doc(db, 'schoolProfiles', uid, 'exams', examId));
  } catch (error) {
    handleFirestoreError(error, OperationType.DELETE, path);
  }
}

export async function fetchMarksheets(uid: string): Promise<Marksheet[]> {
  const path = `schoolProfiles/${uid}/marksheets`;
  try {
    const q = query(
      collection(db, 'schoolProfiles', uid, 'marksheets'),
      where('ownerId', '==', uid),
      limit(1000)
    );
    const snap = await getDocs(q);
    return snap.docs.map((d) => ({ ...(d.data() as Omit<Marksheet, 'id'>), id: d.id }));
  } catch (error) {
    handleFirestoreError(error, OperationType.LIST, path);
  }
}

export async function saveMarksheet(
  uid: string,
  data: Omit<Marksheet, 'id' | 'ownerId' | 'createdAt' | 'updatedAt'>
): Promise<string> {
  const marksheetId = `${data.examId}__${data.studentId}`;
  const path = `schoolProfiles/${uid}/marksheets/${marksheetId}`;
  try {
    const ref = doc(db, 'schoolProfiles', uid, 'marksheets', marksheetId);
    const existing = await getDoc(ref);

    const cleanSubjectMarks: Record<string, SubjectMarkBreakdown> = {};
    for (const [key, val] of Object.entries(data.subjectMarks || {})) {
      if (!val) continue;
      cleanSubjectMarks[key] = {
        viva: Number.isFinite(Number(val.viva)) ? Number(val.viva) : 0,
        written: Number.isFinite(Number(val.written)) ? Number(val.written) : 0,
        unitTest: Number.isFinite(Number(val.unitTest)) ? Number(val.unitTest) : 0,
      };
    }

    const cleanGradeMarks: Record<string, string> = {};
    for (const [key, val] of Object.entries(data.gradeMarks || {})) {
      cleanGradeMarks[key] = String(val ?? '');
    }

    const payload = {
      examName: clamp(data.examName, BLUEPRINT_LIMITS.examName) || 'Examination',
      session: clamp(data.session, BLUEPRINT_LIMITS.currentSession) || '2026-27',
      className: data.className,
      subjectMarks: cleanSubjectMarks,
      gradeMarks: cleanGradeMarks,
      totalObtained: Number.isFinite(Number(data.totalObtained)) ? Number(data.totalObtained) : 0,
      totalMax: Number.isFinite(Number(data.totalMax)) ? Number(data.totalMax) : 0,
      percentage: Number.isFinite(Number(data.percentage)) ? Number(data.percentage) : 0,
      overallGrade: clamp(data.overallGrade, 10) || 'E',
      resultStatus: data.resultStatus,
      attendanceDays: clamp(data.attendanceDays, BLUEPRINT_LIMITS.attendance),
      totalWorkingDays: clamp(data.totalWorkingDays, BLUEPRINT_LIMITS.attendance),
      remark: clamp(data.remark, BLUEPRINT_LIMITS.remark),
      issueDate: clamp(data.issueDate, BLUEPRINT_LIMITS.issueDate),
      updatedAt: serverTimestamp(),
    };

    if (existing.exists()) {
      await updateDoc(ref, payload);
    } else {
      await setDoc(ref, {
        ...payload,
        ownerId: uid,
        studentId: data.studentId,
        examId: data.examId,
        createdAt: serverTimestamp(),
      });
    }
    return marksheetId;
  } catch (error) {
    handleFirestoreError(error, OperationType.WRITE, path);
  }
}

function makeFormCode(): string {
  const randA = Math.random().toString(36).slice(2, 8);
  const randB = Math.random().toString(36).slice(2, 8);
  const ts = Date.now().toString(36);
  return `rpgd_${ts}_${randA}${randB}`.replace(/[^a-zA-Z0-9_-]/g, '').slice(0, 48);
}

function timestampToMillis(ts: unknown): number {
  if (!ts) return 0;
  if (typeof ts === 'number') return ts;
  if (typeof ts === 'object' && ts !== null && 'toMillis' in ts) {
    const fn = (ts as { toMillis?: () => number }).toMillis;
    if (typeof fn === 'function') return fn.call(ts);
  }
  return 0;
}

export async function ensureIntakeForm(
  uid: string,
  schoolName: string,
  currentSession: string
): Promise<IntakeForm> {
  const path = 'intakeForms';
  try {
    const q = query(collection(db, 'intakeForms'), where('ownerId', '==', uid), limit(10));
    const snap = await getDocs(q);
    if (!snap.empty) {
      const forms = snap.docs.map((d) => d.data() as IntakeForm);
      const activeForm = forms.find((f) => f.active);
      if (activeForm) return activeForm;
      forms.sort((a, b) => timestampToMillis(b.createdAt) - timestampToMillis(a.createdAt));
      return forms[0];
    }

    const formCode = makeFormCode();
    const ref = doc(db, 'intakeForms', formCode);
    const payload: IntakeForm = {
      ownerId: uid,
      formCode,
      schoolName: clamp(schoolName, BLUEPRINT_LIMITS.schoolName) || 'DR. RAJENDRA PRASAD GYANDEEP VIDYALAYA',
      currentSession: clamp(currentSession, BLUEPRINT_LIMITS.currentSession) || '2026-27',
      active: true,
      createdAt: serverTimestamp(),
      updatedAt: serverTimestamp(),
    };
    await setDoc(ref, payload);
    const fresh = await getDoc(ref);
    return (fresh.data() as IntakeForm) ?? payload;
  } catch (error) {
    handleFirestoreError(error, OperationType.WRITE, path);
  }
}

export async function toggleIntakeFormActive(formCode: string, active: boolean): Promise<void> {
  const path = `intakeForms/${formCode}`;
  try {
    await updateDoc(doc(db, 'intakeForms', formCode), {
      active,
      updatedAt: serverTimestamp(),
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.UPDATE, path);
  }
}

export async function regenerateIntakeForm(
  uid: string,
  oldFormCode: string,
  schoolName: string,
  currentSession: string
): Promise<IntakeForm> {
  const newFormCode = makeFormCode();
  const path = `intakeForms/${newFormCode}`;
  try {
    const batch = writeBatch(db);
    if (oldFormCode) {
      batch.update(doc(db, 'intakeForms', oldFormCode), {
        active: false,
        updatedAt: serverTimestamp(),
      });
    }
    const newRef = doc(db, 'intakeForms', newFormCode);
    const payload: IntakeForm = {
      ownerId: uid,
      formCode: newFormCode,
      schoolName: clamp(schoolName, BLUEPRINT_LIMITS.schoolName) || 'DR. RAJENDRA PRASAD GYANDEEP VIDYALAYA',
      currentSession: clamp(currentSession, BLUEPRINT_LIMITS.currentSession) || '2026-27',
      active: true,
      createdAt: serverTimestamp(),
      updatedAt: serverTimestamp(),
    };
    batch.set(newRef, payload);
    await batch.commit();
    const fresh = await getDoc(newRef);
    return (fresh.data() as IntakeForm) ?? payload;
  } catch (error) {
    handleFirestoreError(error, OperationType.WRITE, path);
  }
}

export async function fetchPublicIntakeForm(formCode: string): Promise<IntakeForm | null> {
  const cleanCode = formCode.trim();
  if (!/^[a-zA-Z0-9_-]{8,64}$/.test(cleanCode)) {
    return null;
  }
  const path = `intakeForms/${cleanCode}`;
  try {
    const snap = await getDoc(doc(db, 'intakeForms', cleanCode));
    if (!snap.exists()) return null;
    return snap.data() as IntakeForm;
  } catch (error) {
    handleFirestoreError(error, OperationType.GET, path);
  }
}

export async function submitPublicIntakeSubmission(
  formCode: string,
  ownerId: string,
  data: Omit<IntakeSubmission, 'id' | 'ownerId' | 'formCode' | 'status' | 'createdAt' | 'updatedAt'>
): Promise<string> {
  const submissionId = makeSafeId('sub');
  const path = `intakeForms/${formCode}/submissions/${submissionId}`;
  try {
    const ref = doc(db, 'intakeForms', formCode, 'submissions', submissionId);
    await setDoc(ref, {
      ownerId,
      formCode,
      name: clamp(data.name, BLUEPRINT_LIMITS.studentName),
      className: data.className,
      section: clamp(data.section, BLUEPRINT_LIMITS.section),
      rollNo: clamp(data.rollNo, BLUEPRINT_LIMITS.rollNo),
      dob: clamp(data.dob, BLUEPRINT_LIMITS.dob),
      gender: data.gender,
      aparId: clamp(data.aparId, BLUEPRINT_LIMITS.aparId),
      aadharNo: clamp(data.aadharNo, BLUEPRINT_LIMITS.aadharNo),
      penNo: clamp(data.penNo, BLUEPRINT_LIMITS.penNo),
      fatherName: clamp(data.fatherName, BLUEPRINT_LIMITS.parentName),
      fatherAadhar: clamp(data.fatherAadhar, BLUEPRINT_LIMITS.aadharNo),
      motherName: clamp(data.motherName, BLUEPRINT_LIMITS.parentName),
      motherAadhar: clamp(data.motherAadhar, BLUEPRINT_LIMITS.aadharNo),
      address: clamp(data.address, BLUEPRINT_LIMITS.address),
      contactNo: clamp(data.contactNo, BLUEPRINT_LIMITS.contactNo),
      session: clamp(data.session, BLUEPRINT_LIMITS.currentSession) || '2026-27',
      photoDataUrl: (data.photoDataUrl || '').slice(0, BLUEPRINT_LIMITS.photoDataUrl),
      status: 'pending',
      createdAt: serverTimestamp(),
      updatedAt: serverTimestamp(),
    });
    return submissionId;
  } catch (error) {
    handleFirestoreError(error, OperationType.CREATE, path);
  }
}

export function subscribeIntakeSubmissions(
  uid: string,
  formCode: string,
  onUpdate: (submissions: IntakeSubmission[]) => void
): Unsubscribe {
  const path = `intakeForms/${formCode}/submissions`;
  const q = query(
    collection(db, 'intakeForms', formCode, 'submissions'),
    where('ownerId', '==', uid),
    limit(200)
  );
  return onSnapshot(
    q,
    (snap) => {
      const items = snap.docs
        .map((d) => ({ ...(d.data() as Omit<IntakeSubmission, 'id'>), id: d.id }))
        .sort((a, b) => timestampToMillis(b.createdAt) - timestampToMillis(a.createdAt));
      onUpdate(items);
    },
    (error) => {
      handleFirestoreError(error, OperationType.LIST, path);
    }
  );
}

export async function markIntakeSubmissionSaved(
  formCode: string,
  submissionId: string
): Promise<void> {
  const path = `intakeForms/${formCode}/submissions/${submissionId}`;
  try {
    await updateDoc(doc(db, 'intakeForms', formCode, 'submissions', submissionId), {
      status: 'saved',
      updatedAt: serverTimestamp(),
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.UPDATE, path);
  }
}

export async function deleteIntakeSubmission(
  formCode: string,
  submissionId: string
): Promise<void> {
  const path = `intakeForms/${formCode}/submissions/${submissionId}`;
  try {
    await deleteDoc(doc(db, 'intakeForms', formCode, 'submissions', submissionId));
  } catch (error) {
    handleFirestoreError(error, OperationType.DELETE, path);
  }
}

