import { importPKCS8, SignJWT } from "npm:jose@5";

export const APPS = "apns:";
const APP = "com.korirussell.menyou", HALF_HOUR_MS = 30 * 60 * 1000, HOURS_12 = 12 * 3600;
let pass = { token: "", at: 0 };

async function freshPass() {
  if (Date.now() - pass.at < HALF_HOUR_MS) return pass.token;
  const key = await importPKCS8(Deno.env.get("APNS_KEY")!.replace(/\\n/g, "\n"), "ES256");
  const token = await new SignJWT({}).setProtectedHeader({ alg: "ES256", kid: Deno.env.get("APNS_KEY_ID")! }).setIssuer(Deno.env.get("APPLE_TEAM_ID")!).setIssuedAt().sign(key);
  pass = { token, at: Date.now() };
  return token;
}

export async function tellPhone(endpoint: string, words: { title: string; body: string }, dish?: string, quiet = false, opens: object = {}) {
  if (!Deno.env.get("APNS_KEY")) return;
  const [, server, token] = endpoint.split(":"), host = server === "sandbox" ? "api.sandbox.push.apple.com" : "api.push.apple.com";
  const res = await fetch(`https://${host}/3/device/${token}`, {
    method: "POST",
    headers: { authorization: `bearer ${await freshPass()}`, "apns-topic": APP, "apns-push-type": "alert", "apns-expiration": String(Math.floor(Date.now() / 1000) + HOURS_12) },
    body: JSON.stringify({ aps: { alert: words, "thread-id": dish, ...(quiet ? { "interruption-level": "passive" } : { sound: "default" }) }, dish, ...opens }),
    signal: AbortSignal.timeout(8000)
  });
  if (res.ok) return;
  const { reason } = await res.json();
  throw Object.assign(new Error(reason), { statusCode: reason === "BadDeviceToken" ? 410 : res.status });
}
