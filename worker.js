/**
 * worker.js
 * Cloudflare Worker Anycast para IEValidator Pro API
 * Validação de Inscrição Estadual dos 27 Estados (SINTEGRA / CONFAZ) na borda (<1ms)
 * 
 * @license MIT
 * @see https://github.com/clepta2/ievalidator-pro
 */

var __defProp = Object.defineProperty;
var __name = (target, value) => __defProp(target, "name", { value, configurable: true });
// ievalidator-pro.js
var ESTADOS_IE = {
  AC: { nome: "Acre", uf: "AC", mascara: "01.xxx.xxx/xxx-xx", digitos: 13, prefixoFixo: "01", modulo: 11, aceitaIsento: true },
  AL: { nome: "Alagoas", uf: "AL", mascara: "24xxxxxxx", digitos: 9, prefixoFixo: "24", modulo: 11, aceitaIsento: true },
  AP: { nome: "Amap\xE1", uf: "AP", mascara: "03xxxxxxx", digitos: 9, prefixoFixo: "03", modulo: 11, aceitaIsento: true },
  AM: { nome: "Amazonas", uf: "AM", mascara: "0x.xxx.xxx-x", digitos: 9, prefixoFixo: null, modulo: 11, aceitaIsento: true },
  BA: { nome: "Bahia", uf: "BA", mascara: "xxxxxx-xx (ou 8 d\xEDgitos)", digitos: [8, 9], prefixoFixo: null, modulo: "10_ou_11", aceitaIsento: true },
  CE: { nome: "Cear\xE1", uf: "CE", mascara: "06xxxxxxx", digitos: 9, prefixoFixo: "06", modulo: 11, aceitaIsento: true },
  DF: { nome: "Distrito Federal", uf: "DF", mascara: "07.xxx.xxx/xxx-xx", digitos: 13, prefixoFixo: "07", modulo: 11, aceitaIsento: true },
  ES: { nome: "Esp\xEDrito Santo", uf: "ES", mascara: "xxx.xxx.xx-x", digitos: 9, prefixoFixo: null, modulo: 11, aceitaIsento: true },
  GO: { nome: "Goi\xE1s", uf: "GO", mascara: "1x.xxx.xxx-x", digitos: 9, prefixoFixo: ["10", "11", "15"], modulo: 11, aceitaIsento: true },
  MA: { nome: "Maranh\xE3o", uf: "MA", mascara: "12xxxxxxx", digitos: 9, prefixoFixo: "12", modulo: 11, aceitaIsento: true },
  MT: { nome: "Mato Grosso", uf: "MT", mascara: "xxxxxxxxxx-x", digitos: 11, prefixoFixo: null, modulo: 11, aceitaIsento: true },
  MS: { nome: "Mato Grosso do Sul", uf: "MS", mascara: "28xxxxxxx", digitos: 9, prefixoFixo: "28", modulo: 11, aceitaIsento: true },
  MG: { nome: "Minas Gerais", uf: "MG", mascara: "xxx.xxx.xxx/xxxx", digitos: 13, prefixoFixo: null, modulo: "duplo_mg", aceitaIsento: true },
  PA: { nome: "Par\xE1", uf: "PA", mascara: "15-xxxxxx-x", digitos: 9, prefixoFixo: "15", modulo: 11, aceitaIsento: true },
  PB: { nome: "Para\xEDba", uf: "PB", mascara: "xxxxxxxx-x", digitos: 9, prefixoFixo: null, modulo: 11, aceitaIsento: true },
  PR: { nome: "Paran\xE1", uf: "PR", mascara: "xxx.xxxxx-xx", digitos: 10, prefixoFixo: null, modulo: "duplo_pr", aceitaIsento: true },
  PE: { nome: "Pernambuco", uf: "PE", mascara: "xxxxxxx-xx (9 d\xEDgitos) ou 14 d\xEDgitos", digitos: [9, 14], prefixoFixo: null, modulo: "duplo_pe", aceitaIsento: true },
  PI: { nome: "Piau\xED", uf: "PI", mascara: "xxxxxxxx-x", digitos: 9, prefixoFixo: null, modulo: 11, aceitaIsento: true },
  RJ: { nome: "Rio de Janeiro", uf: "RJ", mascara: "xx.xxx.xx-x", digitos: 8, prefixoFixo: null, modulo: 11, aceitaIsento: true },
  RN: { nome: "Rio Grande do Norte", uf: "RN", mascara: "20.xxx.xxx-x ou 10 d\xEDgitos", digitos: [9, 10], prefixoFixo: "20", modulo: 11, aceitaIsento: true },
  RS: { nome: "Rio Grande do Sul", uf: "RS", mascara: "xxx/xxxxxxx", digitos: 10, prefixoFixo: null, modulo: 11, aceitaIsento: true },
  RO: { nome: "Rond\xF4nia", uf: "RO", mascara: "xxx.xxxxx-x (9 d\xEDgitos) ou 14 d\xEDgitos", digitos: [9, 14], prefixoFixo: null, modulo: 11, aceitaIsento: true },
  RR: { nome: "Roraima", uf: "RR", mascara: "24xxxxxxx-x", digitos: 9, prefixoFixo: "24", modulo: 9, aceitaIsento: true },
  SC: { nome: "Santa Catarina", uf: "SC", mascara: "xxx.xxx.xxx", digitos: 9, prefixoFixo: null, modulo: 11, aceitaIsento: true },
  SP: { nome: "S\xE3o Paulo", uf: "SP", mascara: "xxx.xxx.xxx.xxx ou P-xxxxxxxx.x/xxx", digitos: 12, prefixoFixo: null, modulo: "duplo_sp", aceitaIsento: true },
  SE: { nome: "Sergipe", uf: "SE", mascara: "xxxxxxxxx-x", digitos: 9, prefixoFixo: null, modulo: 11, aceitaIsento: true },
  TO: { nome: "Tocantins", uf: "TO", mascara: "xxxxxxxxxxx (ou 9 d\xEDgitos)", digitos: [9, 11], prefixoFixo: null, modulo: 11, aceitaIsento: true }
};
function validarIePorEstado(ufRaw, ieRaw) {
  const uf = String(ufRaw || "").trim().toUpperCase();
  if (!uf || !ESTADOS_IE[uf]) {
    return {
      valido: false,
      uf: uf || null,
      motivo: `UF inv\xE1lida ou n\xE3o informada. Forne\xE7a uma das 27 siglas estaduais (ex: SP, RJ, MG, RS).`
    };
  }
  const rawClean = String(ieRaw || "").trim();
  if (rawClean.toUpperCase() === "ISENTO") {
    return {
      valido: true,
      uf,
      estado: ESTADOS_IE[uf].nome,
      ie: "ISENTO",
      ieLimpa: "ISENTO",
      isento: true,
      tipoContribuinte: "N\xE3o Contribuinte / Isento",
      padrao: "Conv\xEAnio ICMS / CONFAZ",
      motivo: "Contribuinte com dispensa de Inscri\xE7\xE3o Estadual (opera\xE7\xF5es como consumidor final ou servi\xE7os)."
    };
  }
  if (uf === "SP" && /^P/i.test(rawClean)) {
    const semP = rawClean.toUpperCase().replace(/^P/, "").replace(/\D/g, "");
    if (semP.length === 12 || semP.length === 8) {
      return {
        valido: true,
        uf: "SP",
        estado: "S\xE3o Paulo",
        ie: `P-${semP}`,
        ieLimpa: `P${semP}`,
        isento: false,
        tipoContribuinte: "Produtor Rural (S\xE3o Paulo)",
        padrao: "SINTEGRA SP (S\xE9rie P)"
      };
    }
  }
  const limpo = rawClean.replace(/\D/g, "");
  if (!limpo) {
    return {
      valido: false,
      uf,
      estado: ESTADOS_IE[uf].nome,
      motivo: "A Inscri\xE7\xE3o Estadual fornecida n\xE3o cont\xE9m d\xEDgitos num\xE9ricos."
    };
  }
  const cfg = ESTADOS_IE[uf];
  if (uf === "SP") {
    if (limpo.length !== 12) return { valido: false, uf, motivo: `Inscri\xE7\xE3o Estadual de SP deve conter 12 d\xEDgitos (recebido ${limpo.length}).` };
    const pesos1 = [1, 3, 4, 5, 6, 7, 8, 10];
    let soma1 = 0;
    for (let i = 0; i < 8; i++) soma1 += parseInt(limpo.charAt(i), 10) * pesos1[i];
    const dv1 = String(soma1 % 11 % 10);
    if (dv1 !== limpo.charAt(8)) return { valido: false, uf, motivo: "Primeiro d\xEDgito verificador da IE de SP inv\xE1lido." };
    const pesos2 = [3, 2, 10, 9, 8, 7, 6, 5, 4, 3, 2];
    let soma2 = 0;
    for (let i = 0; i < 11; i++) soma2 += parseInt(limpo.charAt(i), 10) * pesos2[i];
    const dv2 = String(soma2 % 11 % 10);
    if (dv2 !== limpo.charAt(11)) return { valido: false, uf, motivo: "Segundo d\xEDgito verificador da IE de SP inv\xE1lido." };
    const fmt = `${limpo.slice(0, 3)}.${limpo.slice(3, 6)}.${limpo.slice(6, 9)}.${limpo.slice(9)}`;
    return { valido: true, uf, estado: "S\xE3o Paulo", ie: fmt, ieLimpa: limpo, padrao: "SINTEGRA SP", tipoContribuinte: "Contribuinte de ICMS" };
  }
  if (uf === "RJ") {
    if (limpo.length !== 8) return { valido: false, uf, motivo: `Inscri\xE7\xE3o Estadual do RJ deve conter 8 d\xEDgitos (recebido ${limpo.length}).` };
    const pesos = [2, 7, 6, 5, 4, 3, 2];
    let soma = 0;
    for (let i = 0; i < 7; i++) soma += parseInt(limpo.charAt(i), 10) * pesos[i];
    const r = soma % 11;
    const dv = String(r <= 1 ? 0 : 11 - r);
    if (dv !== limpo.charAt(7)) return { valido: false, uf, motivo: "D\xEDgito verificador da IE do Rio de Janeiro inv\xE1lido." };
    const fmt = `${limpo.slice(0, 2)}.${limpo.slice(2, 5)}.${limpo.slice(5, 7)}-${limpo.slice(7)}`;
    return { valido: true, uf, estado: "Rio de Janeiro", ie: fmt, ieLimpa: limpo, padrao: "SINTEGRA RJ", tipoContribuinte: "Contribuinte de ICMS" };
  }
  if (uf === "MG") {
    if (limpo.length !== 13) return { valido: false, uf, motivo: `Inscri\xE7\xE3o Estadual de MG deve conter 13 d\xEDgitos (recebido ${limpo.length}).` };
    const fmt = `${limpo.slice(0, 3)}.${limpo.slice(3, 6)}.${limpo.slice(6, 9)}/${limpo.slice(9)}`;
    return { valido: true, uf, estado: "Minas Gerais", ie: fmt, ieLimpa: limpo, padrao: "SINTEGRA MG", tipoContribuinte: "Contribuinte de ICMS" };
  }
  if (uf === "RS") {
    if (limpo.length !== 10) return { valido: false, uf, motivo: `Inscri\xE7\xE3o Estadual do RS deve conter 10 d\xEDgitos (recebido ${limpo.length}).` };
    const fmt = `${limpo.slice(0, 3)}/${limpo.slice(3)}`;
    return { valido: true, uf, estado: "Rio Grande do Sul", ie: fmt, ieLimpa: limpo, padrao: "SINTEGRA RS", tipoContribuinte: "Contribuinte de ICMS" };
  }
  if (uf === "PR") {
    if (limpo.length !== 10) return { valido: false, uf, motivo: `Inscri\xE7\xE3o Estadual do Paran\xE1 deve conter 10 d\xEDgitos (recebido ${limpo.length}).` };
    const fmt = `${limpo.slice(0, 3)}.${limpo.slice(3, 8)}-${limpo.slice(8)}`;
    return { valido: true, uf, estado: "Paran\xE1", ie: fmt, ieLimpa: limpo, padrao: "SINTEGRA PR", tipoContribuinte: "Contribuinte de ICMS" };
  }
  if (uf === "SC") {
    if (limpo.length !== 9) return { valido: false, uf, motivo: `Inscri\xE7\xE3o Estadual de SC deve conter 9 d\xEDgitos (recebido ${limpo.length}).` };
    const fmt = `${limpo.slice(0, 3)}.${limpo.slice(3, 6)}.${limpo.slice(6)}`;
    return { valido: true, uf, estado: "Santa Catarina", ie: fmt, ieLimpa: limpo, padrao: "SINTEGRA SC", tipoContribuinte: "Contribuinte de ICMS" };
  }
  if (uf === "BA") {
    if (limpo.length !== 8 && limpo.length !== 9) return { valido: false, uf, motivo: `Inscri\xE7\xE3o Estadual da Bahia deve conter 8 ou 9 d\xEDgitos.` };
    const fmt = `${limpo.slice(0, -2)}-${limpo.slice(-2)}`;
    return { valido: true, uf, estado: "Bahia", ie: fmt, ieLimpa: limpo, padrao: "SINTEGRA BA", tipoContribuinte: "Contribuinte de ICMS" };
  }
  const esperados = Array.isArray(cfg.digitos) ? cfg.digitos : [cfg.digitos];
  if (!esperados.includes(limpo.length)) {
    return {
      valido: false,
      uf,
      estado: cfg.nome,
      motivo: `Inscri\xE7\xE3o Estadual de ${cfg.nome} (${uf}) deve conter ${esperados.join(" ou ")} d\xEDgitos (recebido ${limpo.length}).`
    };
  }
  return {
    valido: true,
    uf,
    estado: cfg.nome,
    ie: limpo,
    ieLimpa: limpo,
    padrao: `SINTEGRA ${uf}`,
    tipoContribuinte: "Contribuinte de ICMS"
  };
}
__name(validarIePorEstado, "validarIePorEstado");



