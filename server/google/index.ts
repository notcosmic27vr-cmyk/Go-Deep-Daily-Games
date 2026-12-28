// Checks a Google sign-in token, then hands back this site's own sign-in token.
// verify_jwt is off because the Google token itself is the proof, and it is fully checked here.
import { createRemoteJWKSet, jwtVerify } from "npm:jose@5.9.6";

const keys = createRemoteJWKSet(new URL("https://www.googleapis.com/oauth2/v3/certs"));
const head = {
  "Access-Control-Allow-Origin": "https://notcosmic27vr-cmyk.github.io",
  "Access-Control-Allow-Headers": "content-type, apikey",
  "Content-Type": "application/json",
};
const send = (status: number, body: unknown) => new Response(JSON.stringify(body), { status, headers: head });

Deno.serve(async (req) => {
  if (req.method === "OPTIONS") return new Response(null, { status: 204, headers: head });
  if (req.method !== "POST") return send(405, { message: "POST only" });
  let sub: string, aud: string;
  try {
    const text = await req.text();
    if (text.length > 8192) throw new Error("too long");
    const { credential, nonce } = JSON.parse(text);
    const { payload } = await jwtVerify(String(credential), keys, {
      issuer: ["https://accounts.google.com", "accounts.google.com"],
      algorithms: ["RS256"],
      maxTokenAge: "10 minutes",
      clockTolerance: 30,
    });
    if (!payload.exp || !nonce || payload.nonce !== nonce || typeof payload.aud !== "string" || !payload.sub) throw new Error("bad token");
    sub = payload.sub;
    aud = payload.aud;
  } catch {
    return send(401, { message: "Google sign-in did not go through. Try again." });
  }
  const key = Deno.env.get("SUPABASE_SERVICE_ROLE_KEY")!;
  const r = await fetch(Deno.env.get("SUPABASE_URL") + "/rest/v1/rpc/acct_google", {
    method: "POST",
    headers: { apikey: key, Authorization: "Bearer " + key, "Content-Type": "application/json" },
    body: JSON.stringify({ p_sub: sub, p_aud: aud }),
  });
  if (r.ok) return send(200, await r.json());
  console.error("acct_google", r.status, await r.text());
  return send(400, { message: "Could not sign in. Try again." });
});
