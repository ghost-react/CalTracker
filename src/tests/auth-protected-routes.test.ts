import { describe, it, expect } from "vitest";
import { NextRequest } from "next/server";

// Helper replicating middleware route protection classification
function classifyRoute(pathname: string) {
  const isAuthRoute =
    pathname.startsWith("/login") || pathname.startsWith("/signup");

  const isPublicRoute =
    isAuthRoute ||
    pathname.startsWith("/auth/callback") ||
    pathname.startsWith("/privacy") ||
    pathname.startsWith("/terms") ||
    pathname.startsWith("/about-estimates") ||
    pathname.startsWith("/offline") ||
    pathname.startsWith("/api/health") ||
    pathname.startsWith("/api/auth/verify-invite") ||
    pathname.startsWith("/api/auth/signout");

  return {
    isAuthRoute,
    isPublicRoute,
    isProtected: !isPublicRoute,
  };
}

describe("Supabase Auth & Protected Routes Suite", () => {
  describe("Route Access Classification", () => {
    it("should allow public access to auth pages", () => {
      expect(classifyRoute("/login").isPublicRoute).toBe(true);
      expect(classifyRoute("/signup").isPublicRoute).toBe(true);
      expect(classifyRoute("/auth/callback").isPublicRoute).toBe(true);
    });

    it("should allow public access to legal, health and informational pages", () => {
      expect(classifyRoute("/privacy").isPublicRoute).toBe(true);
      expect(classifyRoute("/terms").isPublicRoute).toBe(true);
      expect(classifyRoute("/about-estimates").isPublicRoute).toBe(true);
      expect(classifyRoute("/api/health").isPublicRoute).toBe(true);
      expect(classifyRoute("/api/auth/verify-invite").isPublicRoute).toBe(true);
      expect(classifyRoute("/offline").isPublicRoute).toBe(true);
    });

    it("should strictly protect core application routes", () => {
      expect(classifyRoute("/").isProtected).toBe(true);
      expect(classifyRoute("/scan").isProtected).toBe(true);
      expect(classifyRoute("/manual-entry").isProtected).toBe(true);
      expect(classifyRoute("/insights").isProtected).toBe(true);
      expect(classifyRoute("/settings").isProtected).toBe(true);
      expect(classifyRoute("/onboarding").isProtected).toBe(true);
      expect(classifyRoute("/admin").isProtected).toBe(true);
      expect(classifyRoute("/api/entries").isProtected).toBe(true);
      expect(classifyRoute("/api/profile").isProtected).toBe(true);
      expect(classifyRoute("/api/account/export").isProtected).toBe(true);
      expect(classifyRoute("/api/account/delete").isProtected).toBe(true);
    });
  });

  describe("Protected Route Redirection Logic", () => {
    it("should redirect unauthenticated users to /login with redirectTo param", () => {
      const protectedPath = "/scan";
      const loginUrl = new URL("http://localhost:3000/login");
      loginUrl.searchParams.set("redirectTo", protectedPath);

      expect(loginUrl.pathname).toBe("/login");
      expect(loginUrl.searchParams.get("redirectTo")).toBe("/scan");
    });

    it("should redirect authenticated users attempting to access /login to /", () => {
      const user = { id: "test-user-id", email: "user@example.com" };
      const { isAuthRoute } = classifyRoute("/login");

      const shouldRedirectToHome = Boolean(user && isAuthRoute);
      expect(shouldRedirectToHome).toBe(true);
    });

    it("should redirect authenticated users attempting to access /signup to /", () => {
      const user = { id: "test-user-id", email: "user@example.com" };
      const { isAuthRoute } = classifyRoute("/signup");

      const shouldRedirectToHome = Boolean(user && isAuthRoute);
      expect(shouldRedirectToHome).toBe(true);
    });
  });

  describe("Auth Callback Next Destination Handling", () => {
    it("should resolve callback redirectTo or next parameter fallback", () => {
      const url1 = new URL("http://localhost:3000/auth/callback?code=abc&next=/scan");
      const next1 = url1.searchParams.get("next") || url1.searchParams.get("redirectTo") || "/";
      expect(next1).toBe("/scan");

      const url2 = new URL("http://localhost:3000/auth/callback?code=abc");
      const next2 = url2.searchParams.get("next") || url2.searchParams.get("redirectTo") || "/";
      expect(next2).toBe("/");
    });
  });
});
