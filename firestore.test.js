const {
  initializeTestEnvironment,
  assertFails,
  assertSucceeds,
} = require("@firebase/rules-unit-testing");
const { test, before, after, beforeEach } = require("node:test");
const fs = require("node:fs");

let testEnv;
const PROJECT_ID = process.env.GCP_PROJECT || "demo-no-project";
const ALICE_UID = "alice_123";
const BOB_UID = "bob_456";

const [emulatorHost, emulatorPortStr] = (process.env.FIRESTORE_EMULATOR_HOST || "127.0.0.1:8085").split(":");
const emulatorPort = parseInt(emulatorPortStr, 10);

before(async () => {
  const rules = fs.readFileSync("./firestore.rules", "utf8");
  testEnv = await initializeTestEnvironment({
    projectId: PROJECT_ID,
    firestore: {
      rules,
      host: emulatorHost,
      port: emulatorPort,
    },
  });
});

after(async () => {
  if (testEnv) {
    await testEnv.cleanup();
  }
});

beforeEach(async () => {
  if (testEnv) {
    await testEnv.clearFirestore();
  }
});

function validStudentPayload(uid, created) {
  return {
    userId: uid,
    name: "Md. Abdur Rahman",
    photoUri: "",
    address: "Mirpur, Dhaka",
    age: "12",
    dateOfBirth: "2014-05-10",
    familyPhone: "01711000000",
    previousStudy: "Nazera",
    previousInstitution: "Darul Uloom",
    previousResult: "Mumtaz",
    admissionMarks: 88,
    boardingType: "আবাসিক",
    monthlyFee: 2500,
    foodFee: 3000,
    admissionFeePaid: true,
    oldStudent: false,
    departed: false,
    reAdmitted: true,
    examFeePaid: false,
    examFeeAmount: 500,
    category: "মাদ্রাসা কওমি নেসাব",
    className: "হিফয",
    admissionDate: "2026-01-10",
    createdAt: created,
    updatedAt: created,
  };
}

test("Unauthenticated user cannot read or write any Amanah collection", async () => {
  const unauth = testEnv.unauthenticatedContext().firestore();
  const now = new Date(Date.now() - 1000);
  await assertFails(unauth.collection(`users/${ALICE_UID}/students`).get());
  await assertFails(unauth.collection(`users/${ALICE_UID}/students`).doc("s1").set(validStudentPayload(ALICE_UID, now)));
  await assertFails(unauth.collection(`users/${ALICE_UID}/expenses`).get());
});

test("Authenticated owner can create, update, list students and cannot tamper immutable fields or inject ghost fields", async () => {
  const aliceDb = testEnv.authenticatedContext(ALICE_UID).firestore();
  const created = new Date(Date.now() - 10000);

  await assertSucceeds(
    aliceDb.collection(`users/${ALICE_UID}/students`).doc("stu_1").set(validStudentPayload(ALICE_UID, created))
  );
  await assertSucceeds(aliceDb.collection(`users/${ALICE_UID}/students`).get());

  // Partial update preserving createdAt
  await assertSucceeds(
    aliceDb.collection(`users/${ALICE_UID}/students`).doc("stu_1").update({
      examFeePaid: true,
      updatedAt: new Date(Date.now() - 1000),
    })
  );

  // Reject createdAt mutation
  await assertFails(
    aliceDb.collection(`users/${ALICE_UID}/students`).doc("stu_1").update({
      createdAt: new Date(Date.now() - 500),
      updatedAt: new Date(Date.now() - 500),
    })
  );

  // Reject ghost field
  await assertFails(
    aliceDb.collection(`users/${ALICE_UID}/students`).doc("stu_2").set({
      ...validStudentPayload(ALICE_UID, created),
      id: "stu_2",
    })
  );

  // Reject future timestamp
  await assertFails(
    aliceDb.collection(`users/${ALICE_UID}/students`).doc("stu_3").set(
      validStudentPayload(ALICE_UID, new Date(Date.now() + 60000))
    )
  );
});

test("Cross-user isolation blocks Bob from reading or modifying Alice data", async () => {
  const aliceDb = testEnv.authenticatedContext(ALICE_UID).firestore();
  const bobDb = testEnv.authenticatedContext(BOB_UID).firestore();
  const created = new Date(Date.now() - 5000);

  await assertSucceeds(
    aliceDb.collection(`users/${ALICE_UID}/students`).doc("stu_1").set(validStudentPayload(ALICE_UID, created))
  );

  await assertFails(bobDb.collection(`users/${ALICE_UID}/students`).get());
  await assertFails(bobDb.collection(`users/${ALICE_UID}/students`).doc("stu_1").get());
  await assertFails(bobDb.collection(`users/${ALICE_UID}/students`).doc("stu_1").update({ departed: true }));
});

