import { render, screen } from "@testing-library/react";
import { MemoryRouter, Route, Routes } from "react-router-dom";
import { vi } from "vitest";
import { PublicPassportPage } from "@/pages/PublicPassportPage";

vi.mock("@/api/public", () => ({
  getPublicPassport: vi.fn().mockResolvedValue({
    assetCode: "FE-001",
    name: "Fire Extinguisher",
    category: "Safety",
    location: "Block A Corridor",
    department: "Facilities",
    status: "SAFE",
    integrity: {
      status: "TAMPERED",
      asset: {
        status: "VERIFIED"
      },
      latestInspection: {
        status: "TAMPERED"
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
  })
}));

test("renders the public asset passport without authentication", async () => {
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

  expect(await screen.findByText(/institutional asset passport/i)).toBeInTheDocument();
  expect(
    screen.getAllByText(/operational records remain in the institution's equipment-management database/i).length
  ).toBeGreaterThan(0);
  expect(screen.getByText("Fire Extinguisher")).toBeInTheDocument();
  expect(screen.getByText(/^operational status$/i)).toBeInTheDocument();
  expect(screen.getByText(/^asset integrity status$/i)).toBeInTheDocument();
  expect(screen.getByText(/^latest inspection integrity$/i)).toBeInTheDocument();
  expect(screen.getAllByText(/^verified$/i).length).toBeGreaterThan(0);
  expect(screen.getAllByText(/tampering detected/i).length).toBeGreaterThan(0);
});
