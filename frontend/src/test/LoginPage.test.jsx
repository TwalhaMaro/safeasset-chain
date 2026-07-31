import { fireEvent, render, screen, waitFor } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { createMemoryRouter, RouterProvider } from "react-router-dom";
import { vi } from "vitest";
import { LoginPage } from "@/pages/LoginPage";

const loginSpy = vi.fn();
const successSpy = vi.fn();

vi.mock("@/providers/AuthProvider", () => ({
  useAuth: () => ({
    login: loginSpy,
    isAuthenticated: false,
    isLoading: false
  })
}));

vi.mock("@/providers/ToastProvider", () => ({
  useToast: () => ({
    success: successSpy
  })
}));

function renderPage() {
  const router = createMemoryRouter(
    [
      { path: "/login", element: <LoginPage /> },
      { path: "/dashboard", element: <div>Dashboard reached</div> }
    ],
    {
      initialEntries: ["/login"],
      future: {
        v7_relativeSplatPath: true
      }
    }
  );

  render(<RouterProvider router={router} future={{ v7_startTransition: true }} />);
  return router;
}

beforeEach(() => {
  loginSpy.mockReset();
  successSpy.mockReset();
});

test("validates the login form before submission", async () => {
  renderPage();
  const user = userEvent.setup();

  await user.click(screen.getByRole("button", { name: /^sign in$/i }));

  expect(await screen.findByText(/enter a valid email address/i)).toBeInTheDocument();
  expect(screen.getByText(/password must contain at least 8 characters/i)).toBeInTheDocument();
});

test("completes a successful authentication flow with mocked auth", async () => {
  loginSpy.mockResolvedValue({ id: 1 });
  renderPage();

  const email = screen.getByLabelText(/^email address$/i);
  const password = screen.getByLabelText(/^password$/i);
  fireEvent.change(email, { target: { value: "admin@safeasset.local" } });
  fireEvent.change(password, { target: { value: "AdminPass123!" } });

  expect(email).toHaveValue("admin@safeasset.local");
  expect(password).toHaveValue("AdminPass123!");

  fireEvent.submit(screen.getByRole("button", { name: /^sign in$/i }).closest("form"));

  await waitFor(() => {
    expect(loginSpy).toHaveBeenCalledWith({
      email: "admin@safeasset.local",
      password: "AdminPass123!"
    });
  });
  expect(await screen.findByText("Dashboard reached")).toBeInTheDocument();
});
