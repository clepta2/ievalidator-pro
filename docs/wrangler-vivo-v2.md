# wrangler.toml equivalente ao Worker vivo v2

Registro de equivalência entre o Worker em produção e o `wrangler.toml`
deste lote, para revisão antes de qualquer merge. Este lote **não** faz
deploy nem merge: só declara no repositório a configuração que já está
viva, em PR draft.

## Vivo conferido (somente leitura, 2026-12-15)

- Conta Cloudflare: **maputo3** (a conta `sistemaie` está vazia; o vivo
  está em maputo3). Host: `ievalidator-pro-api.maputo3.workers.dev`
  (`workers_dev` e previews habilitados no vivo).
- Worker: `ievalidator-pro-api`, versão viva
  `178fde1b-0069-48b0-ba5c-4eee7327e898` (v2), deployment
  `ef70f57f-9dad-4a9f-9503-9bdb62a274f0` a 100%.
- Rollback conhecido do vivo: v1 `8b058b36-32bb-4c47-b794-2e718e13fc61`,
  só em emergência, porque reexpõe a falha que a v2 corrigiu.
- `compatibility_date = "2026-10-01"`, `compatibility_flags = []`,
  `logpush = false`, sem cron/schedules, sem placement, sem tags e sem
  tail consumers no vivo.
- Bindings vivos: só 5 `plain_text` — `API_VERSION`, `DOCS_URL`,
  `ENVIRONMENT`, `GITHUB_REPO`, `SERVICE_NAME` — iguais aos `[vars]`
  declarados. Nenhum binding KV/R2/D1/Durable Object/queue/service e
  nenhum secret configurado: sem chave obrigatória, e chave falsa ou
  só com prefixo não eleva limite.
- Observability viva: `enabled = true`, `head_sampling_rate = 1`,
  `redact_query_string = true`; logs `enabled = true`,
  `head_sampling_rate = 1`, `persist = true`, `invocation_logs = true`;
  traces `enabled = false`, `head_sampling_rate = 1`, `persist = true`.

## Divergência que este lote corrige (vivo × main)

A `main` só declarava `[observability] enabled = true`. Faltavam
`redact_query_string = true`, as taxas de amostragem, o detalhe de
logs/traces, `preview_urls = true`, `logpush = false` e
`compatibility_flags = []`. Um deploy futuro a partir do
`wrangler.toml` antigo poderia derrubar o `redact_query_string` do
vivo. Nome, `main = "worker.js"`, `compatibility_date`,
`workers_dev = true` e os 5 `[vars]` já batiam com o vivo e não mudam.

Não declarados de propósito, por serem o padrão/vazio no vivo:
`usage_model` (standard), placement, tags, tail consumers, cron,
rotas/domínios customizados e qualquer binding de recurso. Nenhum
recurso, rota, domínio ou var foi inventado neste lote.

## Ordem de merge e checklist pré-merge

- [ ] Merge só depois do PR #2 (`sync/vivo-v2`, código vivo v2);
      este lote mexe só em `wrangler.toml` + este doc, sem conflito de
      arquivo com o PR #2 (`worker.js`, `docs/sync-vivo-v2.md`) nem com
      o PR #1 (`README.md`).
- [ ] Confirmar Workers Builds/CI deste repositório antes do merge:
      hoje é desconhecido se merge na `main` dispara build/deploy
      automático. Não publicar do repo antes de confirmar Builds e a
      equivalência completa código + configuração.
- [ ] Decisão de licença pendente: MIT declarado (README/package)
      sem arquivo `LICENSE` no repo. Não resolvido neste lote.
- [ ] Antes de qualquer deploy futuro pelo repo, reconferir versão e
      deployment vivos e revalidar esta equivalência; se o vivo tiver
      mudado, atualizar este doc e o `wrangler.toml` antes.
- [ ] Nenhum deploy foi feito neste lote e o Worker vivo não foi
      tocado.

## Rollback

Fechar o PR deste lote e apagar a branch `fix/wrangler-vivo-v2`.
Produção não muda com este lote.
