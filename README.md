# IEValidator Pro API

[![License: MIT](https://img.shields.io/badge/License-MIT-blue.svg)](https://opensource.org/licenses/MIT)
[![SINTEGRA](https://img.shields.io/badge/SINTEGRA-27%20Estados-0284c7.svg)](https://www.confaz.fazenda.gov.br)

Validação algorítmica e formatação de **Inscrição Estadual (IE)** dos 27
estados do Brasil (padrão SINTEGRA / CONFAZ), por UF.

- **Stack:** JavaScript em Cloudflare Worker (borda), somente leitura.
- **Host atual:** `https://ievalidator-pro-api.lukbras847.workers.dev`
- **Chave:** não é obrigatória para o uso público (ver limites abaixo).

## Endpoints

| Método | Rota | Descrição |
| --- | --- | --- |
| GET | `/health` (ou `/api/ie/health`) | Saúde do serviço |
| GET | `/api/ie?uf=SP&ie=<ie>` | Valida uma IE na UF informada |
| GET | `/api/ie/<UF>/<ie>` | Mesma validação, UF e IE no caminho |
| GET | `/api/ie/estados` | Lista as 27 UFs e seus formatos de IE |
| POST | `/api/ie/lote` | Valida várias IEs de uma vez (JSON) |
| GET | `/api/ie/cnpj/<cnpj14>` | Busca IEs associadas a um CNPJ (consulta externa) |

## Exemplos (dados sintéticos)

Validação individual — IE de exemplo inválida, só para ilustrar o formato:

```bash
curl "https://ievalidator-pro-api.lukbras847.workers.dev/api/ie?uf=SP&ie=111111111111"
# {"ok":false,"uf":"SP","valido":false,"motivo":"..."}
```

Estados suportados e saúde:

```bash
curl "https://ievalidator-pro-api.lukbras847.workers.dev/api/ie/estados"
curl "https://ievalidator-pro-api.lukbras847.workers.dev/health"
```

Lote (máx. 50 itens por requisição no uso público):

```bash
curl -X POST "https://ievalidator-pro-api.lukbras847.workers.dev/api/ie/lote" \
  -H "Content-Type: application/json" \
  -d '{"itens":[{"uf":"SP","ie":"111111111111"},{"uf":"RJ","ie":"ISENTO"}]}'
```

## Limites antiabuso (uso público, sem chave)

- **60 requisições/minuto por IP** (custo ponderado: lote e consulta por
  CNPJ custam mais tokens que uma validação simples).
- Lote: até **50 itens**; corpo da requisição até **16 KB**; IE até 32
  caracteres. Excesso retorna `400`/`413`, sem corte silencioso.
- Ao estourar o limite: `429` com `Retry-After`; os headers
  `X-RateLimit-Limit` e `X-RateLimit-Remaining` mostram o saldo.
- Respostas determinísticas podem vir do cache de borda
  (`X-Edge-Cache: HIT`) e não consomem limite.
- Rota desconhecida retorna `404`; método errado, `405`.

## Uso local (SDK)

O núcleo de validação também está neste repositório em
`ievalidator-pro.js` (módulo ES, sem dependências):

```javascript
import { IEValidatorPro } from './ievalidator-pro.js';

const resultado = IEValidatorPro.validar('SP', '111111111111');
console.log(resultado.valido); // false (exemplo sintético)

const isento = IEValidatorPro.validar('RJ', 'ISENTO');
console.log(isento.isento); // true
```

Testes:

```bash
npm test
```

## Licença

Licença **MIT** © 2026 Clepta Tech.
