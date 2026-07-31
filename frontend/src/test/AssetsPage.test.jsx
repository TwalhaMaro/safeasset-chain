import { render, screen, waitFor } from "@testing-library/react";
import { MemoryRouter } from "react-router-dom";
import { vi } from "vitest";
import { AssetsPage } from "@/pages/AssetsPage";

const listAssetsSpy = vi.fn();

vi.mock("@/api/assets", () => ({
  listAssets: (...args) => listAssetsSpy(...args)
}));

vi.mock("@/providers/AuthProvider", () => ({
  useAuth: () => ({
    user: { role: "ADMIN" }
  })
}));

test("shows loading state before asset data resolves", async () => {
  listAssetsSpy.mockImplementation(() => new Promise(() => {}));

  render(
    <MemoryRouter future={{ v7_startTransition: true, v7_relativeSplatPath: true }}>
      <AssetsPage />
    </MemoryRouter>
  );

  expect(document.querySelector(".animate-pulse")).toBeTruthy();
});

test("shows an error state when asset loading fails", async () => {
  listAssetsSpy.mockRejectedValueOnce(new Error("Network unavailable"));

  render(
    <MemoryRouter future={{ v7_startTransition: true, v7_relativeSplatPath: true }}>
      <AssetsPage />
    </MemoryRouter>
  );

  await waitFor(() => {
    expect(screen.getByText(/assets unavailable/i)).toBeInTheDocument();
  });
});
