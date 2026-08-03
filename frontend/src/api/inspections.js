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

export async function confirmInspectionBlockchainProof(id, payload) {
  return unwrap(await api.post(`/inspections/${id}/blockchain/confirm`, payload));
}

export async function retryInspectionBlockchainProof(id) {
  return unwrap(await api.post(`/inspections/${id}/blockchain/retry`));
}

export async function getInspectionVerification(id) {
  return unwrap(await api.get(`/inspections/${id}/verification`));
}
