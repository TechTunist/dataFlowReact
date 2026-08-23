/**
 * Pull a user-facing message out of a Clerk SDK error.
 * Mobile browsers often swallow `alert()` from async handlers, so callers
 * should render this in the page instead of alerting.
 */
export function getClerkErrorMessage(err, fallback = "Something went wrong. Please try again.") {
  const first = err?.errors?.[0];
  const fromClerk = first?.longMessage || first?.message;
  if (fromClerk) return fromClerk;
  if (err?.message && err.message !== "undefined") return err.message;
  return fallback;
}
