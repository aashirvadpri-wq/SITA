import * as XLSX from 'xlsx';
import { jsPDF } from 'jspdf';
import { toPng } from 'html-to-image';
import { formatClassLabel, getCurriculumForClass } from '../config/curriculum';
import type { ClassKey, Exam, Marksheet, SchoolProfile, Student } from '../types/school';
import { resolveCompositeMarksheet } from './examComposite';

function safeFilePart(value: string): string {
  return value.replace(/[^a-zA-Z0-9_-]+/g, '_').replace(/^_+|_+$/g, '') || 'export';
}

export function exportStudentsToExcel(
  students: Student[],
  classFilter: string,
  schoolName: string
): void {
  const rows = students.map((s, idx) => ({
    'S.No.': idx + 1,
    'Student Name': s.name,
    Class: formatClassLabel(s.className),
    Section: s.section || '-',
    'Roll No': s.rollNo,
    'Date of Birth': s.dob || '-',
    Gender: s.gender || '-',
    'APAAR ID': s.aparId || '-',
    'Student Aadhaar No': s.aadharNo || '-',
    'PEN Number': s.penNo || '-',
    "Father's Name": s.fatherName || '-',
    "Father's Aadhaar No": s.fatherAadhar || '-',
    "Mother's Name": s.motherName || '-',
    "Mother's Aadhaar No": s.motherAadhar || '-',
    'Contact No': s.contactNo || '-',
    Address: s.address || '-',
    Session: s.session || '-',
  }));

  const worksheet = XLSX.utils.json_to_sheet(rows);
  worksheet['!cols'] = [
    { wch: 6 },
    { wch: 24 },
    { wch: 14 },
    { wch: 8 },
    { wch: 10 },
    { wch: 14 },
    { wch: 10 },
    { wch: 18 },
    { wch: 18 },
    { wch: 18 },
    { wch: 22 },
    { wch: 18 },
    { wch: 22 },
    { wch: 18 },
    { wch: 15 },
    { wch: 32 },
    { wch: 12 },
  ];

  const workbook = XLSX.utils.book_new();
  XLSX.utils.book_append_sheet(workbook, worksheet, 'Students');

  const label = classFilter === 'ALL' ? 'All_Classes' : `Class_${classFilter}`;
  const filename = `${safeFilePart(schoolName)}_Students_${safeFilePart(label)}.xlsx`;
  XLSX.writeFile(workbook, filename);
}