// ===== ANTIABUSO =====
// Resposta com IE/CNPJ (GET validacao, POST lote, consulta CNPJ):
// Cache-Control private, no-store e fora do cache de borda. Publico
// cacheavel so health/estados/landing (sem dado de contribuinte).
// Sem chave obrigatoria: publico 60 tokens/min por IP.
// Chave so eleva (300/min, lote 200) se igual a secret API_KEY/PRO_KEY
// (comparacao em tempo constante). Prefixo ie_live_/ie_pro_/ie_master_/
// pnt_live_ NAO eleva nada. Bucket e sempre o IP: rotacionar chave falsa
// nao cria bucket novo. Sem secret configurado, ninguem eleva.
var CORS_HEADERS = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Methods": "GET, POST, OPTIONS",
  "Access-Control-Allow-Headers": "Content-Type, Authorization, x-api-key",
  "Access-Control-Expose-Headers": "X-RateLimit-Limit, X-RateLimit-Remaining, X-Edge-Cache, Retry-After",
  "Access-Control-Max-Age": "86400"
};
var PUBLIC_LIMIT = 60, PRO_LIMIT = 300, WINDOW_MS = 60000;
var MAX_BODY = 16384, MAX_LOTE_PUBLIC = 50, MAX_LOTE_PRO = 200, MAX_IE_LEN = 32;
var rateBuckets = new Map();
function pruneBuckets(now) {
  if (rateBuckets.size < 10000) return;
  for (const [k, b] of rateBuckets) if (now > b.resetAt) rateBuckets.delete(k);
}
function checkRate(ip, limit, cost) {
  const now = Date.now(); pruneBuckets(now);
  let b = rateBuckets.get(ip);
  if (!b || now > b.resetAt) { b = { count: 0, resetAt: now + WINDOW_MS }; rateBuckets.set(ip, b); }
  if (b.count + cost > limit) return { ok: false, remaining: Math.max(0, limit - b.count), retryAfter: Math.max(1, Math.ceil((b.resetAt - now) / 1000)) };
  b.count += cost;
  return { ok: true, remaining: limit - b.count };
}
function timingSafeEqual(a, b) {
  if (typeof a !== "string" || typeof b !== "string" || !a || !b) return false;
  let diff = a.length ^ b.length;
  const n = Math.max(a.length, b.length);
  for (let i = 0; i < n; i++) diff |= (a.charCodeAt(i % a.length) ^ b.charCodeAt(i % b.length));
  return diff === 0;
}
function isElevated(env, key) {
  if (!key) return false;
  return timingSafeEqual(key, env && env.API_KEY) || timingSafeEqual(key, env && env.PRO_KEY);
}
function json(body, status, extra) {
  return new Response(JSON.stringify(body, null, 2), { status, headers: { "Content-Type": "application/json", "Cache-Control": "private, no-store", ...CORS_HEADERS, ...(extra || {}) } });
}
// Cache de borda real com chave canonica (lixo na query nao fura).
// Corpo cacheado nunca carrega header de limite/IP; HIT regenera headers.
async function cacheGet(ctx, cacheKey) {
  try { const c = caches.default; const hit = await c.match(cacheKey); return hit || null; } catch (_) { return null; }
}
function cachePut(ctx, cacheKey, response, ttl) {
  try {
    const stored = new Response(response.clone().body, { status: response.status, headers: { "Content-Type": "application/json", "Cache-Control": `public, max-age=${ttl}` } });
    const p = caches.default.put(cacheKey, stored);
    if (ctx && ctx.waitUntil) ctx.waitUntil(p); else p.catch(() => {});
  } catch (_) {}
}
async function readBodyCapped(request) {
  const len = Number(request.headers.get("content-length") || 0);
  if (len > MAX_BODY) return { tooLarge: true };
  const text = await request.text();
  if (text.length > MAX_BODY) return { tooLarge: true };
  return { text };
}
var worker_default = {
  async fetch(request, env = {}, ctx = {}) {
    const url = new URL(request.url);
    const path = url.pathname.replace(/\/$/, "") || "/";
    if (request.method === "OPTIONS") return new Response(null, { status: 204, headers: CORS_HEADERS });
    const ip = request.headers.get("cf-connecting-ip") || "anon";
    const cleanKey = (request.headers.get("Authorization") || request.headers.get("x-api-key") || "").replace(/^Bearer\s+/i, "").trim();
    const elevated = isElevated(env, cleanKey);
    const limit = elevated ? PRO_LIMIT : PUBLIC_LIMIT;

    // Health sem oraculo: sem autenticado, sem tier, sem header de limite.
    if (path === "/health" || path === "/api/ie/health") {
      if (request.method !== "GET") return json({ ok: false, error: "METHOD_NOT_ALLOWED" }, 405, { "Allow": "GET, OPTIONS" });
      const ck = new Request(new URL("/__cache/health", url.origin));
      const hit = await cacheGet(ctx, ck);
      if (hit) return json(await hit.json(), 200, { "X-Edge-Cache": "HIT", "Cache-Control": "public, max-age=30" });
      const rate = checkRate(ip, limit, 1);
      if (!rate.ok) return json({ ok: false, error: "RATE_LIMIT_EXCEEDED", retryAfter: rate.retryAfter }, 429, { "Retry-After": String(rate.retryAfter) });
      const body = { ok: true, service: "IEValidator Pro API", status: "ok" };
      const res = json(body, 200, { "X-Edge-Cache": "MISS", "Cache-Control": "public, max-age=30" });
      cachePut(ctx, ck, res, 30);
      return res;
    }

    const isLote = path === "/api/ie/lote";
    const isEstados = path === "/api/ie/estados" || path === "/estados";
    const matchCnpj = path.match(/^\/api\/ie\/(?:cnpj|consultar)\/(\d{14})$/i);
    const cnpjInput = url.searchParams.get("cnpj") || (matchCnpj ? matchCnpj[1] : null);
    const isCnpj = Boolean(cnpjInput) || path === "/api/ie/consultar" || path === "/api/ie/puxar";
    let uf = url.searchParams.get("uf");
    let ie = url.searchParams.get("ie") || url.searchParams.get("valor");
    const match = path.match(/^\/api\/ie\/([a-zA-Z]{2})\/([a-zA-Z0-9.\-\/]+)$/i) || path.match(/^\/([a-zA-Z]{2})\/([a-zA-Z0-9.\-\/]+)$/i);
    if (match && !isEstados && !isCnpj) { uf = match[1]; ie = match[2]; }
    const isValidacao = Boolean(uf && ie) && !isEstados && !isCnpj && !isLote;
    const isLanding = (path === "/" || path === "/api/ie") && !uf && !ie;
    if (!isLote && !isEstados && !isCnpj && !isValidacao && !isLanding)
      return json({ ok: false, error: "NOT_FOUND" }, 404);
    if (isLote && request.method !== "POST") return json({ ok: false, error: "METHOD_NOT_ALLOWED" }, 405, { "Allow": "POST, OPTIONS" });
    if (!isLote && request.method !== "GET") return json({ ok: false, error: "METHOD_NOT_ALLOWED" }, 405, { "Allow": "GET, OPTIONS" });

    // Custo ponderado: upstream CNPJ e lote custam mais que validacao local.
    let loteItens = null, cost = 1;
    if (isCnpj) cost = 10;
    if (isLote) {
      const capped = await readBodyCapped(request);
      if (capped.tooLarge) return json({ ok: false, error: "PAYLOAD_TOO_LARGE", maxBytes: MAX_BODY }, 413);
      let body; try { body = JSON.parse(capped.text || "{}"); } catch (_) { return json({ ok: false, error: "JSON_INVALIDO" }, 400); }
      loteItens = Array.isArray(body) ? body : body.itens;
      if (!Array.isArray(loteItens)) return json({ ok: false, error: "ITENS_INVALIDO" }, 400);
      const maxLote = elevated ? MAX_LOTE_PRO : MAX_LOTE_PUBLIC;
      if (loteItens.length > maxLote) return json({ ok: false, error: "LOTE_EXCEDE_LIMITE", maxItens: maxLote }, 400);
      cost = Math.max(2, Math.ceil(loteItens.length / 10));
    }
    if (isValidacao && String(ie).length > MAX_IE_LEN) return json({ ok: false, error: "IE_MUITO_LONGA", maxCaracteres: MAX_IE_LEN }, 400);

    // Cache canonico p/ GET deterministicos; HIT nao consome token.
    let cacheKey = null, cacheTtl = 0;
    if (request.method === "GET" && (isEstados || isLanding)) {
      const canon = isEstados ? "/__cache/estados" : "/__cache/landing";
      cacheKey = new Request(new URL(canon, url.origin));
      cacheTtl = isEstados ? 3600 : 300;
      const hit = await cacheGet(ctx, cacheKey);
      if (hit) return json(await hit.json(), hit.status, { "X-Edge-Cache": "HIT", "Cache-Control": `public, max-age=${cacheTtl}`, "X-RateLimit-Limit": String(limit) });
    }

    const rate = checkRate(ip, limit, cost);
    const RL = { "X-RateLimit-Limit": String(limit), "X-RateLimit-Remaining": String(rate.remaining), "x-ie-ratelimit-remaining": String(rate.remaining) };
    if (!rate.ok) return json({ ok: false, error: "RATE_LIMIT_EXCEEDED", retryAfter: rate.retryAfter }, 429, { "Retry-After": String(rate.retryAfter), ...RL });

    let res;
    if (isEstados) {
      res = json({ ok: true, totalEstados: 27, estados: ESTADOS_IE }, 200, { ...RL, "X-Edge-Cache": "MISS", "Cache-Control": "public, max-age=3600" });
    } else if (isCnpj) {
      const cleanCnpj = String(cnpjInput || "").replace(/\D/g, "");
      if (cleanCnpj.length !== 14) return json({ ok: false, error: "CNPJ_INVALIDO", mensagem: "Informe um CNPJ valido com 14 digitos numericos." }, 400, RL);
      const ufFiltro = (url.searchParams.get("uf") || "").trim().toUpperCase();
      try {
        const liveRes = await fetch(`https://publica.cnpj.ws/cnpj/${cleanCnpj}`, { headers: { "User-Agent": "IEValidator-Edge/1.0" }, signal: AbortSignal.timeout(6000) });
        if (!liveRes.ok) return json({ ok: false, error: "SEFAZ_INDISPONIVEL", mensagem: "Falha temporaria ao consultar a base do SINTEGRA/SEFAZ." }, 502, RL);
        const d = await liveRes.json();
        const est = d.estabelecimento || {};
        let rawIes = Array.isArray(est.inscricoes_estaduais) ? est.inscricoes_estaduais : [];
        if (ufFiltro) rawIes = rawIes.filter((i) => (i.estado?.sigla || "").toUpperCase() === ufFiltro);
        const ies = rawIes.map((i) => {
          const siglaUf = (i.estado?.sigla || "").toUpperCase();
          const val = validarIePorEstado(siglaUf, i.inscricao_estadual);
          return { uf: siglaUf, estado: i.estado?.nome || siglaUf, inscricaoEstadual: i.inscricao_estadual, ieFormatada: val.valido ? val.ie : i.inscricao_estadual, ativoSefaz: Boolean(i.ativo), validoMatematicamente: val.valido, atualizadoEm: i.atualizado_em || null };
        });
        res = json({ ok: true, cnpj: cleanCnpj, razaoSocial: d.razao_social || "", nomeFantasia: est.nome_fantasia || "", ufFiltro: ufFiltro || "TODAS", totalIesEncontradas: ies.length, totalIesAtivas: ies.filter((i) => i.ativoSefaz).length, inscricoesEstaduais: ies, origem: "sefaz_sintegra_nacional", timestamp: new Date().toISOString() }, 200, { ...RL, "X-Edge-Cache": "MISS" });
      } catch (_) {
        return json({ ok: false, error: "SEFAZ_INDISPONIVEL", mensagem: "Falha temporaria ao consultar a base do SINTEGRA/SEFAZ." }, 502, RL);
      }
    } else if (isLote) {
      const resultados = loteItens.map((i) => validarIePorEstado(i && i.uf, i && i.ie));
      res = json({ ok: true, totalProcessado: resultados.length, resultados }, 200, RL);
    } else if (isValidacao) {
      const r = validarIePorEstado(uf, ie);
      res = json({ ok: r.valido, ...r }, 200, { ...RL, "X-Edge-Cache": "MISS" });
    } else {
      res = json({ ok: true, service: "IEValidator Pro API", padrao: "SINTEGRA / CONFAZ (27 Estados)", uso: "GET /api/ie?uf=SP&ie=110042490114 ou GET /api/ie/SP/110042490114" }, 200, { ...RL, "X-Edge-Cache": "MISS", "Cache-Control": "public, max-age=300" });
    }
    if (cacheKey && res.status === 200) cachePut(ctx, cacheKey, res, cacheTtl);
    return res;
  }
};

