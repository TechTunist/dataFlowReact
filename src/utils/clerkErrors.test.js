import { getClerkErrorMessage } from "./clerkErrors";

describe("getClerkErrorMessage", () => {
  test("prefers Clerk longMessage, then message", () => {
    expect(
      getClerkErrorMessage({
        errors: [{ longMessage: "Please complete the CAPTCHA.", message: "captcha_invalid" }],
      })
    ).toBe("Please complete the CAPTCHA.");
    expect(getClerkErrorMessage({ errors: [{ message: "Password is too short." }] })).toBe(
      "Password is too short."
    );
  });

  test("falls back to Error.message then the default", () => {
    expect(getClerkErrorMessage(new Error("Network request failed"))).toBe("Network request failed");
    expect(getClerkErrorMessage({})).toBe("Something went wrong. Please try again.");
    expect(getClerkErrorMessage(null, "Try again")).toBe("Try again");
  });
});