export function exportStudentsToPDF(
  students: Student[],
  schoolProfile: SchoolProfile,
  classFilter: string
): void {
  const doc = new jsPDF({ orientation: 'landscape', unit: 'mm', format: 'a4' });
  const pageW = doc.internal.pageSize.getWidth();
  const pageH = doc.internal.pageSize.getHeight();
  const marginX = 10;

  const drawHeader = (pageNum: number) => {
    doc.setFillColor(15, 23, 42);
    doc.rect(0, 0, pageW, 20, 'F');
    doc.setTextColor(255, 255, 255);
    doc.setFont('helvetica', 'bold');
    doc.setFontSize(13);
    doc.text(schoolProfile.schoolName.toUpperCase(), marginX, 9);
    doc.setFont('helvetica', 'normal');
    doc.setFontSize(8.5);
    const subtitle = `SITA Student Directory · ${
      classFilter === 'ALL' ? 'All Classes (NUR to 10)' : formatClassLabel(classFilter as ClassKey)
    } · Session ${schoolProfile.currentSession} · Total: ${students.length}`;
    doc.text(subtitle, marginX, 15.5);
    doc.text(`Page ${pageNum}`, pageW - marginX, 15.5, { align: 'right' });
  };

  const cols = [
    { header: 'Roll', width: 14 },
    { header: 'Class', width: 16 },
    { header: 'Student Name', width: 38 },
    { header: 'DOB', width: 22 },
    { header: 'Father / Mother', width: 46 },
    { header: 'Student Aadhaar', width: 28 },
    { header: 'APAAR / PEN', width: 34 },
    { header: 'Parent Aadhaar (F/M)', width: 44 },
    { header: 'Contact & Address', width: 35 },
  ];

  const drawTableHeader = (y: number) => {
    doc.setFillColor(241, 245, 249);
    doc.rect(marginX, y, pageW - marginX * 2, 7, 'F');
    doc.setDrawColor(203, 213, 225);
    doc.rect(marginX, y, pageW - marginX * 2, 7, 'S');
    doc.setTextColor(15, 23, 42);
    doc.setFont('helvetica', 'bold');
    doc.setFontSize(7.5);
    let x = marginX + 1.5;
    for (const c of cols) {
      doc.text(c.header, x, y + 4.8);
      x += c.width;
    }
    return y + 7;
  };

  let pageNum = 1;
  drawHeader(pageNum);
  let y = drawTableHeader(24);

  doc.setFont('helvetica', 'normal');
  doc.setFontSize(7);

  for (const s of students) {
    const rowHeight = 9.5;
    if (y + rowHeight > pageH - 12) {
      doc.addPage();
      pageNum += 1;
      drawHeader(pageNum);
      y = drawTableHeader(24);
      doc.setFont('helvetica', 'normal');
      doc.setFontSize(7);
    }

    doc.setDrawColor(226, 232, 240);
    doc.line(marginX, y + rowHeight, pageW - marginX, y + rowHeight);

    const cells = [
      s.rollNo,
      `${s.className}${s.section ? `-${s.section}` : ''}`,
      `${s.name}\n${s.gender || ''}`,
      s.dob || '-',
      `F: ${s.fatherName || '-'}\nM: ${s.motherName || '-'}`,
      s.aadharNo || '-',
      `AP: ${s.aparId || '-'}\nPEN: ${s.penNo || '-'}`,
      `F: ${s.fatherAadhar || '-'}\nM: ${s.motherAadhar || '-'}`,
      `${s.contactNo || '-'}\n${(s.address || '').slice(0, 26)}`,
    ];

    let x = marginX + 1.5;
    doc.setTextColor(30, 41, 59);
    cells.forEach((cellText, idx) => {
      const lines = doc.splitTextToSize(cellText, cols[idx].width - 2.5);
      doc.text(lines.slice(0, 2), x, y + 3.6);
      x += cols[idx].width;
    });

    y += rowHeight;
  }

  const label = classFilter === 'ALL' ? 'All_Classes' : `Class_${classFilter}`;
  doc.save(`${safeFilePart(schoolProfile.schoolName)}_Students_${safeFilePart(label)}.pdf`);
}

