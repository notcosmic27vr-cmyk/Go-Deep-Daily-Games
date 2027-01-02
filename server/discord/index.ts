// Discord bot for the site owner. It has no server of its own: Discord calls this function for its commands and buttons, and the database calls it when something happens.
// Needs one secret, DISCORD_TOKEN. Everything else (app id, public key, who the owner is) is asked from Discord. Only the app's owner gets answers, plus the Discord accounts listed in the settings as helpers.
import { MATS } from "./days.ts";
import { colours, pic, practiced, show } from "./show.ts";
import { PICS } from "./pics.ts";
const API = "https://discord.com/api/v10", BASE = Deno.env.get("SUPABASE_URL")!, KEY = Deno.env.get("SUPABASE_SERVICE_ROLE_KEY")!, TOKEN = () => (Deno.env.get("DISCORD_TOKEN") ?? "").trim();
const SITE = "https://notcosmic27vr-cmyk.github.io/Go-Deep-Daily-Games/";
const GAMES: Record<string, [string, number]> = { riddle: ["Riddle", 5], crafting: ["Crafting", 5], outline: ["Outline", 5], item: ["Item", 8], recipe: ["Rebuild", 6], picture: ["Picture", 6], sound: ["Sound", 5], zoom: ["Zoom", 5], number: ["Guess the Number", 6], scratch: ["From Scratch", 10], rush: ["Craft Rush", 10] };
// hard mode has fewer guesses, and three games of its own
const HARD_GAMES: Record<string, [string, number]> = { riddle: ["Riddle", 3], crafting: ["Crafting", 3], outline: ["Outline", 3], item: ["Item", 6], recipe: ["Rebuild", 5], picture: ["Picture", 4], sound: ["Sound", 3], zoom: ["Zoom", 3], number: ["Guess the Number", 4], scratch: ["From Scratch", 7], rush: ["Craft Rush", 10], make: ["Make it", 4], links: ["Connections", 7], order: ["Order", 3] };
const json = (b: unknown, status = 200) => new Response(JSON.stringify(b), { status, headers: { "Content-Type": "application/json" } });
// names are typed by players, so nothing in them may turn into formatting, links or pings
const safe = (s: unknown) => String(s ?? "").slice(0, 40).replace(/([\\*_~`|>#\[\]()<:@\-.!])/g, "\\$1");
// the owner's guesses at who guest numbers are, loaded before anything is written
let NOTES: Record<string, string> = {};
const guess = (n: unknown) => NOTES[String(Number(n))] ? ` \\(maybe ${safe(NOTES[String(Number(n))])}\\)` : "";
const who = (name: unknown) => safe(name) + guess(/^Guest (\d+)$/.exec(String(name))?.[1]);
const rpc = async (f: string, b: unknown = {}) => {
  const r = await fetch(`${BASE}/rest/v1/rpc/${f}`, { method: "POST", headers: { apikey: KEY, Authorization: "Bearer " + KEY, "Content-Type": "application/json" }, body: JSON.stringify(b) });
  if (!r.ok) throw new Error(f + " " + r.status + " " + (await r.text()).slice(0, 200));
  const t = await r.text(); return t ? JSON.parse(t) : null;
};
const discord = async (path: string, method = "GET", body?: unknown) => {
  const r = await fetch(API + path, { method, headers: { Authorization: "Bot " + TOKEN(), "Content-Type": "application/json" }, body: body ? JSON.stringify(body) : undefined });
  if (!r.ok) throw new Error(`discord ${method} ${path} ${r.status} ${(await r.text()).slice(0, 300)}`);
  return r.status === 204 ? null : r.json();
};
type Conf = { app: string; key: string; owner: string; dm?: string; at?: number; ping?: string; scores?: string; practice?: string; suggest?: string; suggestPing?: string; helpers?: string[]; emoji?: Record<string, string>; tiles?: number };
const conf = async (): Promise<Conf | null> => { const c = await rpc("bot_conf"); return c ? JSON.parse(c) : null; };
const points = (g: string, n: number, won: boolean) => won ? Math.round(100 * (GAMES[g][1] - n + 1) / GAMES[g][1]) : 0;
const result = (g: string, n: number, won: boolean) => !won ? "missed, 0 points" : g === "rush" ? `made ${11 - n}, ${points(g, n, won)} points` : `${n}/${GAMES[g][1]}, ${points(g, n, won)} points`;
const notDone = (today: { game: string }[]) => Object.keys(GAMES).filter((k) => !today.some((x) => x.game === k)).map((k) => GAMES[k][0]).join(", ") || "All done ✅";
const KEY_RECIPE = "Green: right. Gold: wrong square. Grey: not there. ?: that square is not empty";
type Row = { game: string; guesses: number; won: boolean; list: unknown };
const detail = (d: { name: string; day: number; rows: Row[] }, emoji: Record<string, string> = {}) => {
  // Rebuild's squares are long, so they get a box of their own
  const r = d.rows.find((x) => x.game === "recipe"), drawn = r ? show("recipe", r.list, d.day, r.won, safe, emoji) : null;
  let text = d.rows.filter((x) => GAMES[x.game]).map((x) => {
    const head = `${x.won ? "✅" : "❌"} **${GAMES[x.game][0]}** (${result(x.game, x.guesses, x.won)})`;
    if (x.game === "recipe") return `${head}${drawn ? " · squares below" : "\nnot saved"}`;
    return `${head}\n||${show(x.game, x.list, d.day, x.won, safe) ?? "not saved"}||`;
  }).join("\n") || "Nothing finished that day";
  const max = Math.min(3600, 5500 - (drawn?.length ?? 0)); // Discord allows 6000 characters over both boxes
  if (text.length > max) text = text.slice(0, text.lastIndexOf("\n||", max)) + "\n…";
  return { embeds: [{ title: `${who(d.name)}: what they guessed (day ${d.day})`, color: 0xc8125f, description: `${text}\n\n**Not done:** ${notDone(d.rows)}`, footer: { text: "Tap a black bar to see the guesses" } }, ...(drawn ? [{ title: "Rebuild", color: 0xd98a1f, description: `||${drawn}||`, footer: { text: KEY_RECIPE } }] : [])] };
};

// the box under a finished game in the channel: how it went, in colours only, so the answer stays secret
async function how(info: { name: string; day: number; game: string }) {
  const n = /^Guest (\d+)$/.exec(info.name)?.[1];
  const d = await rpc("bot_detail", { p_name: n ? null : info.name, p_guest: n ? Number(n) : null, p_day: info.day });
  const x: Row | undefined = d?.rows.find((r: Row) => r.game === info.game), t = x && colours(x.game, x.list, d.day, x.won);
  return t ? { color: x!.won ? 0x5fd0a8 : 0x99383a, description: t.slice(0, 3900) } : null;
}

async function setup() {
  if (!TOKEN()) return json({ ok: false, say: "DISCORD_TOKEN is not set yet." });
  const old = await conf(), link = (id: string) => json({ ok: true, invite: `https://discord.com/oauth2/authorize?client_id=${id}&scope=bot+applications.commands&permissions=19456` });
  if (old?.at && Date.now() - old.at < 6e5) return link(old.app); // anyone can open this address, so it only does the work now and then
  const a = await discord("/applications/@me");
  const c: Conf = { app: a.id, key: a.verify_key, owner: a.team?.owner_user_id ?? a.owner.id, ...(old?.app === a.id ? { dm: old!.dm, ping: old!.ping, scores: old!.scores, practice: old!.practice, suggest: old!.suggest, suggestPing: old!.suggestPing, helpers: old!.helpers, emoji: old!.emoji, tiles: old!.tiles } : {}) };
  await rpc("bot_conf", { p_set: JSON.stringify(c) });
  await discord("/applications/@me", "PATCH", { integration_types_config: { "1": {} } }); // can only be added to an account; servers it is already in keep it
  // the bot's "About me": whatever is written there (or a short line about the site), then the link under a heading
  const about = String(a.description ?? ""), own = about.split("\n").filter((l) => !l.includes(SITE) && !l.includes("Play today’s puzzles")).join("\n").trim();
  const want = `${(own || "⛏️ Daily Go Deep puzzles\n🏆 Leaderboards and streaks\n🍄 Boomshroom Party").slice(0, 280)}\n\n**▶ Play today’s puzzles**\n${SITE}`;
  if (about !== want) await discord("/applications/@me", "PATCH", { description: want });
  // the squares Rebuild guesses are drawn with belong to the bot itself, so no server needs room for them. Ones it lacks are added
  const emoji: Record<string, string> = Object.fromEntries((await discord(`/applications/${c.app}/emojis`)).items.map((e: { name: string; id: string }) => [e.name, e.id]));
  // the Glass squares were redrawn see-through. The old ones are renamed, so earlier messages still show them
  if (c.tiles !== 3) {
    for (const n of ["y10", "w10", "n10"]) if (emoji[n]) { await discord(`/applications/${c.app}/emojis/${emoji[n]}`, "PATCH", { name: n + "_old2" }); delete emoji[n]; }
    c.tiles = 3;
  }
  for (const n of ["ey", "en", "ee", ...MATS.flatMap((_, i) => [`y${i}`, `w${i}`, `n${i}`]), ...new Set(Object.values(PICS))].filter((n) => !emoji[n])) {
    try {
      const pic = await fetch(`${SITE}e/${n}.png`); if (!pic.ok) continue;
      emoji[n] = (await discord(`/applications/${c.app}/emojis`, "POST", { name: n, image: "data:image/png;base64," + btoa(String.fromCharCode(...new Uint8Array(await pic.arrayBuffer()))) })).id;
    } catch (e) { console.error(String(e)); break; } // too many at once: the next setup adds the rest
  }
  c.emoji = emoji;
  // commands belong to the account that added the bot, never to a server, so other people in a server with the bot do not get them
  const cmds = await discord(`/applications/${c.app}/commands`, "PUT", [{ name: "stats", description: "Look up a Go Deep Daily player", type: 1, contexts: [0, 1, 2], integration_types: [1], options: [{ name: "username", description: "Their username on the site", type: 3, autocomplete: true, max_length: 16 }, { name: "guest", description: "A guest number, instead of a username", type: 4, min_value: 1 }, { name: "private", description: "Only you see the answer, with a few extra details", type: 5 }, { name: "detailed", description: "Show what they guessed, hidden behind spoilers. Only you see it", type: 5 }, { name: "day", description: "With detailed: which day (today if left out)", type: 4, min_value: 1 }] }, { name: "nickname", description: "Note who you think a guest is", type: 1, contexts: [0, 1, 2], integration_types: [1], options: [{ name: "guest", description: "The guest number", type: 4, required: true, min_value: 1 }, { name: "name", description: "Who you think it is. Leave out to remove it", type: 3, max_length: 20 }] }, { name: "users", description: "Every player on Go Deep Daily, by points", type: 1, contexts: [0, 1, 2], integration_types: [1], options: [{ name: "private", description: "Only you see the answer", type: 5 }] }, { name: "weekly", description: "Leaderboard for the last 7 days", type: 1, contexts: [0, 1, 2], integration_types: [1], options: [{ name: "private", description: "Only you see the answer", type: 5 }] }, { name: "daily", description: "Leaderboard for today or a past day", type: 1, contexts: [0, 1, 2], integration_types: [1], options: [{ name: "day", description: "Day number, to see a past day", type: 4, min_value: 1 }, { name: "private", description: "Only you see the answer", type: 5 }] }, { name: "rooms", description: "Boomshroom rooms open right now, and who is in them", type: 1, contexts: [0, 1, 2], integration_types: [1], options: [{ name: "private", description: "Only you see the answer", type: 5 }] },
    ...[["suggestions", "Suggestions you have not reviewed yet"], ["accepted", "Accepted suggestions that are not implemented yet"]].map(([name, description]) => ({ name, description, type: 1, contexts: [0, 1, 2], integration_types: [1], options: [{ name: "private", description: "Only you see the answer", type: 5 }] }))]);
  // can it see the channels it posts in, and is the role to ping in that server?
  const look = async (id?: string, ping = c.ping) => { if (!id) return null; try { const ch = await discord(`/channels/${id}`); return { name: ch.name, role: (await discord(`/guilds/${ch.guild_id}/roles`)).some((x: { id: string }) => x.id === ping) }; } catch (x) { return String(x).slice(0, 160); } };
  await discord("/applications/@me", "PATCH", { interactions_endpoint_url: `${BASE}/functions/v1/discord` });
  await rpc("bot_conf", { p_set: JSON.stringify({ ...c, at: Date.now() }) });
  // deno-lint-ignore no-explicit-any
  return json({ ok: true, emoji: Object.keys(c.emoji ?? {}).length, public: a.bot_public, commands: cmds.map((x: any) => x.name + " " + x.integration_types + "/" + x.contexts), servers: (await discord("/users/@me/guilds")).length, lobbies: await look(c.dm), scores: await look(c.scores), practice: await look(c.practice), suggest: await look(c.suggest?.split("/")[1], c.suggestPing), helpers: await Promise.all((c.helpers ?? []).map((id) => discord(`/users/${id}`).then((u) => u.username, () => "not found"))) });
}
async function send(c: Conf, content: string, ping?: string, to?: string, embed?: unknown) {
  if (!to && !c.dm) { c.dm = (await discord("/users/@me/channels", "POST", { recipient_id: c.owner })).id; await rpc("bot_conf", { p_set: JSON.stringify(c) }); }
  return await discord(`/channels/${to ?? c.dm}/messages`, "POST", { content: (ping ? `<@&${ping}> ` : "") + content.slice(0, 1950), allowed_mentions: ping ? { roles: [ping] } : { parse: [] }, ...(embed ? { embeds: [embed] } : { flags: 4 }) }); // flags 4 stops link previews, and would hide our own box too
}
// a practice answer with its picture: one for the item asked about, or one by each name in a list of them
const answer = (text: string, of: unknown, emoji: Record<string, string>) => of ? pic(of, emoji) + plain(text) : text.split(", ").map((n) => pic(n, emoji) + plain(n)).join(", ");
// deno-lint-ignore no-explicit-any
function line(e: any, emoji: Record<string, string> = {}) {
  const i = e.info;
  if (e.kind === "lobby") return `🍄 **${safe(i.name)}** made a Boomshroom lobby. Code **${safe(i.room)}**: <${SITE}#party-${encodeURIComponent(i.room)}>`;
  if (e.kind === "join") return `👋 **${safe(i.name)}** joined **${safe(i.host)}**’s Boomshroom lobby (${Number(i.count)} of 10)`;
  // deno-lint-ignore no-explicit-any
  if (e.kind === "party") return `💥 Boomshroom game over. ${(i.players ?? []).map((p: any) => `${p.won ? "👑 " : ""}**${safe(p.name)}** ${p.points}`).join(", ")}`;
  if (i.signin) return `🔑 **Guest ${Number(i.n)}${guess(i.n)}** has signed in as **${safe(i.name)}**`;
  if (i.practice) {
    const [name, max] = (i.hard && HARD_GAMES[i.game]) || GAMES[i.game];
    const how = !i.won ? "missed" : i.game === "rush" ? `made ${11 - i.guesses}` : i.game === "links" ? "solved" : `${i.guesses}/${max}`;
    const far = i.done == null ? "" : (i.total ? ` · ${i.done} of ${i.total} done` : ` · ${i.done} solved`) + (i.failed == null ? "" : ` · ${i.failed} failed`);
    const all = i.fails == null ? "" : `\n🎉 **${who(i.name)}** completed ${name}${i.hard ? " (hard)" : ""}: all ${i.total}, with ${i.fails} ${i.fails === 1 ? "fail" : "fails"}`;
    return `🏋️ **${who(i.name)}** practiced ${name}${i.hard ? " (hard)" : ""}: ${how}${far}${i.answer ? `\nAnswer: ${answer(String(i.answer).slice(0, 200), i.how?.a, emoji)}` : ""}${all}`;
  }
  return `${i.won ? "✅" : "❌"} **${who(i.name)}** finished ${GAMES[i.game][0]} (day ${i.day}): ${result(i.game, i.guesses, i.won)}`;
}
// one suggestion as a message. suggest is "server/channel". The buttons only change this message: nobody is told
const IDEA: Record<string, [string, number]> = { new: ["Not reviewed", 0xffb02e], accepted: ["Accepted", 0x5fd0a8], denied: ["Denied", 0x99383a], done: ["Implemented", 0x5865f2] };
const VOTE: Record<string, string> = { accept: "👍 Accept", deny: "👎 Deny" }; // a helper's vote. It decides nothing
const plain = (s: string) => s.replace(/([\\*_~`|>#\[\]()<:@\-.!])/g, "\\$1");
// deno-lint-ignore no-explicit-any
const ideaCard = (d: any) => ({ embeds: [{ title: `Suggestion ${d.id}`, description: plain(d.text), color: IDEA[d.status][1], fields: d.vote ? [{ name: "Baby uklas votes", value: VOTE[d.vote] }] : [], footer: { text: `From ${d.name ?? "a guest"}. ${IDEA[d.status][0]}` } }], allowed_mentions: { parse: [] },
  components: [{ type: 1, components: ([["accepted", "Accept", 3], ["denied", "Deny", 4], ["done", "Implemented", 1]] as [string, string, number][]).map(([to, label, style]) => ({ type: 2, style, label, custom_id: `idea:${to}:${d.id}`, disabled: d.status === to })) },
    { type: 1, components: ["accept", "deny"].map((v) => ({ type: 2, style: 2, label: "Baby uklas " + v, custom_id: `vote:${v}:${d.id}`, disabled: d.vote === v })) }] });
// the daily or weekly leaderboard. A daily one has buttons to step through the days
async function board(week: boolean, day?: number) {
  const r: { day: number; today: number; from: number; to: number; list: { n: string; p: number; g: number; done: string[] }[] } = week ? await rpc("bot_week") : await rpc("bot_daily", { p_day: day ?? null });
  const open = !week && (r.day === r.today || r.day > 3); // days before 4 did not have every game
  let text = "", shown = 0;
  for (const u of r.list) {
    // a bar for how far they are, then whichever is shorter: what is left or what they played
    const all = Object.keys(GAMES), done = all.filter((k) => u.done.includes(k)), left = all.filter((k) => !u.done.includes(k)), names = (l: string[]) => l.map((k) => GAMES[k][0]).join(", ");
    const bar = "▰".repeat(done.length) + "▱".repeat(left.length), note = !left.length ? "All done ✅" : left.length <= done.length ? `Left: ${names(left)}` : `Only played: ${names(done)}`;
    const t = open ? `**${shown + 1}. ${who(u.n)}** · ${u.p} points\n${bar} ${done.length}/${all.length}\n${note}\n\n` : `**${shown + 1}. ${who(u.n)}** · ${u.p} points · ${u.g} ${u.g === 1 ? "game" : "games"}\n`;
    if (text.length + t.length > 3900) break; text += t; shown++;
  }
  const title = week ? `Weekly leaderboard (days ${r.from} to ${r.to})` : r.day === r.today ? `Today’s leaderboard (day ${r.day})` : `Leaderboard for day ${r.day}`;
  const step = (to: number, label: string, off: boolean, id: string) => ({ type: 2, style: 2, label, custom_id: `day:${id}:${to}`, disabled: off });
  return { embeds: [{ title, color: 0xc8125f, description: text.trim() || "Nobody has finished a game.", footer: r.list.length > shown ? { text: `Showing the top ${shown} of ${r.list.length}` } : undefined }],
    components: week ? [] : [{ type: 1, components: [step(r.day - 1, "◀ Day before", r.day <= 1, "back"), step(r.day + 1, "Day after ▶", r.day >= r.today, "next")] }] };
}
async function alerts() {
  const c = await conf(); if (!c || !TOKEN()) return json({ ok: true });
  const list = await rpc("bot_take"); if (!list.length) return json({ ok: true });
  const done = (ids: number[]) => rpc("bot_done", { p_ids: ids });
  NOTES = await rpc("bot_notes") ?? {};
  let text = "", ids: number[] = [], bad = "", to: string | undefined;
  const flush = async () => { if (!ids.length) return; const [t, i] = [text, ids]; text = ""; ids = []; if (t) await send(c, t, undefined, to); await done(i); };
  // each one stands alone: whatever fails stays in the list and is tried again within a minute or so
  const attempt = async (f: () => Promise<unknown>) => { try { await f(); } catch (e) { bad = String(e); console.error(bad); } };
  for (const e of list) {
    if (e.kind === "lobby") { await attempt(flush); await attempt(async () => {
      const m = await send(c, line(e), c.ping); await rpc("bot_room", { p_room: e.info.room, p_channel: m.channel_id ?? c.dm, p_message: m.id, p_name: e.info.name }); await done([e.id]);
    }); }
    else if (e.kind === "closed") { await attempt(flush); await attempt(async () => {
      const m = await rpc("bot_room", { p_room: e.info.room }); if (!m) return; // its first message has not gone out yet
      try { await discord(`/channels/${m.channel}/messages/${m.message}`, "PATCH", { content: `🔒 **${safe(m.name)}**’s Boomshroom lobby is closed.`, allowed_mentions: { parse: [] } }); } catch (x) { if (!/ 404 /.test(String(x))) throw x; }
      await rpc("bot_room", { p_room: e.info.room, p_forget: true }); await done([e.id]);
    }); }
    else if (e.kind === "idea") { await attempt(flush); await attempt(async () => {
      const d = await rpc("bot_idea", { p_id: e.info.id }); if (d && c.suggest) { const m = await discord(`/channels/${c.suggest.split("/")[1]}/messages`, "POST", { ...ideaCard(d), ...(c.suggestPing ? { content: `<@&${c.suggestPing}>`, allowed_mentions: { roles: [c.suggestPing] } } : {}) }); await rpc("bot_idea", { p_id: d.id, p_link: `${c.suggest}/${m.id}` }); }
      await done([e.id]);
    }); }
    else if (e.kind === "score" && e.info && !e.info.practice && !e.info.signin) { await attempt(flush); await attempt(async () => {
      let box = null; try { box = await how(e.info); } catch (x) { console.error(String(x)); } // the result still goes out without it
      await send(c, line(e), undefined, c.scores, box ?? undefined); await done([e.id]);
    }); }
    else if (e.kind === "score" && e.info?.practice && e.info.how) { await attempt(flush); await attempt(async () => {
      let box = null; // no spoiler bar: the message already says the answer
      try { const t = practiced(e.info.game, e.info.how, e.info.won, safe, c.emoji); if (t) box = { color: e.info.won ? 0x5fd0a8 : 0x99383a, description: t.slice(0, 4000) }; } catch (x) { console.error(String(x)); }
      await send(c, line(e, c.emoji), undefined, c.practice || c.scores, box ?? undefined); await done([e.id]);
    }); }
    else { const t = e.info ? line(e) : "", where = e.kind === "score" ? (e.info?.practice && c.practice) || c.scores : undefined; if (where !== to || text.length + t.length > 1900) await attempt(flush); to = where; text += (text && t ? "\n" : "") + t; ids.push(e.id); }
  }
  await attempt(flush); return json({ ok: !bad }, bad ? 500 : 200);
}
const hex = (s: string) => new Uint8Array((s.match(/../g) ?? []).map((x) => parseInt(x, 16)));
async function signed(req: Request, body: string, key: string) {
  try {
    const t = req.headers.get("x-signature-timestamp")!, sig = hex(req.headers.get("x-signature-ed25519")!);
    if (Math.abs(Date.now() / 1000 - Number(t)) > 300) return false;
    const k = await crypto.subtle.importKey("raw", hex(key), { name: "Ed25519" }, false, ["verify"]);
    return await crypto.subtle.verify("Ed25519", k, sig, new TextEncoder().encode(t + body));
  } catch { return false; }
}
async function command(req: Request, body: string) {
  const c = await conf(); if (!c || !await signed(req, body, c.key)) return new Response("bad signature", { status: 401 });
  const i = JSON.parse(body); if (i.type === 1) return json({ type: 1 });
  const user = (i.member?.user ?? i.user)?.id, mine = user === c.owner, may = mine || !!c.helpers?.includes(user), opt = (n: string) => i.data?.options?.find((o: { name: string }) => o.name === n)?.value, text = String(opt("username") ?? "").trim().replace(/^@/, "").slice(0, 16);
  if (i.type === 4) return json({ type: 8, data: { choices: may ? (await rpc("bot_names", { p_text: text })).map((n: string) => ({ name: n, value: n })) : [] } });
  const say = (d: unknown) => json({ type: 4, data: { flags: 64, allowed_mentions: { parse: [] }, ...(d as object) } });
  const hush = opt("private") === true;
  const vote = i.type === 3 ? String(i.data?.custom_id).match(/^vote:(accept|deny):(\d{1,15})$/) : null;
  if (vote) {
    if (!c.helpers?.includes(user)) return say({ content: "Only uklas can press that one." });
    const d = await rpc("bot_idea", { p_id: Number(vote[2]), p_vote: vote[1] }); return d ? json({ type: 7, data: ideaCard(d) }) : say({ content: "That suggestion was deleted." });
  }
  if (may) NOTES = await rpc("bot_notes") ?? {};
  // the day buttons only work for whoever ran the command
  const step = i.type === 3 && may ? String(i.data?.custom_id).match(/^day:(?:back|next):(\d{1,5})$/) : null;
  if (step && user !== (i.message?.interaction_metadata?.user?.id ?? i.message?.interaction?.user?.id)) return say({ content: "Only the person who ran this command can press that. Run /daily to get your own." });
  if (step) return json({ type: 7, data: { ...await board(false, Number(step[1])), allowed_mentions: { parse: [] } } });
  if (!may || (i.type === 3 && !mine)) return say({ content: "Only the owner of Go Deep Daily can use this." });
  if (i.type === 3) {
    const [, to, id] = String(i.data?.custom_id).match(/^idea:(accepted|denied|done):(\d{1,15})$/) ?? []; if (!to) return say({ content: "That button does not work anymore." });
    const d = await rpc("bot_idea", { p_id: Number(id), p_status: to }); return d ? json({ type: 7, data: ideaCard(d) }) : say({ content: "That suggestion was deleted." });
  }
  if (i.data?.name === "suggestions" || i.data?.name === "accepted") {
    const fresh = i.data.name === "suggestions", r = await rpc("bot_ideas", { p_status: fresh ? "new" : "accepted" }); let text = "", shown = 0;
    for (const d of r.list) { const t = `**${d.id}.** ${plain(d.text.length > 150 ? d.text.slice(0, 150) + "…" : d.text).replace(/\n+/g, " ")}\n${safe(d.name ?? "Guest")}${d.vote ? ` · Baby uklas: ${d.vote}` : ""}${d.link ? ` · [Open](https://discord.com/channels/${d.link})` : ""}\n\n`; if (text.length + t.length > 3900) break; text += t; shown++; }
    return say({ flags: hush ? 64 : 0, embeds: [{ title: fresh ? "Not reviewed yet" : "Accepted, not implemented yet", color: IDEA[fresh ? "new" : "accepted"][1], description: text.trim() || (fresh ? "Nothing to review." : "Nothing left to implement."), footer: r.total > shown ? { text: `Showing the oldest ${shown} of ${r.total}` } : undefined }] });
  }
  if (i.data?.name === "users") {
    const all: { n: string; p: number | null }[] = await rpc("bot_users"); let text = "", shown = 0;
    for (const u of all) { const t = `**${shown + 1}.** ${safe(u.n)}: ${u.p ?? 0} points\n`; if (text.length + t.length > 3900) break; text += t; shown++; }
    return say({ flags: hush ? 64 : 0, embeds: [{ title: `Players (${all.length})`, color: 0xc8125f, description: text.trim() || "Nobody has an account yet.", footer: all.length > shown ? { text: `Showing the top ${shown}` } : undefined }] });
  }
  if (i.data?.name === "daily" || i.data?.name === "weekly") return say({ flags: hush ? 64 : 0, ...await board(i.data.name === "weekly", opt("day")) });
  if (i.data?.name === "nickname") {
    if (!mine) return say({ content: "Only the owner of Go Deep Daily can use this." });
    const n = Number(opt("guest")), note = String(opt("name") ?? "").replace(/\s+/g, " ").trim().slice(0, 20);
    if (!await rpc("bot_guest_note", { p_n: n, p_note: note })) return say({ content: `There is no Guest ${n}.` });
    NOTES = { ...NOTES, [n]: note };
    return say({ content: note ? `Guest ${n} will now show as **Guest ${n}${guess(n)}**.` : `Took the name off Guest ${n}.` });
  }
  if (i.data?.name === "rooms") {
    const all = await rpc("bot_lobbies"); let text = "", left = 0;
    for (const r of all) {
      const t = `**[${r.code}](${SITE}#party-${r.code})** ${r.status === "play" ? `Playing, topic ${r.topic}` : r.status === "over" ? "Game over" : "Waiting to start"}, ${r.players.length} of 10\n${r.players.map((p: { name: string; host: boolean; out: boolean }) => safe(p.name) + (p.host ? " (host)" : "") + (p.out ? " (out)" : "")).join(", ")}\n\n`;
      if (text.length + t.length > 3900) left++; else text += t;
    }
    return say({ flags: hush ? 64 : 0, embeds: [{ title: "Boomshroom rooms", color: 0xc8125f, description: text.trim() + (left ? `\n\nAnd ${left} more` : "") || "Nobody is in a room right now." }] });
  }
  const no = opt("guest");
  if (opt("detailed") === true) { // always only for the person asking
    if (no == null && !text) return say({ content: "Give a username or a guest number." });
    const d = await rpc("bot_detail", { p_name: no == null ? text : null, p_guest: no ?? null, p_day: opt("day") ?? null });
    return say(d ? detail(d, c.emoji) : { content: no == null ? `Nobody is called ${safe(text)}.` : `There is no Guest ${Number(no)}.` });
  }
  if (no != null) {
    const g = await rpc("bot_guest", { p_n: no });
    if (!g) return say({ content: `There is no Guest ${Number(no)}.` });
    const list = g.today.map((x: any) => `${x.won ? "✅" : "❌"} ${GAMES[x.game][0]}: ${result(x.game, x.guesses, x.won)}`).join("\n") || "Nothing finished today";
    const f = (name: string, value: unknown, inline = true) => ({ name, value: String(value), inline });
    return say({ flags: hush ? 64 : 0, embeds: [{ title: `Guest ${Number(no)}${guess(no)}`, color: 0xc8125f, fields: [f("Points", g.points), f("Solved", `${g.solved} of ${g.played}`), f("Days played", g.days), ...(g.name ? [f("Signed in as", safe(g.name))] : []), f("Today", list, false), f("Not done yet", notDone(g.today), false)], footer: { text: "Daily games only, from Dec 30, for up to 90 days" } }] });
  }
  if (!text) return say({ content: "Give a username or a guest number." });
  const more = hush && mine; // friends lists and visit times are for the owner only
  const s = await rpc("bot_stats", { p_name: text });
  if (!s) { const n = await rpc("bot_names", { p_text: text }); return say({ content: `Nobody is called ${safe(text)}.` + (n.length ? ` Did you mean ${n.slice(0, 8).map(safe).join(", ")}?` : "") }); }
  const a = s.a, when = (t: string | null) => t ? t.slice(0, 16).replace("T", " ") : "never";
  // deno-lint-ignore no-explicit-any
  const today = s.today.map((g: any) => `${g.won ? "✅" : "❌"} ${GAMES[g.game][0]}: ${result(g.game, g.guesses, g.won)}`).join("\n") || "Nothing finished yet";
  const f = (name: string, value: unknown, inline = true) => ({ name, value: String(value).slice(0, 1000), inline });
  return say({ flags: hush ? 64 : 0, embeds: [{ title: safe(a.username), color: 0xc8125f, fields: [f("Points", a.points), f("Solved", `${a.games_solved} of ${a.games_finished}`), f("Best streak", a.best_streak), f("Streak now", a.streak_now), ...(more ? [f("Joined", when(a.joined_eastern)), f("Last seen", when(a.last_seen_eastern))] : []), f("Today", today, false), f("Not done yet", notDone(s.today), false), ...(more ? [f("Friends", a.friends ? a.friends.split(", ").map(safe).join(", ") : "None", false)] : [])], footer: more ? { text: "Times are Eastern" } : undefined }] });
}
Deno.serve(async (req) => {
  try {
    if (req.method === "GET") return new URL(req.url).searchParams.has("setup") ? await setup() : json({ ok: true });
    if (req.method !== "POST") return json({ ok: false }, 405);
    const body = await req.text(); if (body.length > 20000) return json({ ok: false }, 413);
    return req.headers.has("x-signature-ed25519") ? await command(req, body) : await alerts();
  } catch (e) { console.error(String(e)); return json({ ok: false, say: "Something went wrong. The function log has the details." }, 500); }
});
