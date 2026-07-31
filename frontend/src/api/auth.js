import { api, unwrap } from "@/lib/api";

export async function loginRequest(payload) {
  return unwrap(await api.post("/auth/login", payload));
}

export async function getCurrentUserRequest() {
  return unwrap(await api.get("/auth/me"));
}
