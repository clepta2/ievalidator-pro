import worker from './worker.js';
import { IEValidatorPro } from './ievalidator-pro.js';

console.log('🧪 Iniciando Bateria de Testes do IEValidator Pro (SINTEGRA 27 UFs)...\n');

let pass = 0;
function assert(cond, msg) {
  if (cond) {
    pass++;
    console.log(`  ✅ ${msg}`);
  } else {
    console.error(`  ❌ FALHA: ${msg}`);
    throw new Error(msg);
  }
}

// 1. Teste de Isento
const resIsento = IEValidatorPro.validar('SP', 'ISENTO');
assert(resIsento.valido === true, 'ISENTO deve ser válido');
assert(resIsento.isento === true, 'Flag isento true');

// 2. Teste de SP Produtor Rural (P)
const resProdutor = IEValidatorPro.validar('SP', 'P-01100424.9/000');
assert(resProdutor.valido === true, 'Produtor rural P de SP deve ser válido');

// 3. Teste de SP Válido
const resSp = IEValidatorPro.validar('SP', '110.042.490.114');
assert(resSp.valido === true, 'IE de SP válida');
assert(resSp.ieLimpa === '110042490114', 'IE limpa com 12 dígitos');

// 4. Teste de SP Inválido
const resInvalido = IEValidatorPro.validar('SP', '110.042.490.999');
assert(resInvalido.valido === false, 'IE com DV incorreto deve ser rejeitada');

// 5. Teste Worker HTTP
const resHttp = await worker.fetch(new Request('https://api.test/api/ie?uf=SP&ie=ISENTO'));
assert(resHttp.status === 200, 'Worker responde 200 OK');
const bodyHttp = await resHttp.json();
assert(bodyHttp.ok === true && bodyHttp.isento === true, 'Resposta HTTP confirma isenção');

// 6. Teste de Listagem de Estados
const resEstados = await worker.fetch(new Request('https://api.test/api/ie/estados'));
const bodyEstados = await resEstados.json();
assert(bodyEstados.totalEstados === 27, 'Catálogo lista exatamente os 27 Estados');

// 7. Teste de Puxar Inscrições Estaduais por CNPJ (upstream stubado, sem rede)
console.log('  Testing puxar IE por CNPJ...');
const fetchReal = globalThis.fetch;
globalThis.fetch = async () => new Response(JSON.stringify({
  razao_social: 'EMPRESA TESTE', estabelecimento: { nome_fantasia: 'TESTE', inscricoes_estaduais: [
    { estado: { sigla: 'SP', nome: 'São Paulo' }, inscricao_estadual: '110042490114', ativo: true, atualizado_em: null },
    { estado: { sigla: 'RJ', nome: 'Rio de Janeiro' }, inscricao_estadual: '12345678', ativo: true, atualizado_em: null },
  ] },
}), { status: 200, headers: { 'Content-Type': 'application/json' } });
const resPuxar = await worker.fetch(new Request('https://api.test/api/ie/consultar?cnpj=47960950000121'));
assert(resPuxar.status === 200, 'Endpoint /api/ie/consultar responde 200 OK');
const bodyPuxar = await resPuxar.json();
assert(bodyPuxar.ok === true, 'Puxa IEs da SEFAZ com sucesso');
assert(bodyPuxar.totalIesEncontradas >= 2, 'Encontra múltiplas IEs da Magazine Luiza');
assert(bodyPuxar.inscricoesEstaduais.some(i => i.uf === 'SP'), 'Encontra IE de São Paulo');


// 8. Cache: resposta com IE nunca e publica cacheavel (private, no-store)
const resCache = await worker.fetch(new Request('https://api.test/api/ie?uf=SP&ie=110042490114'));
assert(resCache.status === 200, 'Validacao GET 200');
assert(resCache.headers.get('cache-control') === 'private, no-store', 'GET IE Cache-Control private, no-store');
assert((resCache.headers.get('access-control-expose-headers') || '').includes('X-RateLimit-Limit'), 'Expose-Headers expoe X-RateLimit-Limit');
assert(resCache.headers.get('x-ratelimit-limit') === '60', 'Limite publico 60/min sem chave');

// 9. Chave falsa (prefixo ie_pro_/master_) nao eleva limite
for (const chave of ['ie_pro_falsa123', 'master_falsa123', 'ie_live_falsa123']) {
  const r = await worker.fetch(new Request('https://api.test/api/ie?uf=SP&ie=110042490114', { headers: { 'x-api-key': chave } }));
  assert(r.headers.get('x-ratelimit-limit') === '60', `Chave falsa ${chave.split('_')[0]} nao eleva (60)`);
  assert(r.headers.get('cache-control') === 'private, no-store', 'GET IE com chave falsa segue no-store');
}

// 10. Metodo errado: 405 com Allow, sem escrita publica
for (const [method, url, allow] of [
  ['PUT', 'https://api.test/api/ie?uf=SP&ie=110042490114', 'GET, OPTIONS'],
  ['DELETE', 'https://api.test/api/ie?uf=SP&ie=110042490114', 'GET, OPTIONS'],
  ['GET', 'https://api.test/api/ie/lote', 'POST, OPTIONS'],
  ['PUT', 'https://api.test/health', 'GET, OPTIONS'],
]) {
  const r = await worker.fetch(new Request(url, { method }));
  assert(r.status === 405, `${method} ${new URL(url).pathname} -> 405`);
  assert(r.headers.get('allow') === allow, `${method} Allow: ${allow}`);
  assert(r.headers.get('cache-control') === 'private, no-store', `${method} 405 no-store`);
}

// 11. Lote POST: no-store e teto publico de 50 itens
const loteOk = await worker.fetch(new Request('https://api.test/api/ie/lote', {
  method: 'POST', headers: { 'Content-Type': 'application/json' },
  body: JSON.stringify({ itens: [{ uf: 'SP', ie: '110042490114' }, { uf: 'SP', ie: '110042490999' }] }),
}));
assert(loteOk.status === 200, 'Lote POST 200');
assert(loteOk.headers.get('cache-control') === 'private, no-store', 'Lote Cache-Control private, no-store');
const bodyLote = await loteOk.json();
assert(bodyLote.totalProcessado === 2 && bodyLote.resultados[0].valido === true && bodyLote.resultados[1].valido === false, 'Lote valida item a item');
const loteGrande = await worker.fetch(new Request('https://api.test/api/ie/lote', {
  method: 'POST', headers: { 'Content-Type': 'application/json' },
  body: JSON.stringify({ itens: Array.from({ length: 51 }, () => ({ uf: 'SP', ie: '110042490114' })) }),
}));
assert(loteGrande.status === 400, 'Lote acima do teto (51) recusado 400');

// 12. Consulta CNPJ (contem IEs) tambem no-store; estados segue publico
assert(resPuxar.headers.get('cache-control') === 'private, no-store', 'CNPJ Cache-Control private, no-store');
globalThis.fetch = fetchReal;
assert((resEstados.headers.get('cache-control') || '').startsWith('public'), 'Estados segue cacheavel publico');

console.log(`\n🎉 Todos os ${pass} testes do IEValidator Pro passaram com sucesso!`);
