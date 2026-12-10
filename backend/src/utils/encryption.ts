import crypto from "crypto";

const ALGORITHM = "aes-256-gcm";
const IV_LENGTH = 16; // 128-bit IV for AES-GCM

function deriveKeyFromSecret(secret: string): Buffer {
  const trimmed = secret.trim();
  if (trimmed.length === 64 && /^[0-9a-fA-F]+$/.test(trimmed)) {
    return Buffer.from(trimmed, "hex");
  }
  return crypto.createHash("sha256").update(trimmed).digest();
}

// Legacy fallback key derivation (pre-ENCRYPTION_KEY).
// Used only to decrypt and migrate legacy credentials when ENCRYPTION_KEY is first introduced.
function getLegacyFallbackKey(): Buffer | null {
  const baseSecret = process.env.ACCESS_TOKEN_SECRET;
  if (!baseSecret) return null;
  return crypto
    .createHash("sha256")
    .update(`coldmailer_master_key:${baseSecret}`)
    .digest();
}


// Derives the 32-byte AES-256-GCM master key from process.env.ENCRYPTION_KEY.
// In production, ENCRYPTION_KEY is mandatory to prevent coupling encryption at rest to JWT signing secret rotation.
function getMasterKey(): Buffer {
  const envKey = process.env.ENCRYPTION_KEY?.trim();

  if (envKey) {
    return deriveKeyFromSecret(envKey);
  }

  if (process.env.NODE_ENV === "production") {
    throw new Error("ENCRYPTION_KEY environment variable is required in production to encrypt/decrypt mailbox credentials.");
  }

  // Non-production fallback for local dev / tests when ENCRYPTION_KEY is not set
  const baseSecret = process.env.ACCESS_TOKEN_SECRET || "coldmailer-default-aes-key-salt-2026";
  
  return crypto
    .createHash("sha256")
    .update(`coldmailer_master_key:${baseSecret}`)
    .digest();
}

export interface EncryptedPayload {
  encryptedData: string;
  iv: string;
  authTag: string;
  algorithm: string;
  keyVersion: number;
}


// Encrypts arbitrary text or JSON object using AES-256-GCM.
// Returns { encryptedData, iv, authTag, algorithm, keyVersion } 
export function encryptCredential(plainTextOrObject: any): EncryptedPayload {
  if (plainTextOrObject === undefined || plainTextOrObject === null) {
    throw new Error("Cannot encrypt empty data");
  }

  const masterKey = getMasterKey();
  const iv = crypto.randomBytes(IV_LENGTH);
  const cipher = crypto.createCipheriv(ALGORITHM, masterKey, iv);

  const payload =
    typeof plainTextOrObject === "string"
      ? plainTextOrObject
      : JSON.stringify(plainTextOrObject);

  let encrypted = cipher.update(payload, "utf8", "hex");
  encrypted += cipher.final("hex");
  const authTag = cipher.getAuthTag().toString("hex");

  return {
    encryptedData: encrypted,
    iv: iv.toString("hex"),
    authTag,
    algorithm: ALGORITHM,
    keyVersion: 1,
  };
}

export interface DecryptParams {
  encryptedData: string;
  iv: string;
  authTag: string;
}

function decryptWithKey(
  { encryptedData, iv, authTag }: DecryptParams,
  key: Buffer
): any {
  const decipher = crypto.createDecipheriv(
    ALGORITHM,
    key,
    Buffer.from(iv, "hex")
  );

  decipher.setAuthTag(Buffer.from(authTag, "hex"));

  let decrypted = decipher.update(encryptedData, "hex", "utf8");
  decrypted += decipher.final("utf8");

  try {
    return JSON.parse(decrypted);
  } catch {
    return decrypted;
  }
}


// Decrypts AES-256-GCM payload and reports whether a legacy fallback key was used
// so callers can lazily re-encrypt with ENCRYPTION_KEY.
export function decryptCredentialWithMeta(params: DecryptParams): {
  data: any;
  usedLegacyKey: boolean;
} {
  if (!params.encryptedData || !params.iv || !params.authTag) {
    throw new Error("Missing encryptedData, iv, or authTag for decryption");
  }

  const masterKey = getMasterKey();

  try {
    return {
      data: decryptWithKey(params, masterKey),
      usedLegacyKey: false,
    };
  } catch (primaryErr) {
    // If ENCRYPTION_KEY is configured, try legacy ACCESS_TOKEN_SECRET-derived key for migration
    if (process.env.ENCRYPTION_KEY?.trim()) {
      const legacyKey = getLegacyFallbackKey();

      if (legacyKey && !legacyKey.equals(masterKey)) {
        try {
          return {
            data: decryptWithKey(params, legacyKey),
            usedLegacyKey: true,
          };
        } catch {
          // Fall through and throw primary error
        }
      }
    }
    throw primaryErr;
  }
}


// Decrypts AES-256-GCM payload using provided IV and authTag.
// Throws an error if ciphertext or tag was tampered with.
export function decryptCredential(params: DecryptParams): any {
  return decryptCredentialWithMeta(params).data;
}
