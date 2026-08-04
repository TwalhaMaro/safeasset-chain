/*
 * Controlled local demonstration utility. This script deliberately bypasses
 * the application API to show that SQLite records can be changed while their
 * immutable Sepolia proofs remain unchanged. Never expose it through HTTP.
 */
const readline = require("readline");
const { prisma } = require("../src/lib/prisma");

const allowedConditions = ["SAFE", "WARNING", "UNSAFE", "OVERDUE"];
const fieldDefinitions = {
  condition: {
    label: "Condition",
    statement:
      'UPDATE "Inspection" SET "condition" = ?, "updatedAt" = CURRENT_TIMESTAMP WHERE "inspectionCode" = ?',
    normalize(value) {
      const normalized = String(value || "").trim().toUpperCase();
      if (!allowedConditions.includes(normalized)) {
        throw new Error(`Use one of: ${allowedConditions.join(", ")}.`);
      }
      return normalized;
    }
  },
  actionTaken: {
    label: "Action taken",
    statement:
      'UPDATE "Inspection" SET "actionTaken" = ?, "updatedAt" = CURRENT_TIMESTAMP WHERE "inspectionCode" = ?',
    normalize: normalizeOptionalText
  },
  recommendations: {
    label: "Recommendations",
    statement:
      'UPDATE "Inspection" SET "recommendations" = ?, "updatedAt" = CURRENT_TIMESTAMP WHERE "inspectionCode" = ?',
    normalize: normalizeOptionalText
  },
  notes: {
    label: "Notes",
    statement:
      'UPDATE "Inspection" SET "notes" = ?, "updatedAt" = CURRENT_TIMESTAMP WHERE "inspectionCode" = ?',
    normalize: normalizeOptionalText
  },
  nextInspectionDate: {
    label: "Next inspection date",
    statement:
      'UPDATE "Inspection" SET "nextInspectionDate" = ?, "updatedAt" = CURRENT_TIMESTAMP WHERE "inspectionCode" = ?',
    normalize(value) {
      if (isEmptyMarker(value)) {
        return null;
      }
      const parsed = new Date(value);
      if (Number.isNaN(parsed.getTime())) {
        throw new Error("Enter a valid date, for example 2026-12-01.");
      }
      return parsed.toISOString();
    }
  }
};
const selectableFields = Object.keys(fieldDefinitions);

function isEmptyMarker(value) {
  return ["<empty>", "<null>", "null"].includes(String(value || "").trim().toLowerCase());
}

function normalizeOptionalText(value) {
  if (isEmptyMarker(value)) {
    return null;
  }
  const normalized = String(value || "").trim();
  if (!normalized) {
    throw new Error('Enter replacement text or use "<empty>" to store no value.');
  }
  if (normalized.length > 5000) {
    throw new Error("Replacement text must be 5000 characters or fewer.");
  }
  return normalized;
}

function printUsage() {
  console.log("Usage: npm run demo:tamper -- <inspection-code> [field] [replacement]");
  console.log("Example: npm run demo:tamper -- INSP-20260804074914-SJ0E6Z notes \"Changed locally\"");
  console.log(`Fields: ${selectableFields.join(", ")}`);
}

function createPrompter() {
  const rl = readline.createInterface({ input: process.stdin, output: process.stdout });
  return {
    ask(question) {
      return new Promise((resolve) => rl.question(question, (answer) => resolve(answer.trim())));
    },
    close() {
      rl.close();
    }
  };
}

function resolveField(input) {
  const value = String(input || "").trim();
  const numericIndex = Number(value);
  if (Number.isInteger(numericIndex) && numericIndex >= 1 && numericIndex <= selectableFields.length) {
    return selectableFields[numericIndex - 1];
  }
  return selectableFields.find((field) => field.toLowerCase() === value.toLowerCase()) || null;
}

function displayValue(value) {
  if (value === null || value === undefined || value === "") {
    return "<empty>";
  }
  return value instanceof Date ? value.toISOString() : String(value);
}

async function main() {
  const inspectionCode = String(process.argv[2] || "").trim().toUpperCase();
  const fieldArg = process.argv[3];
  const replacementArg = process.argv.length > 4 ? process.argv.slice(4).join(" ") : undefined;

  console.log("SafeAsset Chain controlled tamper demonstration");
  console.log("WARNING: Educational local-demo only. This directly modifies SQLite.");
  console.log("The Sepolia proof and all local blockchain reference fields remain unchanged.");
  console.log("");

  if (!inspectionCode) {
    printUsage();
    process.exitCode = 1;
    return;
  }

  const inspection = await prisma.inspection.findUnique({
    where: { inspectionCode },
    include: { asset: true }
  });

  if (!inspection) {
    throw new Error(`Inspection ${inspectionCode} was not found in the local demo database.`);
  }

  const prompter = createPrompter();
  try {
    console.log(`Inspection: ${inspection.inspectionCode}`);
    console.log(`Asset: ${inspection.asset.assetCode} - ${inspection.asset.name}`);
    console.log("Selectable operational fields:");
    selectableFields.forEach((field, index) => {
      console.log(`  ${index + 1}. ${fieldDefinitions[field].label}: ${displayValue(inspection[field])}`);
    });
    console.log("");

    const selectedField = resolveField(fieldArg || (await prompter.ask("Select a field number or name: ")));
    if (!selectedField) {
      throw new Error(`Unknown field. Use one of: ${selectableFields.join(", ")}.`);
    }

    const definition = fieldDefinitions[selectedField];
    const replacementInput =
      replacementArg === undefined
        ? await prompter.ask(`New ${definition.label.toLowerCase()} value: `)
        : replacementArg;
    const replacementValue = definition.normalize(replacementInput);

    console.log("");
    console.log(`Field: ${definition.label}`);
    console.log(`Old value: ${displayValue(inspection[selectedField])}`);
    console.log(`New value: ${displayValue(replacementValue)}`);
    console.log(`Original proof hash retained: ${inspection.recordHash || "Not anchored"}`);
    console.log("");

    const confirmation = await prompter.ask('Type "TAMPER" to modify SQLite directly: ');
    if (confirmation !== "TAMPER") {
      console.log("Cancelled. No database value was changed.");
      return;
    }

    await prisma.$executeRawUnsafe(
      definition.statement,
      replacementValue,
      inspection.inspectionCode
    );

    const modified = await prisma.inspection.findUnique({
      where: { inspectionCode: inspection.inspectionCode }
    });
    const passportUrl = `http://localhost:5173/passport/${encodeURIComponent(inspection.asset.assetCode)}`;

    console.log("");
    console.log("SQLite record modified. Sepolia was not contacted or changed.");
    console.log(`Modified value: ${displayValue(modified[selectedField])}`);
    console.log(`Proof hash still stored locally: ${modified.recordHash || "Not anchored"}`);
    console.log(`Refresh verification: ${passportUrl}`);
  } finally {
    prompter.close();
  }
}

if (require.main === module) {
  main()
    .catch((error) => {
      console.error("Tamper demonstration failed:", error.message);
      process.exitCode = 1;
    })
    .finally(async () => {
      await prisma.$disconnect();
    });
}

module.exports = {
  displayValue,
  normalizeOptionalText,
  resolveField
};
