export function isUpcomingInspection(nextInspectionDate) {
  if (!nextInspectionDate) {
    return false;
  }

  const timestamp = new Date(nextInspectionDate).getTime();
  const now = Date.now();
  const windowEnd = now + 30 * 24 * 60 * 60 * 1000;

  return timestamp >= now && timestamp <= windowEnd;
}

export function buildStatusDistribution(assets) {
  const counts = new Map();

  for (const asset of assets) {
    counts.set(asset.status, (counts.get(asset.status) || 0) + 1);
  }

  return [...counts.entries()].map(([name, value]) => ({ name, value }));
}

export function buildInspectionTrend(inspections) {
  const monthlyCounts = new Map();

  for (const inspection of inspections) {
    const date = new Date(inspection.inspectionDate);
    const key = `${date.getUTCFullYear()}-${String(date.getUTCMonth() + 1).padStart(2, "0")}`;
    monthlyCounts.set(key, (monthlyCounts.get(key) || 0) + 1);
  }

  return [...monthlyCounts.entries()]
    .sort(([a], [b]) => a.localeCompare(b))
    .map(([month, inspectionsCount]) => ({
      month,
      inspections: inspectionsCount
    }));
}

export function sortAttentionAssets(assets) {
  const weight = {
    OVERDUE: 0,
    UNSAFE: 1,
    WARNING: 2,
    SAFE: 3,
    DECOMMISSIONED: 4
  };

  return [...assets].sort((left, right) => {
    const statusDiff = (weight[left.status] ?? 99) - (weight[right.status] ?? 99);
    if (statusDiff !== 0) {
      return statusDiff;
    }

    return left.name.localeCompare(right.name);
  });
}
