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
    const { credential, nonce } = await req.json();
    const { payload } = await jwtVerify(String(credential), keys, {
      issuer: ["https://accounts.google.com", "accounts.google.com"],
      algorithms: ["RS256"],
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
  const out = await r.json();
  return r.ok ? send(200, out) : send(400, { message: out.message ?? "Could not sign in" });
});
