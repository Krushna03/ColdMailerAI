import { describe, it, expect } from "vitest";
import request from "supertest";
import { app } from "../app.js";
import { registerUser } from "./helpers.js";

describe("user registration", () => {
  it("registers a new user with a lowercase email and returns a token", async () => {
    const { res } = await registerUser({ email: "  Reg@Example.COM  " });
    expect(res.status).toBe(201);
    expect(res.body.success).toBe(true);
    expect(res.body.data.user.email).toBe("reg@example.com");
    expect(res.body.data.accessToken).toBeTruthy();
  });

  it("rejects a short password with 400", async () => {
    const res = await request(app)
      .post("/api/v1/user/register")
      .send({ username: "abc", email: "shortpw@example.com", password: "12" });
    expect(res.status).toBe(400);
    expect(res.body.success).toBe(false);
  });

  it("rejects a duplicate email with 409", async () => {
    await registerUser({ email: "dup@example.com" });
    const res = await request(app)
      .post("/api/v1/user/register")
      .send({ username: "second", email: "DUP@EXAMPLE.COM", password: "password123" });
    expect(res.status).toBe(409);
  });
});

describe("user login", () => {
  it("logs in with correct credentials", async () => {
    await registerUser({ email: "login@example.com", password: "password123" });
    const res = await request(app)
      .post("/api/v1/user/login")
      .send({ email: "LOGIN@EXAMPLE.COM", password: "password123" });
    expect(res.status).toBe(200);
    expect(res.body.data.accessToken).toBeTruthy();
    expect(res.body.data.user.email).toBe("login@example.com");
  });

  it("rejects a wrong password with 401", async () => {
    await registerUser({ email: "wrongpw@example.com", password: "password123" });
    const res = await request(app)
      .post("/api/v1/user/login")
      .send({ email: "wrongpw@example.com", password: "wrongpassword" });
    expect(res.status).toBe(401);
  });

  it("returns 404 for an unknown email", async () => {
    const res = await request(app)
      .post("/api/v1/user/login")
      .send({ email: "nobody@example.com", password: "password123" });
    expect(res.status).toBe(404);
  });
});

describe("current user + logout", () => {
  it("returns the current user for a valid token", async () => {
    const { token } = await registerUser({ email: "me@example.com" });
    const res = await request(app)
      .get("/api/v1/user/getCurrentUser")
      .set("Authorization", `Bearer ${token}`);
    expect(res.status).toBe(200);
    expect(res.body.data.email).toBe("me@example.com");
  });

  it("logs out a user with a valid token", async () => {
    const { token } = await registerUser({ email: "out@example.com" });
    const res = await request(app)
      .post("/api/v1/user/logout")
      .set("Authorization", `Bearer ${token}`);
    expect(res.status).toBe(200);
  });
});

function extractCookie(setCookieHeaders, name) {
  const match = (setCookieHeaders || []).find((c) => c.startsWith(`${name}=`));
  return match ? match.split(";")[0] : null;
}

describe("refresh token rotation (httpOnly cookies)", () => {
  it("never exposes refreshToken in JSON and rotates via httpOnly cookies", async () => {
    const { res: regRes } = await registerUser({ email: "refresh@example.com" });
    expect(regRes.body.data.refreshToken).toBeUndefined();

    const initialRefreshCookie = extractCookie(regRes.headers["set-cookie"], "refreshToken");
    expect(initialRefreshCookie).toBeTruthy();

    const refreshRes = await request(app)
      .post("/api/v1/user/refresh-token")
      .set("Cookie", [initialRefreshCookie]);

    expect(refreshRes.status).toBe(200);
    expect(refreshRes.body.success).toBe(true);
    expect(refreshRes.body.data).toBeUndefined();

    const rotatedAccessCookie = extractCookie(refreshRes.headers["set-cookie"], "accessToken");
    const rotatedRefreshCookie = extractCookie(refreshRes.headers["set-cookie"], "refreshToken");
    expect(rotatedAccessCookie).toBeTruthy();
    expect(rotatedRefreshCookie).toBeTruthy();

    // New accessToken cookie works for protected routes
    const meRes = await request(app)
      .get("/api/v1/user/getCurrentUser")
      .set("Cookie", [rotatedAccessCookie]);
    expect(meRes.status).toBe(200);
    expect(meRes.body.data.email).toBe("refresh@example.com");

    // Old refreshToken cookie is invalidated after rotation (if rotated token differs)
    if (rotatedRefreshCookie !== initialRefreshCookie) {
      const reuseRes = await request(app)
        .post("/api/v1/user/refresh-token")
        .set("Cookie", [initialRefreshCookie]);
      expect(reuseRes.status).toBe(401);
    }
  });

  it("rejects missing or invalid refreshToken cookies with 401", async () => {
    const missingRes = await request(app).post("/api/v1/user/refresh-token");
    expect(missingRes.status).toBe(401);

    const invalidRes = await request(app)
      .post("/api/v1/user/refresh-token")
      .set("Cookie", ["refreshToken=not.a.valid.jwt"]);
    expect(invalidRes.status).toBe(401);
  });

  it("invalidates refreshToken cookie on logout", async () => {
    const { res: regRes, token } = await registerUser({ email: "revoke@example.com" });
    const refreshCookie = extractCookie(regRes.headers["set-cookie"], "refreshToken");

    await request(app)
      .post("/api/v1/user/logout")
      .set("Authorization", `Bearer ${token}`);

    const afterLogoutRes = await request(app)
      .post("/api/v1/user/refresh-token")
      .set("Cookie", [refreshCookie]);
    expect(afterLogoutRes.status).toBe(401);
  });

  it("blocks cross-origin CSRF mutations when auth cookies are present", async () => {
    const { res: regRes } = await registerUser({ email: "csrf@example.com" });
    const refreshCookie = extractCookie(regRes.headers["set-cookie"], "refreshToken");

    const evilOriginRes = await request(app)
      .post("/api/v1/user/refresh-token")
      .set("Cookie", [refreshCookie])
      .set("Origin", "https://evil-attacker.example.com");
    expect(evilOriginRes.status).toBe(403);

    const trustedOriginRes = await request(app)
      .post("/api/v1/user/refresh-token")
      .set("Cookie", [refreshCookie])
      .set("Origin", "http://localhost:5173");
    expect(trustedOriginRes.status).toBe(200);
  });
});
