import { render, screen } from "@testing-library/react";
import SSOCallback from "./SSOCallback";

jest.mock("@clerk/clerk-react", () => ({
  AuthenticateWithRedirectCallback: () => <div data-testid="clerk-sso-callback" />,
}));

jest.mock("../../components/AppBootScreen", () => ({ message }) => (
  <div data-testid="sso-boot">{message}</div>
));

describe("SSOCallback", () => {
  test("mounts Clerk redirect handler and captcha widget", () => {
    const { container } = render(<SSOCallback />);
    expect(screen.getByTestId("clerk-sso-callback")).toBeInTheDocument();
    expect(screen.getByTestId("sso-boot")).toHaveTextContent("Finishing sign-in...");
    expect(container.querySelector("#clerk-captcha")).not.toBeNull();
  });
});