export function exportResultsToExcel(
  students: Student[],
  marksheets: Marksheet[],
  exam: Exam,
  classKey: ClassKey,
  schoolName: string
): void {
  const curriculum = getCurriculumForClass(classKey);
  const composites = new Map(
    students.map((s) => [s.id, resolveCompositeMarksheet(s.id, classKey, exam, marksheets)])
  );

  const ranked = students
    .map((s) => ({ student: s, comp: composites.get(s.id)! }))
    .filter((item) => item.comp.hasAnyData)
    .sort((a, b) => b.comp.percentage - a.comp.percentage);

  const rankMap = new Map<string, number>();
  let currentRank = 0;
  let lastPct = -1;
  ranked.forEach((item, idx) => {
    if (item.comp.percentage !== lastPct) {
      currentRank = idx + 1;
      lastPct = item.comp.percentage;
    }
    rankMap.set(item.student.id, currentRank);
  });

  const rows = students.map((s) => {
    const comp = composites.get(s.id)!;
    const row: Record<string, string | number> = {
      'Roll No': s.rollNo,
      'Student Name': s.name,
      "Father's Name": s.fatherName || '-',
      'PEN No': s.penNo || '-',
    };

    for (const r of comp.rows) {
      if (comp.examKind === 'unit_test') {
        row[`${r.label} (20)`] = comp.hasAnyData ? r.unitTest : 0;
      } else if (comp.examKind === 'annual') {
        row[`${r.label} (Grand ${r.grandMax})`] = comp.hasAnyData ? r.grandTotal : 0;
      } else {
        row[`${r.label} (100)`] = comp.hasAnyData ? r.currentExamTotal : 0;
      }
    }

    for (const gs of curriculum.gradeSubjects) {
      row[`${gs.label} (Grade)`] = comp.gradeMarks[gs.key] || '-';
    }

    row['Grand Total'] = comp.hasAnyData
      ? `${comp.grandObtained} / ${comp.grandMax}`
      : 'Not Entered';
    row['Percentage %'] = comp.hasAnyData ? comp.percentage : 0;
    row['Overall Grade'] = comp.hasAnyData ? comp.overallGrade : '-';
    row['Class Rank'] = rankMap.get(s.id) ?? '-';
    row['Result'] = comp.resultStatus;
    row['Remark'] = comp.remark || '-';

    return row;
  });

  const ws = XLSX.utils.json_to_sheet(rows);
  const wb = XLSX.utils.book_new();
  XLSX.utils.book_append_sheet(wb, ws, `Class_${classKey}_Results`);
  const filename = `${safeFilePart(schoolName)}_${safeFilePart(exam.examName)}_Class_${safeFilePart(classKey)}.xlsx`;
  XLSX.writeFile(wb, filename);
}

export async function exportElementToPdf(element: HTMLElement, filename: string): Promise<void> {
  const dataUrl = await toPng(element, {
    quality: 0.98,
    pixelRatio: 2,
    backgroundColor: '#ffffff',
  });

  const pdf = new jsPDF({ orientation: 'portrait', unit: 'mm', format: 'a4' });
  const pageW = pdf.internal.pageSize.getWidth();
  const pageH = pdf.internal.pageSize.getHeight();
  const margin = 4;
  const maxW = pageW - margin * 2;
  const maxH = pageH - margin * 2;

  const imgProps = pdf.getImageProperties(dataUrl);
  const ratio = Math.min(maxW / imgProps.width, maxH / imgProps.height);
  const renderW = imgProps.width * ratio;
  const renderH = imgProps.height * ratio;
  const offsetX = (pageW - renderW) / 2;
  const offsetY = (pageH - renderH) / 2;

  pdf.addImage(dataUrl, 'PNG', offsetX, offsetY, renderW, renderH);
  pdf.save(filename.endsWith('.pdf') ? filename : `${filename}.pdf`);
}

export async function exportBulkElementsToPdf(
  elements: HTMLElement[],
  filename: string
): Promise<void> {
  if (elements.length === 0) return;

  const pdf = new jsPDF({ orientation: 'portrait', unit: 'mm', format: 'a4' });
  const pageW = pdf.internal.pageSize.getWidth();
  const pageH = pdf.internal.pageSize.getHeight();
  const margin = 4;
  const maxW = pageW - margin * 2;
  const maxH = pageH - margin * 2;

  for (let i = 0; i < elements.length; i++) {
    if (i > 0) pdf.addPage();
    const dataUrl = await toPng(elements[i], {
      quality: 0.96,
      pixelRatio: 2,
      backgroundColor: '#ffffff',
    });
    const imgProps = pdf.getImageProperties(dataUrl);
    const ratio = Math.min(maxW / imgProps.width, maxH / imgProps.height);
    const renderW = imgProps.width * ratio;
    const renderH = imgProps.height * ratio;
    const offsetX = (pageW - renderW) / 2;
    const offsetY = (pageH - renderH) / 2;
    pdf.addImage(dataUrl, 'PNG', offsetX, offsetY, renderW, renderH);
  }

  pdf.save(filename.endsWith('.pdf') ? filename : `${filename}.pdf`);
}
