import { describe, it, expect } from "vitest";
import request from "supertest";
import { app } from "../app.js";
import { registerUser } from "./helpers.js";
import { getCookieOptions } from "../utils/cookie.js";

describe("public endpoints", () => {
  it("GET /health returns ok", async () => {
    const res = await request(app).get("/health");
    expect(res.status).toBe(200);
    expect(res.body.status).toBe("ok");
  });

  it("GET /api/v1/user/get-user-count returns a numeric count", async () => {
    const res = await request(app).get("/api/v1/user/get-user-count");
    expect(res.status).toBe(200);
    expect(res.body.success).toBe(true);
    expect(typeof res.body.data.totalUsers).toBe("number");
  });

  it("GET /api/v1/payment/plans returns a list of plans", async () => {
    const res = await request(app).get("/api/v1/payment/plans");
    expect(res.status).toBe(200);
    expect(res.body.success).toBe(true);
    expect(Array.isArray(res.body.data)).toBe(true);
  });

  it("GET /metrics requires authentication (401 without token, 200 with token)", async () => {
    const unauthRes = await request(app).get("/metrics");
    expect(unauthRes.status).toBe(401);

    const { token } = await registerUser();
    const authRes = await request(app)
      .get("/metrics")
      .set("Authorization", `Bearer ${token}`);
    expect(authRes.status).toBe(200);
    expect(authRes.body.success).toBe(true);
    expect(authRes.body.data).toHaveProperty("uptimeSeconds");
  });

  it("getCookieOptions uses sameSite=none and secure=true in production for cross-origin cookies", () => {
    const prevNodeEnv = process.env.NODE_ENV;
    const prevSameSite = process.env.COOKIE_SAME_SITE;
    delete process.env.COOKIE_SAME_SITE;

    try {
      process.env.NODE_ENV = "production";
      expect(getCookieOptions()).toEqual({
        httpOnly: true,
        secure: true,
        sameSite: "none",
      });

      process.env.NODE_ENV = "development";
      expect(getCookieOptions()).toEqual({
        httpOnly: true,
        secure: false,
        sameSite: "lax",
      });
    } finally {
      process.env.NODE_ENV = prevNodeEnv;
      if (prevSameSite !== undefined) {
        process.env.COOKIE_SAME_SITE = prevSameSite;
      }
    }
  });
});
