const crypto = require("crypto");

const ASSET_CANONICAL_VERSION = "asset-metadata-v1";
const INSPECTION_CANONICAL_VERSION = "inspection-record-v1";

function normalizeText(value) {
  if (value === null || value === undefined) {
    return null;
  }

  const normalized = String(value).trim();
  return normalized ? normalized : null;
}

function normalizeDate(value) {
  if (!value) {
    return null;
  }

  return new Date(value).toISOString();
}

function hashCanonicalPayload(payload) {
  const canonicalJson = JSON.stringify(payload);
  const hash = `0x${crypto.createHash("sha256").update(canonicalJson).digest("hex")}`;

  return {
    canonicalJson,
    hash
  };
}

function buildAssetCanonicalPayload(asset) {
  return {
    version: ASSET_CANONICAL_VERSION,
    assetCode: String(asset.assetCode).trim().toUpperCase(),
    name: normalizeText(asset.name),
    category: normalizeText(asset.category),
    serialNumber: normalizeText(asset.serialNumber),
    manufacturer: normalizeText(asset.manufacturer),
    department: normalizeText(asset.department),
    location: normalizeText(asset.location),
    installationDate: normalizeDate(asset.installationDate),
    description: normalizeText(asset.description)
  };
}

function buildInspectionCanonicalPayload({
  inspectionCode,
  assetCode,
  technicianId,
  inspectionDate,
  condition,
  actionTaken,
  recommendations,
  notes,
  nextInspectionDate
}) {
  return {
    version: INSPECTION_CANONICAL_VERSION,
    inspectionCode: String(inspectionCode).trim().toUpperCase(),
    assetCode: String(assetCode).trim().toUpperCase(),
    technicianId: Number(technicianId),
    inspectionDate: normalizeDate(inspectionDate),
    condition: normalizeText(condition),
    actionTaken: normalizeText(actionTaken),
    recommendations: normalizeText(recommendations),
    notes: normalizeText(notes),
    nextInspectionDate: normalizeDate(nextInspectionDate)
  };
}

function prepareAssetProof(asset) {
  return prepareAssetProofForVersion(
    asset,
    asset.canonicalVersion || ASSET_CANONICAL_VERSION
  );
}

function prepareAssetProofForVersion(asset, canonicalVersion) {
  if (canonicalVersion !== ASSET_CANONICAL_VERSION) {
    throw new Error(`Unsupported asset canonical version: ${canonicalVersion}`);
  }

  const canonicalPayload = buildAssetCanonicalPayload(asset);
  const { canonicalJson, hash } = hashCanonicalPayload(canonicalPayload);

  return {
    canonicalVersion,
    canonicalPayload,
    canonicalJson,
    metadataHash: hash
  };
}

function prepareInspectionProof(inspection, assetCode) {
  return prepareInspectionProofForVersion(
    inspection,
    assetCode,
    inspection.canonicalVersion || INSPECTION_CANONICAL_VERSION
  );
}

function prepareInspectionProofForVersion(inspection, assetCode, canonicalVersion) {
  if (canonicalVersion !== INSPECTION_CANONICAL_VERSION) {
    throw new Error(`Unsupported inspection canonical version: ${canonicalVersion}`);
  }

  const canonicalPayload = buildInspectionCanonicalPayload({
    inspectionCode: inspection.inspectionCode,
    assetCode,
    technicianId: inspection.technicianId,
    inspectionDate: inspection.inspectionDate,
    condition: inspection.condition,
    actionTaken: inspection.actionTaken,
    recommendations: inspection.recommendations,
    notes: inspection.notes,
    nextInspectionDate: inspection.nextInspectionDate
  });
  const { canonicalJson, hash } = hashCanonicalPayload(canonicalPayload);

  return {
    canonicalVersion,
    canonicalPayload,
    canonicalJson,
    recordHash: hash
  };
}

module.exports = {
  ASSET_CANONICAL_VERSION,
  INSPECTION_CANONICAL_VERSION,
  buildAssetCanonicalPayload,
  buildInspectionCanonicalPayload,
  prepareAssetProof,
  prepareAssetProofForVersion,
  prepareInspectionProof,
  prepareInspectionProofForVersion
};
