/**
 * Derive the operational status presented to clients so overdue assets are
 * handled consistently even when the stored status has not been refreshed yet.
 */
function deriveAssetStatus(assetLike) {
  if (!assetLike) {
    return null;
  }

  if (assetLike.status === "DECOMMISSIONED") {
    return "DECOMMISSIONED";
  }

  const latestInspection = assetLike.latestInspection || assetLike.inspections?.[0];

  if (
    latestInspection &&
    latestInspection.nextInspectionDate &&
    new Date(latestInspection.nextInspectionDate).getTime() < Date.now()
  ) {
    return "OVERDUE";
  }

  return assetLike.status;
}

function determineStatusFromInspection(currentStatus, condition, nextInspectionDate) {
  if (currentStatus === "DECOMMISSIONED") {
    return currentStatus;
  }

  if (condition === "UNSAFE") {
    return "UNSAFE";
  }

  if (condition === "OVERDUE") {
    return "OVERDUE";
  }

  if (condition === "WARNING") {
    return "WARNING";
  }

  if (nextInspectionDate && new Date(nextInspectionDate).getTime() > Date.now()) {
    return "SAFE";
  }

  return condition === "SAFE" ? "SAFE" : currentStatus;
}

module.exports = {
  deriveAssetStatus,
  determineStatusFromInspection
};

