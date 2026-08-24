import { describe, expect, test } from "vitest";
import { getErrorMessage, getUserFacingErrorMessage } from "@/lib/api";

describe("user-facing blockchain errors", () => {
  test("translates a cancelled MetaMask request", () => {
    expect(
      getErrorMessage({ code: "ACTION_REJECTED", message: "user rejected action" })
    ).toBe("The wallet request was cancelled.");
  });

  test("translates a wrong-network error", () => {
    expect(getUserFacingErrorMessage("wrong network", "WRONG_CHAIN", "fallback")).toBe(
      "Switch MetaMask to the Sepolia network to continue."
    );
  });

  test("translates known contract reverts", () => {
    expect(getUserFacingErrorMessage("AssetAlreadyRegistered", null, "fallback")).toBe(
      "This asset has already been registered on the blockchain."
    );
  });

  test("does not expose unknown provider internals", () => {
    expect(
      getUserFacingErrorMessage(
        "unknown error from JsonRpcProvider internals",
        "UNKNOWN_ERROR",
        "The request could not be completed."
      )
    ).toBe("The request could not be completed.");
  });
});
