// Meu Dia — lembretes por notificação (Web Push): sono, âncora do dia e hora da preocupação.
// Chamado a cada 5 min pelo pg_cron (cabeçalho x-cron-secret) e pelo app
// para enviar uma notificação de teste (token da pessoa logada).
import webpush from "npm:web-push@3.6.7";
import postgres from "npm:postgres@3.4.5";

const sql = postgres(Deno.env.get("SUPABASE_DB_URL")!, { prepare: false, max: 2 });
const SITE = "https://lpolicarpoo.github.io/meu-dia/";
// só o site pode chamar pelo navegador
const CORS = {
  "Access-Control-Allow-Origin": "https://lpolicarpoo.github.io",
  "Vary": "Origin",
  "Access-Control-Allow-Headers": "authorization, apikey, content-type, x-client-info",
  "Access-Control-Allow-Methods": "GET, POST, OPTIONS",
};
const json = (b: unknown, s = 200) =>
  new Response(JSON.stringify(b), { status: s, headers: { ...CORS, "Content-Type": "application/json" } });

let keys: { pub: string; priv: string; cron: string } | null = null;
async function loadKeys() {
  if (keys) return keys;
  let rows = await sql`select name, decrypted_secret from vault.decrypted_secrets
    where name in ('meudia_vapid_public','meudia_vapid_private','meudia_cron_secret')`;
  let m = Object.fromEntries(rows.map((r) => [r.name, r.decrypted_secret]));
  if (!m.meudia_vapid_public) {
    const k = webpush.generateVAPIDKeys();
    await sql`select vault.create_secret(${k.publicKey}, 'meudia_vapid_public')`;
    await sql`select vault.create_secret(${k.privateKey}, 'meudia_vapid_private')`;
    m = { ...m, meudia_vapid_public: k.publicKey, meudia_vapid_private: k.privateKey };
  }
  keys = { pub: m.meudia_vapid_public, priv: m.meudia_vapid_private, cron: m.meudia_cron_secret };
  webpush.setVapidDetails(SITE, keys.pub, keys.priv);
  return keys;
}

// só os serviços oficiais de notificação dos navegadores (mesma lista de register_push no banco)
const PUSH_HOST = /^(fcm\.googleapis\.com|updates\.push\.services\.mozilla\.com|([a-z0-9-]+\.)*push\.apple\.com|([a-z0-9-]+\.)*notify\.windows\.com)$/;
const okHost = (u: string) => { try { const x = new URL(u); return x.protocol === "https:" && PUSH_HOST.test(x.hostname); } catch { return false; } };
// compara sem revelar, pelo tempo de resposta, quantas letras estavam certas
async function sameSecret(a: string, b: string) {
  const h = async (s: string) => new Uint8Array(await crypto.subtle.digest("SHA-256", new TextEncoder().encode(s)));
  const [x, y] = [await h(a), await h(b)];
  let d = 0;
  for (let i = 0; i < x.length; i++) d |= x[i] ^ y[i];
  return d === 0;
}

type Msg = { title: string; body: string; tag: string };
async function sendTo(userId: string, msg: Msg) {
  const subs = await sql`select endpoint, p256dh, auth from public.push_subscriptions where user_id = ${userId}`;
  let ok = 0;
  for (const s of subs) {
    if (!okHost(s.endpoint)) continue;
    try {
      await webpush.sendNotification(
        { endpoint: s.endpoint, keys: { p256dh: s.p256dh, auth: s.auth } },
        JSON.stringify({ ...msg, url: SITE + (msg.tag === "anchor" || msg.tag === "worry" ? "?tab=hoje" : "?tab=sono") }),
        { TTL: 1800, urgency: "normal" },
      );
      ok++;
    } catch (e) {
      const code = (e as { statusCode?: number }).statusCode;
      if (code === 404 || code === 410) await sql`delete from public.push_subscriptions where endpoint = ${s.endpoint}`;
    }
  }
  return ok;
}

// hora local da pessoa
function local(tz: string, d = new Date()) {
  const p = Object.fromEntries(
    new Intl.DateTimeFormat("en-CA", { timeZone: tz, year: "numeric", month: "2-digit", day: "2-digit", hour: "2-digit", minute: "2-digit", hourCycle: "h23" })
      .formatToParts(d).map((x) => [x.type, x.value]),
  );
  return { date: `${p.year}-${p.month}-${p.day}`, min: Number(p.hour) * 60 + Number(p.minute) };
}
const rel = (m: number) => (m - 720 + 1440) % 1440; // minutos desde o meio-dia
const WIN = 30;
const inWin = (now: number, target: number) => now >= target && now < target + WIN;
const fmt = (m: number) => `${String(Math.floor(m / 60)).padStart(2, "0")}:${String(m % 60).padStart(2, "0")}`;

async function runCron() {
  const plans = await sql`select * from public.sleep_plan where notify = true`;
  let sent = 0, failed = 0;
  // o erro de uma conta não pode deixar as outras sem lembrete
  for (const p of plans) {
    try { sent += await runPlan(p); } catch (e) { failed++; console.error("plano", (e as Error).message); }
  }
  return { plans: plans.length, sent, failed };
}

