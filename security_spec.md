# Security Specification — SITA School Management System

## 1. Data Invariants
1. All school records (`schoolProfiles/{schoolId}` and all subcollections: `classConfigs`, `students`, `studentPhotos`, `exams`, `marksheets`) are strictly owned by `schoolId == request.auth.uid` with `request.auth.token.email_verified == true`.
2. Student PII (Aadhaar numbers, APAAR ID, PEN number, parent Aadhaar numbers, address, contact number) can NEVER be read, listed, created, updated, or deleted by any unauthenticated user or any user whose `uid != schoolId`.
3. Every document write enforces `ownerId == request.auth.uid` on create and `ownerId == existing().ownerId` (immutable) on update.
4. Every timestamp field (`createdAt`, `updatedAt`) is verified against `request.time`, and `createdAt` is immutable on update.
5. Every string field is strictly bounded by `.size()` matching `firebase-blueprint.json` `maxLength`.
6. Every document ID path parameter (`schoolId`, `classKey`, `studentId`, `examId`, `marksheetId`) is validated with `isValidId()` on single-document operations (`get`, `create`, `update`, `delete`).
7. Marksheet creation verifies via `exists()` that both the referenced `studentId` and `examId` documents exist under the same `schoolProfiles/{schoolId}` parent.
8. Every `allow update` begins with the entity's `isValid[Entity](incoming())` validator and uses `incoming().diff(existing()).affectedKeys().hasOnly(...)`.

## 2. The "Dirty Dozen" Payloads (Expected: PERMISSION_DENIED)
1. **Unauthenticated Student Read**: `get(/schoolProfiles/uid1/students/s1)` with `auth == null`.
2. **Unverified Email Write**: `create(/schoolProfiles/uid1/students/s1, validStudent)` with `auth.uid == 'uid1'` and `email_verified == false`.
3. **Cross-Tenant PII Leak**: `get(/schoolProfiles/uid1/students/s1)` with `auth.uid == 'uid2'`.
4. **Cross-Tenant List Scraping**: `list(/schoolProfiles/uid1/students)` with `auth.uid == 'uid2'`.
5. **Identity Spoofing on Create**: `create(/schoolProfiles/uid1/students/s1, { ...validStudent, ownerId: 'uid2' })` with `auth.uid == 'uid1'`.
6. **Shadow Ghost Field on Create**: `create(/schoolProfiles/uid1/students/s1, { ...validStudent, isAdmin: true })`.
7. **Shadow Ghost Field on Update**: `update(/schoolProfiles/uid1/students/s1, { name: 'New', role: 'superadmin' })`.
8. **Immutable Field Tampering (`createdAt` / `ownerId`)**: `update(/schoolProfiles/uid1/students/s1, { ownerId: 'uid2' })`.
9. **Client Timestamp Forgery**: `create(/schoolProfiles/uid1/students/s1, { ...validStudent, createdAt: Timestamp.fromDate(new Date('2020-01-01')) })`.
10. **Path ID Poisoning**: `create(/schoolProfiles/uid1/students/bad$id..with..chars, validStudent)`.
11. **Oversized String / Denial of Wallet**: `create(/schoolProfiles/uid1/students/s1, { ...validStudent, name: 'A'.repeat(5000) })`.
12. **Orphaned Marksheet Creation**: `create(/schoolProfiles/uid1/marksheets/m1, { ...validMarksheet, studentId: 'nonexistent', examId: 'nonexistent' })`.
13. **Public Submission Read/List Leak**: `get(/intakeForms/form1/submissions/sub1)` or `list(/intakeForms/form1/submissions)` with `auth == null` or `auth.uid != ownerId`.
14. **Inactive Form Submission / Owner Spoof**: `create(/intakeForms/inactiveForm/submissions/sub1, validSubmission)` or creating with `ownerId != intakeForm.ownerId` or `status != 'pending'`.

