import axios from "axios";
import { getStoredToken } from "./storage";

let unauthorizedHandler = null;

export const api = axios.create({
  baseURL: import.meta.env.VITE_API_BASE_URL || "http://localhost:4000/api",
  timeout: 15000
});

api.interceptors.request.use((config) => {
  const token = getStoredToken();
  if (token) {
    config.headers.Authorization = `Bearer ${token}`;
  }

  return config;
});

api.interceptors.response.use(
  (response) => response,
  (error) => {
    if (error.response?.status === 401 && unauthorizedHandler) {
      unauthorizedHandler(error);
    }

    return Promise.reject(error);
  }
);

export function setUnauthorizedHandler(handler) {
  unauthorizedHandler = handler;
}

export function unwrap(response) {
  return response.data.data;
}

const blockchainErrorMessages = [
  {
    pattern: /AssetAlreadyRegistered|already (?:been )?registered/i,
    message: "This asset has already been registered on the blockchain."
  },
  {
    pattern: /InspectionAlreadyRecorded|inspection.*already (?:been )?recorded/i,
    message: "This inspection has already been recorded on the blockchain."
  },
  {
    pattern: /OnlyOwner|caller is not the owner/i,
    message: "The connected wallet is not authorized to perform this action."
  },
  {
    pattern: /OnlyAuthorizedTechnician/i,
    message: "The connected technician wallet is not authorized."
  },
  {
    pattern: /AssetAlreadyDecommissioned|decommissioned asset/i,
    message: "Blockchain proofs cannot be recorded for a decommissioned asset."
  },
  {
    pattern: /TechnicianAlreadyAuthorized/i,
    message: "This technician wallet is already authorized."
  },
  {
    pattern: /TechnicianNotAuthorized/i,
    message: "This technician wallet is not currently authorized."
  },
  {
    pattern: /UnknownAsset/i,
    message: "Register this asset on the blockchain before recording its inspection proof."
  }
];

export function getUserFacingErrorMessage(message, code, fallback) {
  const text = String(message || "").trim();

  if (code === 4001 || code === "ACTION_REJECTED" || /user rejected|request rejected/i.test(text)) {
    return "The wallet request was cancelled.";
  }

  if (code === "WRONG_CHAIN" || /network changed|wrong network|not connected to Sepolia/i.test(text)) {
    return "Switch MetaMask to the Sepolia network to continue.";
  }

  for (const entry of blockchainErrorMessages) {
    if (entry.pattern.test(text)) {
      return entry.message;
    }
  }

  if (
    code === "CALL_EXCEPTION" ||
    /execution reverted|could not coalesce error|missing revert data/i.test(text)
  ) {
    return "The blockchain transaction could not be completed.";
  }

  if (code === "NETWORK_ERROR" || /failed to fetch|network error|rpc.*unavailable/i.test(text)) {
    return "The blockchain verification service could not be reached. Please try again.";
  }

  if (
    code === "UNKNOWN_ERROR" ||
    code === "SERVER_ERROR" ||
    /json-rpc|ethers|could not detect network|invalid argument|unknown error/i.test(text)
  ) {
    return fallback;
  }

  return text || fallback;
}

export function getErrorMessage(error, fallback = "Something went wrong. Please try again.") {
  const apiError = error.response?.data?.error;
  const message = apiError?.message || error.shortMessage || error.reason || error.message;
  const code = apiError?.code || error.revert?.name || error.errorName || error.code;

  return getUserFacingErrorMessage(message, code, fallback);
}
