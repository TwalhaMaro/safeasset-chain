import { fireEvent, render, screen } from "@testing-library/react";
import { MemoryRouter, Route, Routes } from "react-router-dom";
import { vi } from "vitest";
import { AssetDetailsPage } from "@/pages/AssetDetailsPage";

const {
  getAsset,
  getAssetBlockchainStatus,
  getAssetInspections,
  getInspectionVerification
} = vi.hoisted(() => ({
  getAsset: vi.fn(),
  getAssetBlockchainStatus: vi.fn(),
  getAssetInspections: vi.fn(),
  getInspectionVerification: vi.fn()
}));

vi.mock("@/api/assets", () => ({
  getAsset,
  getAssetBlockchainStatus,
  getAssetInspections
}));

vi.mock("@/api/inspections", () => ({
  getInspectionVerification
}));

vi.mock("@/providers/AuthProvider", () => ({
  useAuth: () => ({ user: { role: "ADMIN" } })
}));

vi.mock("@/providers/ToastProvider", () => ({
  useToast: () => ({ success: vi.fn(), error: vi.fn() })
}));

const onChainHash = "0x1111111111111111111111111111111111111111111111111111111111111111";
const changedHash = "0x2222222222222222222222222222222222222222222222222222222222222222";
const asset = {
  id: 1,
  assetCode: "BLOCK-DEMO-001",
  name: "Main Building Fire Extinguisher",
  category: "Fire Safety Equipment",
  status: "SAFE",
  blockchain: {
    canonicalVersion: "asset-metadata-v1",
    hash: onChainHash,
    status: "CONFIRMED",
    verificationStatus: "VERIFIED",
    transactionHash: "0xaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaa"
  }
};

function blockchainStatus(verificationStatus, currentMetadataHash) {
  return {
    enabled: true,
    local: {
      currentMetadataHash,
      verificationStatus
    },
    onChain: {
      metadataHash: onChainHash
    }
  };
}

test("refreshing an asset proof replaces stale VERIFIED state with TAMPERED", async () => {
  getAsset.mockResolvedValue(asset);
  getAssetInspections.mockResolvedValue({ items: [] });
  getAssetBlockchainStatus
    .mockResolvedValueOnce(blockchainStatus("VERIFIED", onChainHash))
    .mockResolvedValueOnce(blockchainStatus("TAMPERED", changedHash));

  render(
    <MemoryRouter
      initialEntries={["/assets/1"]}
      future={{ v7_startTransition: true, v7_relativeSplatPath: true }}
    >
      <Routes>
        <Route path="/assets/:id" element={<AssetDetailsPage />} />
      </Routes>
    </MemoryRouter>
  );

  expect(await screen.findByText("Main Building Fire Extinguisher")).toBeInTheDocument();
  expect(await screen.findByText(/^verified$/i)).toBeInTheDocument();

  fireEvent.click(screen.getByRole("button", { name: /verify asset/i }));

  expect((await screen.findAllByText(/^tampering detected$/i)).length).toBeGreaterThan(0);
  expect(screen.getByText(/asset details no longer match the immutable proof/i)).toBeInTheDocument();
  expect(screen.getAllByText(/^on-chain proof$/i).length).toBeGreaterThan(0);
  expect(screen.getAllByText(/^current record fingerprint$/i).length).toBeGreaterThan(0);
});

test("shows latest inspection tampering independently from a verified asset proof", async () => {
  const inspection = {
    id: 11,
    inspectionCode: "INSP-20260804074914-SJ0E6Z",
    inspectionDate: "2026-08-04T07:49:14.000Z",
    condition: "SAFE",
    blockchain: {
      canonicalVersion: "inspection-record-v1",
      hash: onChainHash,
      status: "CONFIRMED",
      verificationStatus: "VERIFIED"
    }
  };

  getAsset.mockResolvedValue({
    ...asset,
    latestInspection: inspection
  });
  getAssetInspections.mockResolvedValue({ items: [inspection] });
  getAssetBlockchainStatus.mockResolvedValue(blockchainStatus("VERIFIED", onChainHash));
  getInspectionVerification.mockResolvedValue({
    inspectionCode: inspection.inspectionCode,
    currentHash: changedHash,
    onChainHash,
    match: false,
    status: "TAMPERED",
    blockchainStatus: "CONFIRMED"
  });

  render(
    <MemoryRouter
      initialEntries={["/assets/1"]}
      future={{ v7_startTransition: true, v7_relativeSplatPath: true }}
    >
      <Routes>
        <Route path="/assets/:id" element={<AssetDetailsPage />} />
      </Routes>
    </MemoryRouter>
  );

  expect(await screen.findByText(/^asset integrity verification$/i)).toBeInTheDocument();
  expect(screen.getByText(/^latest inspection integrity$/i)).toBeInTheDocument();
  expect(screen.getAllByText(/^verified$/i).length).toBeGreaterThan(0);
  expect(screen.getAllByText(/tampering detected/i).length).toBeGreaterThan(0);
  expect(screen.getByText(/inspection tampering detected/i)).toBeInTheDocument();
});
