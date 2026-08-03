import { beforeEach, describe, expect, test, vi } from "vitest";
import {
  ensureSepoliaNetwork,
  getWalletSnapshot,
  requestWalletConnection
} from "@/lib/blockchain";

describe("blockchain wallet helpers", () => {
  beforeEach(() => {
    delete window.ethereum;
  });

  test("getWalletSnapshot reports MetaMask unavailable when no provider exists", async () => {
    const snapshot = await getWalletSnapshot();

    expect(snapshot.available).toBe(false);
    expect(snapshot.account).toBe("");
    expect(snapshot.isCorrectNetwork).toBe(false);
  });

  test("requestWalletConnection returns a user-friendly error when MetaMask connection is rejected", async () => {
    window.ethereum = {
      request: vi.fn().mockRejectedValue({ code: 4001 })
    };

    await expect(requestWalletConnection()).rejects.toThrow(
      "MetaMask account connection was rejected."
    );
  });

  test("ensureSepoliaNetwork returns a user-friendly error when the network switch is rejected", async () => {
    window.ethereum = {
      request: vi
        .fn()
        .mockImplementation(({ method }) => {
          if (method === "eth_accounts") {
            return Promise.resolve(["0x95BFD6441B0dE882C6AEf16B0bdd08983717C4c7"]);
          }

          if (method === "eth_chainId") {
            return Promise.resolve("0x1");
          }

          if (method === "wallet_switchEthereumChain") {
            return Promise.reject({ code: 4001 });
          }

          return Promise.resolve(null);
        })
    };

    await expect(ensureSepoliaNetwork()).rejects.toThrow(
      "Sepolia network switch was rejected in MetaMask."
    );
  });
});
