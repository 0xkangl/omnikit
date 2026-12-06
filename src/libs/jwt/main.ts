import {
  decodeJwt,
  decodeProtectedHeader,
  errors,
  jwtVerify,
  SignJWT,
  importSPKI,
  importPKCS8,
  type JWTPayload,
} from "jose";

// --- Types ---

export type JwtAlgorithm =
  | "HS256"
  | "HS384"
  | "HS512"
  | "RS256"
  | "RS384"
  | "RS512"
  | "PS256"
  | "PS384"
  | "PS512"
  | "ES256"
  | "ES384"
  | "ES512";

export interface DecodedJwt {
  header: Record<string, unknown>;
  payload: Record<string, unknown>;
  signatureBase64Url: string;
}

export interface VerifyResult {
  valid: boolean;
  signature: "verified" | "failed" | "unverified";
  expiration?: "unexpired" | "expired" | "invalid";
  notBefore?: "active" | "pending" | "invalid";
  error?: string;
}

export interface EncodeResult {
  token: string;
  error?: string;
}

// --- Constants ---

export const JWT_ALGORITHMS: { group: string; algos: JwtAlgorithm[] }[] = [
  { group: "HMAC", algos: ["HS256", "HS384", "HS512"] },
  { group: "RSA", algos: ["RS256", "RS384", "RS512"] },
  { group: "RSA-PSS", algos: ["PS256", "PS384", "PS512"] },
  { group: "ECDSA", algos: ["ES256", "ES384", "ES512"] },
];

export const ALL_ALGORITHMS: JwtAlgorithm[] = JWT_ALGORITHMS.flatMap((g) => g.algos);

// --- Decode ---

export function decode(token: string): DecodedJwt | null {
  try {
    const parts = token.split(".");
    if (parts.length !== 3) return null;

    const header = decodeProtectedHeader(token) as Record<string, unknown>;
    const payload = decodeJwt(token) as Record<string, unknown>;
    const signatureBase64Url = parts[2];

    return { header, payload, signatureBase64Url };
  } catch {
    return null;
  }
}

// --- PEM Format Pre-check ---

function assertPemHeader(pem: string, expected: "PUBLIC KEY" | "PRIVATE KEY"): void {
  const match = pem.match(/-----BEGIN ([^-]+)-----/);
  if (!match) throw new Error("errors.invalidPemFormat");

  const header = match[1];

  if (header === expected) return;

  if (header === "RSA PRIVATE KEY" || header === "RSA PUBLIC KEY") {
    throw new Error("errors.pkcs1NotSupported");
  }
  if (header === "EC PRIVATE KEY") {
    throw new Error("errors.sec1NotSupported");
  }
  if (header === "ENCRYPTED PRIVATE KEY") {
    throw new Error("errors.encryptedKeyNotSupported");
  }
  if (header === "CERTIFICATE") {
    throw new Error("errors.certNotSupported");
  }

  if (expected === "PUBLIC KEY" && header === "PRIVATE KEY") {
    throw new Error("errors.expectedPublic");
  }
  if (expected === "PRIVATE KEY" && header === "PUBLIC KEY") {
    throw new Error("errors.expectedPrivate");
  }

  throw new Error("errors.invalidPemFormat");
}

// --- Key Loading ---

function loadHmacKey(secret: string): Uint8Array {
  return new TextEncoder().encode(secret);
}

async function loadKeyForVerify(key: string, alg: JwtAlgorithm): Promise<CryptoKey | Uint8Array> {
  if (alg.startsWith("H")) return loadHmacKey(key);
  assertPemHeader(key, "PUBLIC KEY");
  return importSPKI(key, alg);
}

async function loadKeyForSign(key: string, alg: JwtAlgorithm): Promise<CryptoKey | Uint8Array> {
  if (alg.startsWith("H")) return loadHmacKey(key);
  assertPemHeader(key, "PRIVATE KEY");
  return importPKCS8(key, alg);
}

// --- Error Mapping ---

function mapJoseError(e: unknown): string {
  if (e instanceof Error) {
    // If the error message is already a translation key, return it directly
    if (e.message.startsWith("errors.")) return e.message;
    return "errors.invalidKey";
  }
  return "errors.invalidKey";
}

// --- Verify ---

function signedTimeStatus(
  { exp, nbf }: JWTPayload,
  now: number
): Pick<VerifyResult, "expiration" | "notBefore"> {
  const status: Pick<VerifyResult, "expiration" | "notBefore"> = {};
  if (exp !== undefined) {
    status.expiration = typeof exp !== "number" ? "invalid" : exp <= now ? "expired" : "unexpired";
  }
  if (nbf !== undefined) {
    status.notBefore = typeof nbf !== "number" ? "invalid" : nbf > now ? "pending" : "active";
  }
  return status;
}

export async function verify(token: string, key: string, alg: JwtAlgorithm): Promise<VerifyResult> {
  // Defensive: alg=none blocked at UI layer, but reject here too
  if ((alg as string) === "none") {
    return { valid: false, signature: "unverified", error: "errors.algNoneRejected" };
  }

  let cryptoKey: CryptoKey | Uint8Array;
  try {
    cryptoKey = await loadKeyForVerify(key, alg);
  } catch (e) {
    return { valid: false, signature: "unverified", error: mapJoseError(e) };
  }

  const currentDate = new Date();
  const now = Math.floor(currentDate.getTime() / 1000);
  try {
    const { payload } = await jwtVerify(token, cryptoKey, { algorithms: [alg], currentDate });
    return { valid: true, signature: "verified", ...signedTimeStatus(payload, now) };
  } catch (e) {
    // jose authenticates the token before validating its claims.
    if (e instanceof errors.JWTExpired || e instanceof errors.JWTClaimValidationFailed) {
      return {
        valid: false,
        signature: "verified",
        ...signedTimeStatus(e.payload, now),
        ...(e.claim === "iat" && { error: "errors.invalidIssuedAt" }),
      };
    }
    if (e instanceof errors.JWSSignatureVerificationFailed) {
      return { valid: false, signature: "failed", error: "verifyFailed" };
    }
    if (e instanceof errors.JOSEAlgNotAllowed) {
      const error =
        decodeProtectedHeader(token).alg === "none"
          ? "errors.algNoneRejected"
          : "errors.unexpectedAlgorithm";
      return { valid: false, signature: "unverified", error };
    }
    if (e instanceof errors.JWSInvalid || e instanceof errors.JWTInvalid) {
      return { valid: false, signature: "unverified", error: "errors.invalidJwt" };
    }
    return { valid: false, signature: "unverified", error: "errors.verificationUnavailable" };
  }
}

// --- Encode ---

export async function encode(
  header: Record<string, unknown>,
  payload: Record<string, unknown>,
  key: string,
  alg: JwtAlgorithm
): Promise<EncodeResult> {
  if ((alg as string) === "none") {
    return { token: "", error: "errors.algNoneRejected" };
  }
  try {
    const cryptoKey = await loadKeyForSign(key, alg);
    const token = await new SignJWT(payload).setProtectedHeader({ ...header, alg }).sign(cryptoKey);
    return { token };
  } catch (e) {
    return { token: "", error: mapJoseError(e) };
  }
}
