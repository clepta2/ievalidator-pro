# Sync do Worker vivo v2 (antiabuso) para o repositório

Registro de divergências entre o Worker em produção e a `main`, para revisão
antes de qualquer merge. Este lote **não** faz deploy nem merge: só sincroniza
o código vivo para uma branch.

## Vivo conferido (somente leitura, 2026-12-15)

- Conta Cloudflare: **maputo3** (a conta `sistemaie` está vazia; o vivo está
  em maputo3 — não confundir as contas).
- Worker: `ievalidator-pro-api`, host
  `https://ievalidator-pro-api.maputo3.workers.dev`.
- Versão viva: `178fde1b-0069-48b0-ba5c-4eee7327e898` (v2), deployment
  `ef70f57f-9dad-4a9f-9503-9bdb62a274f0` a 100%. Rollback conhecido: v1
  `8b058b36-32bb-4c47-b794-2e718e13fc61`.
- `compatibility_date` vivo: `2026-10-01` (igual ao `wrangler.toml` da main).
- Bindings vivos (nome/tipo): `API_VERSION`, `DOCS_URL`, `ENVIRONMENT`,
  `GITHUB_REPO`, `SERVICE_NAME` — todos `plain_text`, iguais aos `[vars]` do
  `wrangler.toml` da main. Nenhum binding de secret/KV/D1/R2 listado; sem
  secret `API_KEY`/`PRO_KEY` configurado, ninguém eleva o limite.
- Observability viva: `enabled=true`, `redact_query_string=true`, logs
  habilitados com persistência, traces desabilitados.

## O que muda neste lote

- `worker.js`: reaplicado o código vivo v2 (bundle único, sem `import` de
  `./ievalidator-pro.js` — o validador vai embutido), preservando o header
  com `@license MIT` que já existia na main. Nenhum outro arquivo de código
  foi tocado; `ievalidator-pro.js` (SDK) continua como está na main.
- Comportamento antiabuso do v2 em relação à main antiga: chave só eleva o
  limite (300/min, lote 200) se for igual a um secret `API_KEY`/`PRO_KEY`
  (comparação em tempo constante); prefixo `ie_live_`/`ie_pro_`/`ie_master_`/
  `pnt_live_` **não** eleva nada; bucket de rate limit é sempre o IP
  (60/min público); health mínimo sem oráculo de tier/limite; método errado
  responde 405; cache de borda com chave canônica; custo ponderado para lote
  e consulta CNPJ; teto de corpo do lote.
- Comentário interno do código vivo ainda diz "PREVIEW ANTIABUSO — nao
  publicado, sem deployment", texto anterior ao deploy da v2. Foi mantido
  como está no vivo para o sync ser fiel; corrigir o comentário é lote
  separado, se desejado.

## Divergências pendentes (não resolvidas neste lote)

1. **`wrangler.toml` × observability viva**: a main só tem
   `[observability] enabled = true`. O vivo tem ainda
   `redact_query_string = true` e detalhe de logs/traces. Um deploy futuro a
   partir do `wrangler.toml` atual pode perder o `redact_query_string`.
   Decidir e alinhar o `wrangler.toml` em lote próprio antes de qualquer
   deploy pelo repo.
2. **Workers Builds desconhecido**: não foi confirmado se há build/deploy
   automático ligado a este repositório. Enquanto não confirmado, merge na
   main não deve ser presumido inofensivo nem presumido como deploy.
3. **Ordem/conflito com o PR #1 (README)**: o PR #1
   (`docs/readme-ie-lote01`) mexe só no `README.md`; este lote mexe em
   `worker.js` + este doc. Não há conflito de arquivo entre eles; podem ser
   revisados em qualquer ordem. Se o README do PR #1 descrever limites/host,
   conferir se continua batendo com o v2 após os dois merges.
4. **Licença MIT sem arquivo `LICENSE`**: `package.json` declara MIT, o
   README mostra badge MIT e o header do `worker.js` tem `@license MIT`, mas
   não há arquivo `LICENSE` na raiz. Divergência registrada, pendente de
   decisão — este lote não cria o arquivo.
5. **Conta `sistemaie` vazia × vivo em maputo3**: o Worker vivo está na
   conta maputo3; a conta sistemaie não tem esse Worker. Qualquer automação
   futura deve mirar maputo3 para este serviço, ou migrar de conta de forma
   explícita e planejada.

## Validação deste lote

- `node --check worker.js` OK.
- Harness sintético local, stubado e sem rede (cache stub, `fetch` global
  proibido): health mínimo sem header de limite; chave falsa com prefixo
  `ie_live_` não eleva (limite público 60); IE sintética válida/inválida
  (exemplo público do README e variação de dígito); método errado 405.
- Produção: no máximo 1 `GET /health` declarado (200, corpo mínimo).
  Nenhum smoke pesado.
- Scan de segredo e de referencia externa nos arquivos do commit: sem segredo e sem referência
  a sistema externo no código sincronizado.

## Rollback

Fechar o PR draft e apagar a branch `sync/vivo-v2`. Nada em produção muda
com este lote; o rollback do Worker vivo continua sendo voltar para a v1
`8b058b36-32bb-4c47-b794-2e718e13fc61` na Cloudflare, fora deste lote.
