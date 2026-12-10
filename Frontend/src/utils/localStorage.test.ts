import { describe, it, expect, beforeEach } from "vitest";
import {
  getUserData,
  setUserData,
  removeUserData,
  clearAuthData,
} from "./localStorage";

describe("localStorage user-data helpers", () => {
  beforeEach(() => localStorage.clear());

  it("stores, reads, and removes user data", () => {
    setUserData({ _id: "u1", email: "a@b.com" });
    expect(getUserData()).toEqual({ _id: "u1", email: "a@b.com" });
    removeUserData();
    expect(getUserData()).toBeNull();
  });

  it("clearAuthData removes stored user data", () => {
    setUserData({ _id: "u1" });
    clearAuthData();
    expect(getUserData()).toBeNull();
  });

  it("returns null when stored user data is malformed JSON", () => {
    localStorage.setItem("data", "{not-json");
    expect(getUserData()).toBeNull();
  });
});
