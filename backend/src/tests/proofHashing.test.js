const { prepareInspectionProof } = require("../utils/proofHashing");

test("prepareInspectionProof produces identical hashes for identical payloads", () => {
  const inspection = {
    inspectionCode: "INSP-FE-001",
    technicianId: 2,
    inspectionDate: "2026-08-01T09:00:00.000Z",
    condition: "SAFE",
    actionTaken: "Checked pressure seal.",
    recommendations: "Routine recheck in six months.",
    notes: "No defects observed.",
    nextInspectionDate: "2027-02-01T09:00:00.000Z"
  };

  const first = prepareInspectionProof(inspection, "FE-001");
  const second = prepareInspectionProof(inspection, "FE-001");

  expect(first.recordHash).toBe(second.recordHash);
  expect(first.canonicalJson).toBe(second.canonicalJson);
});

test("prepareInspectionProof changes the hash when a meaningful field changes", () => {
  const inspection = {
    inspectionCode: "INSP-FE-001",
    technicianId: 2,
    inspectionDate: "2026-08-01T09:00:00.000Z",
    condition: "SAFE",
    actionTaken: "Checked pressure seal.",
    recommendations: "Routine recheck in six months.",
    notes: "No defects observed.",
    nextInspectionDate: "2027-02-01T09:00:00.000Z"
  };

  const baseline = prepareInspectionProof(inspection, "FE-001");
  const modified = prepareInspectionProof(
    {
      ...inspection,
      condition: "WARNING"
    },
    "FE-001"
  );

  expect(modified.recordHash).not.toBe(baseline.recordHash);
});