// deno-lint-ignore no-explicit-any
async function runPlan(p: any) {
  let sent = 0;
  {
    let tz = p.tz;
    try { new Intl.DateTimeFormat("en", { timeZone: tz }); } catch { tz = "America/Sao_Paulo"; }
    const now = local(tz);
    const night = local(tz, new Date(Date.now() - 12 * 3600e3)).date; // a "noite" começa ao meio-dia
    const n = rel(now.min), bed = rel(p.bed_min);
    const slept = p.slept_night && p.slept_night.toISOString().slice(0, 10) === night;
    const last = (d: Date | null) => (d ? d.toISOString().slice(0, 10) : "");

    if (p.sleep_on && !slept && p.winddown_min > 0 && last(p.last_winddown) !== night && inWin(n, Math.max(0, bed - p.winddown_min)) && n < bed) {
      sent += await sendTo(p.user_id, { tag: "winddown", title: "Hora de desacelerar",
        body: `Daqui a ${p.winddown_min} min é hora de deitar (${fmt(p.bed_min)}). Luz baixa, celular longe e, se a cabeça estiver cheia, despeje as preocupações no app.` });
      await sql`update public.sleep_plan set last_winddown = ${night} where user_id = ${p.user_id}`;
    } else if (p.sleep_on && !slept && last(p.last_bed) !== night && inWin(n, bed)) {
      sent += await sendTo(p.user_id, { tag: "bed", title: "Hora de deitar",
        body: "Você combinou consigo de dormir agora. O descanso de hoje é o foco e a calma de amanhã." });
      await sql`update public.sleep_plan set last_bed = ${night} where user_id = ${p.user_id}`;
    } else if (p.sleep_on && !slept && last(p.last_nudge) !== night && inWin(n, bed + 30)) {
      sent += await sendTo(p.user_id, { tag: "nudge", title: "Ainda sem dormir?",
        body: "Sem bronca, só um lembrete gentil. Se não está conseguindo largar o dia, abra o app: tem uma respiração e um lugar pra deixar as preocupações." });
      await sql`update public.sleep_plan set last_nudge = ${night} where user_id = ${p.user_id}`;
    }
    if (p.morning && last(p.last_morning) !== now.date && inWin(now.min, p.wake_min)) {
      sent += await sendTo(p.user_id, { tag: "morning", title: "Bom dia",
        body: "Antes do celular: abra a janela ou pegue 10 minutos de sol. A luz da manhã ajusta o relógio do corpo e ajuda o sono de hoje à noite." });
      await sql`update public.sleep_plan set last_morning = ${now.date} where user_id = ${p.user_id}`;
    }
    if (p.anchor_on && last(p.last_anchor) !== now.date && inWin(now.min, p.anchor_min)) {
      const st = await sql`select t->>'t' as t, t->>'status' as status from public.user_state s,
        jsonb_array_elements(coalesce(s.state->'tasks','[]'::jsonb)) t
        where s.user_id = ${p.user_id} and t->>'slot' = 'anchor' and t->>'day' = ${now.date} limit 1`;
      const a = st[0];
      const dn = await sql`select count(*)::int as c from public.user_state s,
        jsonb_array_elements(coalesce(s.state->'tasks','[]'::jsonb)) t
        where s.user_id = ${p.user_id} and t->>'doneDay' = ${now.date}`;
      if (a || dn[0].c === 0) {
        sent += await sendTo(p.user_id, a
          ? { tag: "anchor", title: "Sua âncora de hoje", body: `${String(a.t).slice(0, 120)} — que tal só o primeiro passo, por 5 minutos?` }
          : { tag: "anchor", title: "Escolher a âncora", body: "Ainda não tem âncora hoje. Uma coisa só, pequena, já faz o dia valer." });
      }
      await sql`update public.sleep_plan set last_anchor = ${now.date} where user_id = ${p.user_id}`;
    }
    if (p.worry_on && last(p.last_worry) !== now.date && inWin(now.min, p.worry_min)) {
      sent += await sendTo(p.user_id, { tag: "worry", title: "Hora da preocupação",
        body: "Seus 15 minutos para olhar as preocupações guardadas. Depois disso, elas podem esperar até amanhã." });
      await sql`update public.sleep_plan set last_worry = ${now.date} where user_id = ${p.user_id}`;
    }
  }
  return sent;
}

Deno.serve(async (req) => {
  if (req.method === "OPTIONS") return new Response("ok", { headers: CORS });
  try {
    const k = await loadKeys();
    const url = new URL(req.url);
    if (url.searchParams.has("vapid")) return json({ publicKey: k.pub });
    const cron = req.headers.get("x-cron-secret");
    if (k.cron && cron && await sameSecret(cron, k.cron)) return json(await runCron());

    // teste: precisa estar logada(o)
    const token = (req.headers.get("authorization") || "").replace(/^Bearer\s+/i, "");
    if (!token) return json({ error: "unauthorized" }, 401);
    const r = await fetch(Deno.env.get("SUPABASE_URL") + "/auth/v1/user", {
      headers: { Authorization: "Bearer " + token, apikey: req.headers.get("apikey") || Deno.env.get("SUPABASE_ANON_KEY")! },
    });
    if (!r.ok) return json({ error: "unauthorized" }, 401);
    const user = await r.json();
    const sent = await sendTo(user.id, { tag: "test", title: "Lembretes ligados",
      body: "Tudo certo! É assim que o Meu Dia vai te lembrar de desacelerar e dormir no horário." });
    return json({ sent });
  } catch (e) {
    console.error(e);
    return json({ error: "internal" }, 500);
  }
});
