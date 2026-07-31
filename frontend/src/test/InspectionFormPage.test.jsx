import { fireEvent, render, screen } from "@testing-library/react";
import { MemoryRouter, Route, Routes } from "react-router-dom";
import { vi } from "vitest";
import { InspectionFormPage } from "@/pages/InspectionFormPage";

vi.mock("@/api/assets", () => ({
  getAsset: vi.fn().mockResolvedValue({
    id: 1,
    assetCode: "FE-001",
    name: "Fire Extinguisher",
    status: "SAFE",
    category: "Safety"
  })
}));

vi.mock("@/api/inspections", () => ({
  createInspection: vi.fn()
}));

vi.mock("@/providers/ToastProvider", () => ({
  useToast: () => ({
    success: vi.fn(),
    error: vi.fn()
  })
}));

test("validates next inspection date in the inspection form", async () => {
  render(
    <MemoryRouter
      initialEntries={["/assets/1/inspect"]}
      future={{ v7_startTransition: true, v7_relativeSplatPath: true }}
    >
      <Routes>
        <Route path="/assets/:id/inspect" element={<InspectionFormPage />} />
      </Routes>
    </MemoryRouter>
  );

  expect(await screen.findByText(/record inspection for fire extinguisher/i)).toBeInTheDocument();

  const inspectionDate = document.getElementById("inspectionDate");
  const nextInspectionDate = document.getElementById("nextInspectionDate");

  expect(inspectionDate).toBeTruthy();
  expect(nextInspectionDate).toBeTruthy();

  fireEvent.change(inspectionDate, { target: { value: "2026-07-31" } });
  fireEvent.change(nextInspectionDate, { target: { value: "2026-07-30" } });

  expect(inspectionDate).toHaveValue("2026-07-31");
  expect(nextInspectionDate).toHaveValue("2026-07-30");

  fireEvent.submit(screen.getByRole("button", { name: /continue/i }).closest("form"));

  expect(await screen.findByText(/next inspection date must be later than inspection date/i)).toBeInTheDocument();
});
