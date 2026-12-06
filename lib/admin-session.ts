import { SignJWT, jwtVerify } from "jose";

export const sessionLifetime = 8 * 60 * 60;
export const sessionCookie = process.env.NODE_ENV === "production" ? "__Host-jobsy-admin" : "jobsy-admin";
const key = (secret: string) => new TextEncoder().encode(secret);
export async function createAdminSession(secret: string, password: string): Promise<string> {
  const version = await passwordDigest(`${secret}:${password}`);
  return new SignJWT({ version }).setProtectedHeader({ alg: "HS256" }).setSubject("admin")
    .setIssuer("jobsy").setAudience("jobsy-admin").setIssuedAt().setExpirationTime(`${sessionLifetime}s`).sign(key(secret));
}
export async function validAdminSession(token: string, secret: string, password: string): Promise<boolean> {
  if (secret.length < 32 || !password) return false;
  try {
    const { payload } = await jwtVerify(token, key(secret), { algorithms: ["HS256"], issuer: "jobsy", audience: "jobsy-admin", subject: "admin", maxTokenAge: `${sessionLifetime}s` });
    return payload.version === await passwordDigest(`${secret}:${password}`);
  } catch { return false; }
}
async function passwordDigest(value: string): Promise<string> {
  const digest = await crypto.subtle.digest("SHA-256", key(value));
  return Array.from(new Uint8Array(digest), byte => byte.toString(16).padStart(2, "0")).join("");
}
export async function equalPassword(value: string, expected: string): Promise<boolean> {
  const [a, b] = await Promise.all([passwordDigest(value), passwordDigest(expected)]);
  let difference = 0;
  for (let i = 0; i < a.length; i++) difference |= a.charCodeAt(i) ^ b.charCodeAt(i);
  return difference === 0;
}
