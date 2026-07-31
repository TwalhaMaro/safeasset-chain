function makeInspectionCode() {
  const now = new Date();
  const stamp = [
    now.getUTCFullYear(),
    String(now.getUTCMonth() + 1).padStart(2, "0"),
    String(now.getUTCDate()).padStart(2, "0"),
    String(now.getUTCHours()).padStart(2, "0"),
    String(now.getUTCMinutes()).padStart(2, "0"),
    String(now.getUTCSeconds()).padStart(2, "0")
  ].join("");

  const randomPart = Math.random().toString(36).slice(2, 8).toUpperCase();
  return `INSP-${stamp}-${randomPart}`;
}

async function generateUniqueInspectionCode(prisma) {
  for (let attempt = 0; attempt < 10; attempt += 1) {
    const inspectionCode = makeInspectionCode();
    const existing = await prisma.inspection.findUnique({
      where: { inspectionCode },
      select: { id: true }
    });

    if (!existing) {
      return inspectionCode;
    }
  }

  throw new Error("Failed to generate a unique inspection code.");
}

module.exports = {
  generateUniqueInspectionCode
};

