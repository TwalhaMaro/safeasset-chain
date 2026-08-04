import { render, screen } from "@testing-library/react";
import { MemoryRouter, Route, Routes } from "react-router-dom";
import { beforeEach, vi } from "vitest";
import { PublicPassportPage } from "@/pages/PublicPassportPage";

const { getPublicPassport } = vi.hoisted(() => ({ getPublicPassport: vi.fn() }));

vi.mock("@/api/public", () => ({ getPublicPassport }));

const transactionHash = "0xaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaa";
const contractAddress = "0x755b738920e20d1140e1d3ea2f7dcb7b5c2f997c";
const proofHash = "0xbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbb";

function passport(status, overrides = {}) {
  return {
    assetCode: "FE-001",
    name: "Fire Extinguisher",
    category: "Safety",
    location: "Block A Corridor",
    department: "Facilities",
    status: "SAFE",
    integrity: {
      status,
      asset: { status: "VERIFIED" },
      latestInspection: {
        status,
        currentHash: proofHash,
        onChainHash: status === "UNAVAILABLE" ? null : proofHash,
        match: status === "VERIFIED" ? true : status === "TAMPERED" ? false : null,
        blockchainStatus: "CONFIRMED",
        transactionHash,
        transactionUrl: `https://sepolia.etherscan.io/tx/${transactionHash}`,
        blockNumber: 123,
        checkedAt: "2026-08-04T09:00:00.000Z",
        network: "Sepolia",
        contractAddress,
        contractUrl: `https://sepolia.etherscan.io/address/${contractAddress}`,
        ...overrides
      }
    },
    latestInspection: {
      inspectionCode: "INSP-FE-001",
      inspectionDate: "2026-06-01T09:00:00.000Z",
      nextInspectionDate: "2026-12-01T09:00:00.000Z",
      condition: "SAFE"
    },
    recentInspections: [
      {
        inspectionCode: "INSP-FE-001",
        inspectionDate: "2026-06-01T09:00:00.000Z",
        nextInspectionDate: "2026-12-01T09:00:00.000Z",
        condition: "SAFE"
      }
    ]
  };
}

function renderPage() {
  render(
    <MemoryRouter
      initialEntries={["/passport/FE-001"]}
      future={{ v7_startTransition: true, v7_relativeSplatPath: true }}
    >
      <Routes>
        <Route path="/passport/:assetCode" element={<PublicPassportPage />} />
      </Routes>
    </MemoryRouter>
  );
}

beforeEach(() => {
  getPublicPassport.mockReset();
});

test("renders a verified public inspection report with chain references", async () => {
  getPublicPassport.mockResolvedValue(passport("VERIFIED"));
  renderPage();

  expect(await screen.findByRole("heading", { name: "VERIFIED" })).toBeInTheDocument();
  expect(screen.getByText(/matches the immutable proof stored on Sepolia/i)).toBeInTheDocument();
  expect(screen.getByText(/^current database hash$/i)).toBeInTheDocument();
  expect(screen.getByText(/^sepolia blockchain hash$/i)).toBeInTheDocument();
  expect(screen.getByLabelText(/public passport QR code/i)).toBeInTheDocument();
  expect(screen.getByText(/technical verification details/i)).toBeInTheDocument();
});

test("renders tampering without changing the operational SAFE status", async () => {
  getPublicPassport.mockResolvedValue(
    passport("TAMPERED", {
      currentHash: "0xcccccccccccccccccccccccccccccccccccccccccccccccccccccccccccccccc",
      onChainHash: proofHash
    })
  );
  renderPage();

  expect(await screen.findByRole("heading", { name: "TAMPERING DETECTED" })).toBeInTheDocument();
  expect(screen.getAllByText(/^safe$/i).length).toBeGreaterThan(0);
  expect(screen.getByText(/no longer matches the immutable inspection proof/i)).toBeInTheDocument();
});

test("reports unavailable verification without labelling the record as tampered", async () => {
  getPublicPassport.mockResolvedValue(passport("UNAVAILABLE"));
  renderPage();

  expect(
    await screen.findByRole("heading", { name: "VERIFICATION TEMPORARILY UNAVAILABLE" })
  ).toBeInTheDocument();
  expect(screen.getByText(/could not be checked against Sepolia/i)).toBeInTheDocument();
  expect(screen.queryByText(/tampering detected/i)).not.toBeInTheDocument();
});
