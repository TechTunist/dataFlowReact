import { AuthenticateWithRedirectCallback } from "@clerk/clerk-react";
import AppBootScreen from "../../components/AppBootScreen";

const SIGN_IN = "/login-signup?mode=signin";
const SIGN_UP = "/login-signup?mode=signup";
const AFTER_AUTH = "/dashboard?welcome=1";

/**
 * Completes Clerk's OAuth redirect handshake.
 * Google signup/sign-in sends users here; without this page the session is
 * never created and the app catch-all silently bounces them to the homepage.
 */
export default function SSOCallback() {
  return (
    <>
      <div
        id="clerk-captcha"
        data-cl-theme="dark"
        data-cl-size="flexible"
        style={{
          position: "fixed",
          left: 16,
          right: 16,
          bottom: 24,
          zIndex: 20,
          display: "flex",
          justifyContent: "center",
        }}
      />
      <AuthenticateWithRedirectCallback
        signInUrl={SIGN_IN}
        signUpUrl={SIGN_UP}
        continueSignUpUrl={SIGN_UP}
        verifyEmailAddressUrl={SIGN_UP}
        firstFactorUrl={SIGN_IN}
        secondFactorUrl={SIGN_IN}
        resetPasswordUrl={SIGN_IN}
        signInFallbackRedirectUrl={AFTER_AUTH}
        signUpFallbackRedirectUrl={AFTER_AUTH}
      />
      <AppBootScreen message="Finishing sign-in..." />
    </>
  );
}
