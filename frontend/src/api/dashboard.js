import { api, unwrap } from "@/lib/api";

export async function getDashboardSummary() {
  return unwrap(await api.get("/dashboard/summary"));
}

export async function getRecentActivity() {
  return unwrap(await api.get("/dashboard/recent-activity"));
}
