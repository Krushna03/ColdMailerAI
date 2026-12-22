import { Request, Response, NextFunction } from "express";

const MUTATING_METHODS = new Set(["POST", "PUT", "PATCH", "DELETE"]);

const CSRF_EXEMPT_PREFIXES = [
  "/api/v1/payment/webhook",
  "/api/v1/inbound/webhook",
  "/api/v1/inbound/push",
  "/api/v1/track/unsubscribe",
];

/**
 * Protects cookie-authenticated state-changing requests against CSRF
 * when using sameSite: "none" cookies across origins.
 */
export function createCsrfOriginMiddleware(allowedOrigins: string[]) {
  const allowedSet = new Set(
    allowedOrigins.map((origin) => origin.trim().replace(/\/+$/, "")).filter(Boolean)
  );

  return (req: Request, res: Response, next: NextFunction) => {
    if (!MUTATING_METHODS.has(req.method.toUpperCase())) {
      return next();
    }

    const reqPath = req.originalUrl?.split("?")[0] || req.path || "";
    if (CSRF_EXEMPT_PREFIXES.some((prefix) => reqPath.startsWith(prefix))) {
      return next();
    }

    const hasAuthCookies = Boolean(req.cookies?.accessToken || req.cookies?.refreshToken);
    if (!hasAuthCookies) {
      return next();
    }

    const originHeader = typeof req.headers.origin === "string"
      ? req.headers.origin.trim().replace(/\/+$/, "")
      : "";

    let requestOrigin = originHeader;
    if (!requestOrigin && typeof req.headers.referer === "string") {
      try {
        requestOrigin = new URL(req.headers.referer).origin;
      } catch {
        requestOrigin = "";
      }
    }

    if (requestOrigin) {
      if (allowedSet.has(requestOrigin)) {
        return next();
      }
      return res.status(403).json({
        success: false,
        message: "CSRF check failed: untrusted request origin.",
      });
    }

    // In production, require either a trusted Origin/Referer or an explicit XHR header
    if (
      process.env.NODE_ENV === "production" &&
      req.headers["x-requested-with"] !== "XMLHttpRequest"
    ) {
      return res.status(403).json({
        success: false,
        message: "CSRF check failed: missing Origin or X-Requested-With header.",
      });
    }

    return next();
  };
}
