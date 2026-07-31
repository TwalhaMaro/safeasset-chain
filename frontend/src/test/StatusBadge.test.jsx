import { render, screen } from "@testing-library/react";
import { StatusBadge } from "@/components/ui/StatusBadge";

test("renders an asset status badge", () => {
  render(<StatusBadge status="UNSAFE" />);

  expect(screen.getByText("Unsafe")).toBeInTheDocument();
});
