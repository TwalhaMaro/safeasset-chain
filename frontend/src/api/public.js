import { api, unwrap } from "@/lib/api";

export async function getPublicPassport(assetCode) {
  return unwrap(await api.get(`/public/assets/${assetCode}`));
}
