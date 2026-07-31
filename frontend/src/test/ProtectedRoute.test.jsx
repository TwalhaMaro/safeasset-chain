import { render, screen } from "@testing-library/react";
import { MemoryRouter, Route, Routes } from "react-router-dom";
import { vi } from "vitest";
import { ProtectedRoute } from "@/components/auth/ProtectedRoute";

const authState = vi.hoisted(() => ({
  value: {
    isLoading: false,
    isAuthenticated: false,
    user: null
  }
}));

vi.mock("@/providers/AuthProvider", () => ({
  useAuth: () => authState.value
}));

test("redirects unauthenticated users to login", () => {
  authState.value = {
    isLoading: false,
    isAuthenticated: false,
    user: null
  };

  render(
    <MemoryRouter
      initialEntries={["/dashboard"]}
      future={{ v7_startTransition: true, v7_relativeSplatPath: true }}
    >
      <Routes>
        <Route element={<ProtectedRoute roles={["ADMIN"]} />}>
          <Route path="/dashboard" element={<div>Secret dashboard</div>} />
        </Route>
        <Route path="/login" element={<div>Login screen</div>} />
      </Routes>
    </MemoryRouter>
  );

  expect(screen.getByText("Login screen")).toBeInTheDocument();
});
