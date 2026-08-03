import { api, unwrap } from "@/lib/api";

export async function listUsers(params) {
  return unwrap(await api.get("/users", { params }));
}

export async function createUser(payload) {
  return unwrap(await api.post("/users", payload));
}

export async function updateUserStatus(id, payload) {
  return unwrap(await api.patch(`/users/${id}/status`, payload));
}

export async function updateUserWallet(id, payload) {
  return unwrap(await api.post(`/users/${id}/wallet`, payload));
}

export async function getUserWalletStatus(id) {
  return unwrap(await api.get(`/users/${id}/wallet-status`));
}
