/*
 * Educational local demonstration utility for Phase 1 only.
 * This script bypasses the application API and updates the SQLite-backed
 * inspection record directly to demonstrate centralized tampering risk.
 * Do not expose this through HTTP, automation, or production navigation.
 */
const readline = require("readline");
const { prisma } = require("../src/lib/prisma");

const allowedConditions = ["SAFE", "WARNING", "UNSAFE", "OVERDUE"];

function printUsage() {
  console.log("Usage: npm run demo:tamper -- <inspection-code> [replacement-condition]");
  console.log("Example: npm run demo:tamper -- INSP-MED-004 SAFE");
}

function prompt(question) {
  const rl = readline.createInterface({
    input: process.stdin,
    output: process.stdout
  });

  return new Promise((resolve) => {
    rl.question(question, (answer) => {
      rl.close();
      resolve(answer.trim());
    });
  });
}

function normalizeCondition(value) {
  return String(value || "")
    .trim()
    .toUpperCase();
}

async function main() {
  const inspectionCode = String(process.argv[2] || "").trim().toUpperCase();
  const replacementArg = process.argv[3];

  console.log("SafeAsset Chain Phase 1 tamper demonstration");
  console.log("Educational local-demo only. This bypasses the normal application API.");
  console.log("");

  if (!inspectionCode) {
    printUsage();
    process.exitCode = 1;
    return;
  }

  const inspection = await prisma.inspection.findUnique({
    where: { inspectionCode },
    include: {
      asset: {
        include: {
          inspections: {
            orderBy: { inspectionDate: "desc" },
            take: 1
          }
        }
      }
    }
  });

  if (!inspection) {
    console.error(`Inspection ${inspectionCode} was not found in the local demo database.`);
    process.exitCode = 1;
    return;
  }

  const replacementInput =
    replacementArg || (await prompt(`Replacement condition (${allowedConditions.join("/")}): `));
  const replacementCondition = normalizeCondition(replacementInput);

  if (!allowedConditions.includes(replacementCondition)) {
    console.error(
      `Invalid replacement condition "${replacementInput}". Use one of: ${allowedConditions.join(", ")}.`
    );
    process.exitCode = 1;
    return;
  }

  console.log(`Inspection: ${inspection.inspectionCode}`);
  console.log(`Asset: ${inspection.asset.assetCode} - ${inspection.asset.name}`);
  console.log(`Original condition: ${inspection.condition}`);
  console.log(`Replacement condition: ${replacementCondition}`);
  console.log("");

  await prisma.$executeRawUnsafe(
    'UPDATE "Inspection" SET "condition" = ?, "updatedAt" = CURRENT_TIMESTAMP WHERE "inspectionCode" = ?',
    replacementCondition,
    inspection.inspectionCode
  );

  const latestInspection = inspection.asset.inspections[0];
  if (latestInspection && latestInspection.inspectionCode === inspection.inspectionCode) {
    await prisma.$executeRawUnsafe(
      'UPDATE "Asset" SET "status" = ?, "updatedAt" = CURRENT_TIMESTAMP WHERE "id" = ?',
      replacementCondition,
      inspection.assetId
    );
    console.log("Linked asset status was also updated to keep the public passport view consistent.");
    console.log("");
  }

  const modifiedInspection = await prisma.inspection.findUnique({
    where: { inspectionCode: inspection.inspectionCode },
    include: {
      asset: true
    }
  });

  console.log("Modified record:");
  console.log(
    JSON.stringify(
      {
        inspectionCode: modifiedInspection.inspectionCode,
        assetCode: modifiedInspection.asset.assetCode,
        condition: modifiedInspection.condition,
        updatedAt: modifiedInspection.updatedAt,
        assetStatus: modifiedInspection.asset.status
      },
      null,
      2
    )
  );
}

main()
  .catch((error) => {
    console.error("Tamper demonstration failed:", error);
    process.exitCode = 1;
  })
  .finally(async () => {
    await prisma.$disconnect();
  });
