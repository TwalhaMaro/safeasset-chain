import { fireEvent, render, screen } from "@testing-library/react";
import { MemoryRouter, Route, Routes } from "react-router-dom";
import { vi } from "vitest";
import { InspectionDetailsPage } from "@/pages/InspectionDetailsPage";

const {
  getInspection,
  getInspectionVerification,
  retryInspectionBlockchainProof,
  getAsset
} = vi.hoisted(() => ({
  getInspection: vi.fn(),
  getInspectionVerification: vi.fn(),
  retryInspectionBlockchainProof: vi.fn(),
  getAsset: vi.fn()
}));

vi.mock("@/api/inspections", () => ({
  getInspection,
  getInspectionVerification,
  retryInspectionBlockchainProof
}));

vi.mock("@/api/assets", () => ({
  getAsset
}));

vi.mock("@/providers/ToastProvider", () => ({
  useToast: () => ({
    success: vi.fn(),
    error: vi.fn()
  })
}));

const inspectionPayload = {
  id: 4,
  inspectionCode: "INSP-MED-004",
  assetId: 4,
  inspectionDate: "2026-07-01T11:15:00.000Z",
  condition: "SAFE",
  actionTaken: "Removed from active use pending filter replacement.",
  recommendations: "Replace intake filter and recalibrate flow sensor.",
  notes: "Output flow was below expected threshold.",
  nextInspectionDate: "2026-08-05T11:15:00.000Z",
  asset: {
    id: 4,
    assetCode: "MED-004",
    name: "Oxygen Concentrator"
  },
  technician: {
    fullName: "Field Technician"
  },
  blockchain: {
    canonicalVersion: "inspection-record-v1",
    hash: "0xdf55f6450000000000000000000000000000000000000000000000007918c605",
    status: "CONFIRMED",
    verificationStatus: "VERIFIED",
    transactionHash: "0x1111111111111111111111111111111111111111111111111111111111111111"
  }
};

test("refresh verification replaces stale VERIFIED state with TAMPERED", async () => {
  getInspection.mockResolvedValue(inspectionPayload);
  getInspectionVerification
    .mockResolvedValueOnce({
      inspectionCode: "INSP-MED-004",
      currentHash: "0xdf55f6450000000000000000000000000000000000000000000000007918c605",
      onChainHash: "0xdf55f6450000000000000000000000000000000000000000000000007918c605",
      match: true,
      status: "VERIFIED",
      blockchainStatus: "CONFIRMED",
      transactionHash: inspectionPayload.blockchain.transactionHash,
      blockNumber: 12,
      checkedAt: "2026-08-03T09:00:00.000Z"
    })
    .mockResolvedValueOnce({
      inspectionCode: "INSP-MED-004",
      currentHash: "0xb09a8cad000000000000000000000000000000000000000000000000ef9d6386",
      onChainHash: "0xdf55f6450000000000000000000000000000000000000000000000007918c605",
      match: false,
      status: "TAMPERED",
      blockchainStatus: "CONFIRMED",
      transactionHash: inspectionPayload.blockchain.transactionHash,
      blockNumber: 12,
      checkedAt: "2026-08-03T09:05:00.000Z"
    });

  render(
    <MemoryRouter
      initialEntries={["/inspections/4"]}
      future={{ v7_startTransition: true, v7_relativeSplatPath: true }}
    >
      <Routes>
        <Route path="/inspections/:id" element={<InspectionDetailsPage />} />
      </Routes>
    </MemoryRouter>
  );

  expect(await screen.findByText("INSP-MED-004")).toBeInTheDocument();
  expect(await screen.findByText(/^verified$/i)).toBeInTheDocument();

  fireEvent.click(screen.getByRole("button", { name: /refresh verification/i }));

  expect(await screen.findByText(/^tampered$/i)).toBeInTheDocument();
  expect(screen.getByText(/tampering detected/i)).toBeInTheDocument();
});
