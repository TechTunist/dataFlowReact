import { fireEvent, render, screen, waitFor } from "@testing-library/react";
import { MemoryRouter } from "react-router-dom";
import { ThemeProvider, createTheme } from "@mui/material/styles";
import LoginSignup from "./index";

const mockSetActive = jest.fn();
const mockNavigate = jest.fn();
const mockUseSignUp = jest.fn();
const mockUseSignIn = jest.fn();
const mockUseAuth = jest.fn();

jest.mock("@clerk/clerk-react", () => ({
  useSignUp: () => mockUseSignUp(),
  useSignIn: () => mockUseSignIn(),
  useAuth: () => mockUseAuth(),
}));

jest.mock("react-router-dom", () => ({
  ...jest.requireActual("react-router-dom"),
  useNavigate: () => mockNavigate,
}));

jest.mock("../../components/marketing/LoginSignupPulse", () => () => null);
jest.mock("../../utils/plausibleEvents", () => ({
  trackSignupStarted: jest.fn(),
  trackSignupCompleted: jest.fn(),
}));
jest.mock("../../utils/newsletterOptIn", () => ({
  applyNewsletterOptIn: jest.fn(),
  setPendingNewsletterOptIn: jest.fn(),
}));

const mockHardReload = jest.fn();
const mockUseClerkLoadRecovery = jest.fn(() => ({
  stuck: false,
  hardReload: mockHardReload,
}));
jest.mock("../../hooks/useClerkLoadRecovery", () => ({
  useClerkLoadRecovery: (...args) => mockUseClerkLoadRecovery(...args),
}));

const theme = createTheme({ palette: { mode: "dark" } });

function renderSignup(path = "/login-signup?mode=signup") {
  return render(
    <ThemeProvider theme={theme}>
      <MemoryRouter initialEntries={[path]}>
        <LoginSignup />
      </MemoryRouter>
    </ThemeProvider>
  );
}

function clerkReadyState(overrides = {}) {
  const signUp = {
    create: jest.fn(),
    prepareEmailAddressVerification: jest.fn(),
    attemptEmailAddressVerification: jest.fn(),
    authenticateWithRedirect: jest.fn(),
    ...overrides.signUp,
  };
  mockUseSignUp.mockReturnValue({ signUp, setActive: mockSetActive });
  mockUseSignIn.mockReturnValue({
    signIn: { create: jest.fn(), authenticateWithRedirect: jest.fn() },
  });
  mockUseAuth.mockReturnValue({
    isLoaded: true,
    isSignedIn: false,
    getToken: jest.fn(),
    ...overrides.auth,
  });
  return { signUp };
}

describe("LoginSignup email path", () => {
  beforeEach(() => {
    jest.clearAllMocks();
    window.alert = jest.fn();
    mockUseClerkLoadRecovery.mockReturnValue({
      stuck: false,
      hardReload: mockHardReload,
    });
  });

  test("shows captcha widget and allows create when Clerk is ready", () => {
    clerkReadyState();
    const { container } = renderSignup();
    expect(container.querySelector("#clerk-captcha")).not.toBeNull();
    expect(screen.getByRole("button", { name: "Create account" })).toBeEnabled();
  });

  test("hard-reloads when Clerk stays unloaded on mobile", () => {
    mockUseSignUp.mockReturnValue({ signUp: undefined, setActive: mockSetActive });
    mockUseSignIn.mockReturnValue({ signIn: undefined });
    mockUseAuth.mockReturnValue({ isLoaded: false, isSignedIn: false, getToken: jest.fn() });
    mockUseClerkLoadRecovery.mockReturnValue({
      stuck: true,
      hardReload: mockHardReload,
    });
    renderSignup();
    fireEvent.click(screen.getByRole("button", { name: "Reload" }));
    expect(mockHardReload).toHaveBeenCalled();
  });

  test("does not silently no-op before Clerk loads", () => {
    mockUseSignUp.mockReturnValue({ signUp: undefined, setActive: mockSetActive });
    mockUseSignIn.mockReturnValue({ signIn: undefined });
    mockUseAuth.mockReturnValue({ isLoaded: false, isSignedIn: false, getToken: jest.fn() });
    renderSignup();
    const submit = screen.getByRole("button", { name: "Loading..." });
    expect(submit).toBeDisabled();
    expect(window.alert).not.toHaveBeenCalled();
  });

  test("shows Clerk errors on the page instead of alert()", async () => {
    const { signUp } = clerkReadyState();
    signUp.create.mockRejectedValue({
      errors: [{ longMessage: "Please complete the CAPTCHA.", message: "captcha_invalid" }],
    });
    renderSignup();

    fireEvent.change(screen.getByPlaceholderText("Email address"), {
      target: { value: "friend@example.com" },
    });
    fireEvent.change(screen.getByPlaceholderText("Password"), {
      target: { value: "a-strong-password-1" },
    });
    fireEvent.change(screen.getByPlaceholderText("Confirm password"), {
      target: { value: "a-strong-password-1" },
    });
    fireEvent.click(screen.getByRole("button", { name: "Create account" }));

    expect(await screen.findByRole("alert")).toHaveTextContent("Please complete the CAPTCHA.");
    expect(window.alert).not.toHaveBeenCalled();
    expect(signUp.create).toHaveBeenCalledWith({
      emailAddress: "friend@example.com",
      password: "a-strong-password-1",
    });
  });

  test("moves to email verification after a successful create", async () => {
    const { signUp } = clerkReadyState();
    signUp.create.mockResolvedValue({ status: "missing_requirements" });
    signUp.prepareEmailAddressVerification.mockResolvedValue({});
    renderSignup();

    fireEvent.change(screen.getByPlaceholderText("Email address"), {
      target: { value: "friend@example.com" },
    });
    fireEvent.change(screen.getByPlaceholderText("Password"), {
      target: { value: "a-strong-password-1" },
    });
    fireEvent.change(screen.getByPlaceholderText("Confirm password"), {
      target: { value: "a-strong-password-1" },
    });
    fireEvent.click(screen.getByRole("button", { name: "Create account" }));

    await waitFor(() => {
      expect(signUp.prepareEmailAddressVerification).toHaveBeenCalledWith({
        strategy: "email_code",
      });
    });
    expect(screen.getByText("Verify Your Email")).toBeInTheDocument();
    expect(window.alert).not.toHaveBeenCalled();
  });
});
