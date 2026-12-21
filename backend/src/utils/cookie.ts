import { CookieOptions } from "express";

export const getCookieOptions = (): CookieOptions => {
  const isProduction = process.env.NODE_ENV === "production";
  const configuredSameSite = process.env.COOKIE_SAME_SITE?.toLowerCase();

  let sameSite: CookieOptions["sameSite"] = isProduction ? "none" : "lax";
  
  if (
    configuredSameSite === "strict" ||
    configuredSameSite === "lax" ||
    configuredSameSite === "none"
  ) {
    sameSite = configuredSameSite;
  }

  // Browsers require Secure=true whenever SameSite=None
  const secure = isProduction || sameSite === "none";

  return { httpOnly: true, secure, sameSite };
};