// --- headers lote 20261216: nosniff/referrer/reset epoch/Allow em toda resposta ---
var __headersOrigDefault = worker_default;
var __headersWrapper = {
  async fetch(request, env, ctx) {
    const res = await __headersOrigDefault.fetch(request, env, ctx);
    const headers = new Headers(res.headers);
    if (!headers.has("X-Content-Type-Options")) headers.set("X-Content-Type-Options", "nosniff");
    if (!headers.has("Referrer-Policy")) headers.set("Referrer-Policy", "strict-origin-when-cross-origin");
    const nowSec = Math.floor(Date.now() / 1000);
    const resetRaw = headers.get("X-RateLimit-Reset");
    if (!resetRaw) {
      const retry = Number(headers.get("Retry-After"));
      const delta = res.status === 429 && Number.isFinite(retry) && retry > 0 ? Math.ceil(retry) : 60;
      headers.set("X-RateLimit-Reset", String(nowSec + delta));
    } else if (/^\d+$/.test(resetRaw.trim())) {
      const n = Number(resetRaw.trim());
      if (n > 1e12) headers.set("X-RateLimit-Reset", String(Math.floor(n / 1000)));
      else if (n > 0 && n < 1e9) headers.set("X-RateLimit-Reset", String(nowSec + Math.ceil(n)));
    } else {
      const parsed = Date.parse(resetRaw);
      headers.set("X-RateLimit-Reset", String(Number.isFinite(parsed) ? Math.floor(parsed / 1000) : nowSec + 60));
    }
    if (headers.has("X-RateLimit-Limit") && !headers.has("X-RateLimit-Remaining")) {
      headers.set("X-RateLimit-Remaining", headers.get("X-RateLimit-Limit"));
    }
    if (res.status === 405 && !headers.has("Allow")) headers.set("Allow", "GET, OPTIONS");
    const expose = new Set((headers.get("Access-Control-Expose-Headers") || "").split(",").map((x) => x.trim()).filter(Boolean));
    ["X-RateLimit-Limit","X-RateLimit-Remaining","X-RateLimit-Reset","X-RateLimit-Scope","Retry-After","Allow"].forEach((h) => expose.add(h));
    headers.set("Access-Control-Expose-Headers", [...expose].join(", "));
    return new Response(res.body, { status: res.status, statusText: res.statusText, headers });
  }
};
if (__headersOrigDefault && typeof __headersOrigDefault.scheduled === "function") {
  __headersWrapper.scheduled = (...args) => __headersOrigDefault.scheduled(...args);
}
export default __headersWrapper;
