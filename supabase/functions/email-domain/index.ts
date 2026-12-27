// Diz se o domínio de um e-mail existe e recebe mensagens, para avisar no cadastro.
// Recebe só o domínio (nunca o e-mail inteiro), não guarda nada e, na dúvida, responde que está tudo bem.
// É usada antes do login, por isso confere a chave pública do app em vez de uma sessão.
const KEY = "sb_publishable_ESqFJF_rno521CWxfzhK3A_McYYYTPx";
const ORIGINS = ["https://omeudia.app", "https://lpolicarpoo.github.io", "capacitor://localhost", "https://localhost"];

type Dns = { Status: number; Answer?: { type: number; data: string }[] };
async function dns(name: string, type: string): Promise<Dns> {
  const r = await fetch(`https://cloudflare-dns.com/dns-query?name=${encodeURIComponent(name)}&type=${type}`,
    { headers: { accept: "application/dns-json" }, signal: AbortSignal.timeout(2500) });
  if (!r.ok) throw new Error("dns " + r.status);
  return await r.json();
}

async function receives(domain: string): Promise<boolean> {
  const mx = await dns(domain, "MX");
  if (mx.Status === 3) return false; // o domínio não existe
  if (mx.Status !== 0) return true;
  const list = (mx.Answer ?? []).filter((a) => a.type === 15);
  if (list.length) return list.some((a) => !/^\d+\s+\.$/.test(a.data.trim())); // "0 ." = não aceita e-mail
  const ips = await Promise.all([dns(domain, "A"), dns(domain, "AAAA")]);
  if (ips.some((d) => d.Status !== 0)) return true;
  return ips.some((d) => (d.Answer ?? []).some((a) => a.type === 1 || a.type === 28));
}

Deno.serve(async (req) => {
  const origin = req.headers.get("origin") ?? "";
  const headers = {
    "Access-Control-Allow-Origin": ORIGINS.includes(origin) ? origin : ORIGINS[0],
    "Vary": "Origin",
    "Access-Control-Allow-Headers": "apikey, content-type",
    "Access-Control-Allow-Methods": "POST, OPTIONS",
    "Content-Type": "application/json",
  };
  const json = (b: unknown, status = 200) => new Response(JSON.stringify(b), { status, headers });
  if (req.method === "OPTIONS") return new Response(null, { status: 204, headers });
  if (req.method !== "POST") return json({ error: "method" }, 405);
  if (req.headers.get("apikey") !== KEY) return json({ error: "key" }, 401);

  let domain = "";
  try {
    const raw = String((await req.json()).domain ?? "").slice(0, 253);
    domain = new URL("http://" + raw).hostname; // minúsculas e acentos convertidos
  } catch { return json({ error: "domain" }, 400); }
  if (!/^([a-z0-9]([a-z0-9-]{0,61}[a-z0-9])?\.)+[a-z][a-z0-9-]*[a-z0-9]$/.test(domain)) return json({ error: "domain" }, 400);

  try { return json({ ok: await receives(domain) }); } catch { return json({ ok: true, unknown: true }); }
});
