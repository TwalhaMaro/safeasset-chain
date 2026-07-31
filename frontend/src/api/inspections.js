import { api, unwrap } from "@/lib/api";

export async function listInspections(params) {
  return unwrap(await api.get("/inspections", { params }));
}

export async function getInspection(id) {
  return unwrap(await api.get(`/inspections/${id}`));
}

export async function createInspection(payload) {
  return unwrap(await api.post("/inspections", payload));
}
