import { render, screen } from "@testing-library/react";
import { MemoryRouter } from "react-router-dom";
import { QRCodeCard } from "@/components/ui/QRCodeCard";

test("renders a QR code and public passport link for the asset", () => {
  const { container } = render(
    <MemoryRouter future={{ v7_startTransition: true, v7_relativeSplatPath: true }}>
      <QRCodeCard assetCode="FE-001" />
    </MemoryRouter>
  );

  expect(screen.getByText("Public passport")).toBeInTheDocument();
  expect(screen.getByRole("link", { name: /open public view/i })).toHaveAttribute(
    "href",
    "/passport/FE-001"
  );
  expect(container.querySelector("svg")).not.toBeNull();
});
