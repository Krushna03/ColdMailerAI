import { describe, it, expect, vi } from "vitest";
import { ensureAuthenticated } from "./tokenValidation";

describe("ensureAuthenticated", () => {
  it("returns true when authenticated", () => {
    const logout = vi.fn();
    const ok = ensureAuthenticated(true, logout);
    expect(ok).toBe(true);
    expect(logout).not.toHaveBeenCalled();
  });

  it("calls logoutUser with missingMessage when not authenticated", () => {
    const logout = vi.fn();
    const ok = ensureAuthenticated(false, logout);
    expect(ok).toBe(false);
    expect(logout).toHaveBeenCalledWith("Authentication required. Please log in.");
  });

  it("uses custom missingMessage when provided", () => {
    const logout = vi.fn();
    const ok = ensureAuthenticated(false, logout, {
      missingMessage: "Please Login First",
    });
    expect(ok).toBe(false);
    expect(logout).toHaveBeenCalledWith("Please Login First");
  });
});
