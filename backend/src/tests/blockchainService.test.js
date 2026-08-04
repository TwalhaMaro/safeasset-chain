process.env.NODE_ENV = "test";
process.env.SEPOLIA_RPC_URL = "http://127.0.0.1:8545";
process.env.CONTRACT_ADDRESS = "0x755b738920e20d1140e1d3ea2f7dcb7b5c2f997c";
process.env.EXPECTED_CHAIN_ID = "11155111";

const {
  assertExpectedContract,
  assertExpectedNetwork,
  assertSuccessfulReceipt,
  findInspectionRecordedEvent,
  validateTransactionHash
} = require("../services/blockchainService");

test("chain validation rejects a transaction from the wrong network", async () => {
  await expect(assertExpectedNetwork({ chainId: 1 })).rejects.toMatchObject({
    code: "WRONG_CHAIN",
    statusCode: 409
  });
});

test("contract validation rejects a transaction sent to another contract", () => {
  expect(() =>
    assertExpectedContract({ to: "0x1111111111111111111111111111111111111111" })
  ).toThrow("Transaction was not sent to the configured SafeAssetRegistry contract.");
});

test("transaction validation rejects malformed transaction hashes", () => {
  expect(() => validateTransactionHash("0x1234")).toThrow(
    "Enter a valid Ethereum transaction hash."
  );
});

test("receipt validation rejects reverted transactions", () => {
  expect(() => assertSuccessfulReceipt({ status: 0 })).toThrow("Transaction reverted on-chain.");
});

test("inspection event validation requires every canonical event argument", () => {
  const expected = {
    inspectionCode: "INSP-001",
    assetCode: "FE-001",
    recordHash: "0xaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaa",
    condition: "SAFE"
  };
  const logs = [
    {
      name: "InspectionRecorded",
      args: { ...expected, condition: "WARNING", timestamp: 1 }
    },
    {
      name: "InspectionRecorded",
      args: { ...expected, timestamp: 2 }
    }
  ];

  expect(findInspectionRecordedEvent(logs, expected)).toEqual(logs[1]);
  expect(findInspectionRecordedEvent(logs, { ...expected, assetCode: "OTHER" })).toBeUndefined();
});
