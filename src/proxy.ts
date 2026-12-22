import { withAuth } from "next-auth/middleware";

// Optimistic check only: verifies the JWT cookie without touching the database.
// Pages and actions must still call getCurrentUser().
// /privacy and /terms-of-use are public (exact paths only), so they can be read before signing in.
export default withAuth({
  pages: { signIn: "/login" },
});

export const config = {
  matcher: ["/((?!api/auth|api/cron|_next/static|_next/image|favicon.ico|icon.png|login|privacy$|terms-of-use$|.*\\.(?:png|jpg)$).*)"],
};