test("Institution, subjectTemplates, results, attendance, teachers, hadiyaRecords, expenses all enforce schema", async () => {
  const aliceDb = testEnv.authenticatedContext(ALICE_UID).firestore();
  const created = new Date(Date.now() - 5000);

  await assertSucceeds(
    aliceDb.collection(`users/${ALICE_UID}/institution`).doc("profile").set({
      userId: ALICE_UID,
      name: "জামিআ আমানাহ মাদ্রাসা",
      logoUri: "",
      principalName: "মাওলানা আব্দুল করিম",
      presidentName: "হাজী আব্দুর রশিদ",
      address: "ঢাকা-১২১৬",
      phone: "01700000000",
      email: "info@amanah.edu",
      bkashNumber: "01700000000",
      nagadNumber: "01800000000",
      bankName: "Islami Bank",
      bankAccount: "2050123456",
      establishedYear: "2018",
      motto: "ইলম ও আমলের সমন্বয়",
      admissionStartDate: "2026-01-01",
      examStartDate: "2026-12-01",
      createdAt: created,
      updatedAt: created,
    })
  );

  await assertSucceeds(
    aliceDb.collection(`users/${ALICE_UID}/subjectTemplates`).doc("tpl_1").set({
      userId: ALICE_UID,
      category: "মাদ্রাসা কওমি নেসাব",
      className: "হিফয",
      subjects: ["কুরআন তিলাওয়াত", "তাজভীদ", "মাসআলা-মাসায়েল"],
      createdAt: created,
      updatedAt: created,
    })
  );

  await assertSucceeds(
    aliceDb.collection(`users/${ALICE_UID}/results`).doc("res_1").set({
      userId: ALICE_UID,
      studentId: "stu_1",
      studentName: "Md. Abdur Rahman",
      category: "মাদ্রাসা কওমি নেসাব",
      className: "হিফয",
      examName: "১ম সাময়িক পরীক্ষা ২০২৬",
      subjectNames: ["কুরআন তিলাওয়াত", "তাজভীদ"],
      subjectMarks: [92, 88],
      subjectFullMarks: [100, 100],
      totalMarks: 180,
      fullMarks: 200,
      percentage: 90.0,
      ratingLabel: "মুমতায (অসাধারণ)",
      examDate: "2026-04-15",
      createdAt: created,
      updatedAt: created,
    })
  );

  await assertSucceeds(
    aliceDb.collection(`users/${ALICE_UID}/attendance`).doc("att_1").set({
      userId: ALICE_UID,
      studentId: "stu_1",
      studentName: "Md. Abdur Rahman",
      category: "মাদ্রাসা কওমি নেসাব",
      className: "হিফয",
      weekKey: "2026-W48",
      daysStatus: ["P", "P", "P", "A", "P", "P", "-"],
      createdAt: created,
      updatedAt: created,
    })
  );

  await assertSucceeds(
    aliceDb.collection(`users/${ALICE_UID}/teachers`).doc("tch_1").set({
      userId: ALICE_UID,
      name: "হাফেজ মাওলানা ইউসুফ",
      photoUri: "",
      address: "উত্তরা, ঢাকা",
      qualification: "দাওরায়ে হাদিস ও হিফয",
      age: "32",
      nidNumber: "1994123456789",
      phone: "01900000000",
      assignedCategory: "মাদ্রাসা কওমি নেসাব",
      assignedClass: "হিফয",
      monthlyHadiya: 15000,
      previousTeacher: false,
      joiningDate: "2022-01-01",
      createdAt: created,
      updatedAt: created,
    })
  );

  await assertSucceeds(
    aliceDb.collection(`users/${ALICE_UID}/hadiyaRecords`).doc("had_1").set({
      userId: ALICE_UID,
      teacherId: "tch_1",
      teacherName: "হাফেজ মাওলানা ইউসুফ",
      monthLabel: "নভেম্বর ২০২৬",
      monthlySalary: 15000,
      paidAmount: 12000,
      advanceAmount: 1000,
      dueAmount: 2000,
      note: "ব্যাংক ট্রান্সফার",
      paymentDate: "2026-11-30",
      createdAt: created,
      updatedAt: created,
    })
  );

  await assertSucceeds(
    aliceDb.collection(`users/${ALICE_UID}/expenses`).doc("exp_1").set({
      userId: ALICE_UID,
      title: "মাসিক বাজার ও চাল",
      category: "খাবার ও বাজার",
      amount: 18500,
      date: "2026-11-28",
      note: "মেস বাজার",
      createdAt: created,
      updatedAt: created,
    })
  );
});
