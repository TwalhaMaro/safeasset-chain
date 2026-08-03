import { api, unwrap } from "@/lib/api";

export async function listAssets(params) {
  return unwrap(await api.get("/assets", { params }));
}

export async function getAsset(id) {
  return unwrap(await api.get(`/assets/${id}`));
}

export async function createAsset(payload) {
  return unwrap(await api.post("/assets", payload));
}

export async function updateAsset(id, payload) {
  return unwrap(await api.put(`/assets/${id}`, payload));
}

export async function updateAssetStatus(id, payload) {
  return unwrap(await api.patch(`/assets/${id}/status`, payload));
}

export async function deleteAsset(id) {
  return unwrap(await api.delete(`/assets/${id}`));
}

export async function getAssetInspections(id, params) {
  return unwrap(await api.get(`/assets/${id}/inspections`, { params }));
}

export async function prepareAssetBlockchainProof(id) {
  return unwrap(await api.post(`/assets/${id}/blockchain/prepare`));
}

export async function confirmAssetBlockchainProof(id, payload) {
  return unwrap(await api.post(`/assets/${id}/blockchain/confirm`, payload));
}

export async function getAssetBlockchainStatus(id) {
  return unwrap(await api.get(`/assets/${id}/blockchain/status`));
}
