import { SignJWT } from "jose";
import { describe, expect, it } from "vitest";
import { verify } from "../jwt/main";

const secret = "local JWT verification test key";

function sign(payload: Record<string, unknown>) {
  return new SignJWT(payload)
    .setProtectedHeader({ alg: "HS256" })
    .sign(new TextEncoder().encode(secret));
}

describe("JWT verification", () => {
  it("reports both time constraints when the signature is valid", async () => {
    const now = Math.floor(Date.now() / 1000);
    const token = await sign({ exp: now - 60, nbf: now + 60 });

    await expect(verify(token, secret, "HS256")).resolves.toMatchObject({
      valid: false,
      signature: "verified",
      expiration: "expired",
      notBefore: "pending",
    });
  });

  it("does not report time claims for a token whose signature fails", async () => {
    const token = await sign({ exp: 1 });

    await expect(verify(token, "different test key", "HS256")).resolves.toEqual({
      valid: false,
      signature: "failed",
      error: "verifyFailed",
    });
  });

  it("distinguishes a malformed JWT from an invalid key", async () => {
    await expect(verify("invalid token", secret, "HS256")).resolves.toMatchObject({
      valid: false,
      signature: "unverified",
      error: "errors.invalidJwt",
    });

    const token = await sign({});
    await expect(verify(token, "invalid PEM", "RS256")).resolves.toMatchObject({
      valid: false,
      signature: "unverified",
      error: "errors.invalidPemFormat",
    });
  });

  it("reports invalid NumericDate claims on a signed token", async () => {
    const token = await sign({ exp: "tomorrow" });

    await expect(verify(token, secret, "HS256")).resolves.toMatchObject({
      valid: false,
      signature: "verified",
      expiration: "invalid",
    });
  });

  it("retains successful verification without time claims", async () => {
    const token = await sign({ sub: "test" });

    await expect(verify(token, secret, "HS256")).resolves.toMatchObject({
      valid: true,
      signature: "verified",
    });
  });
});
