# branch-cleaner

CLI em Node.js para remoção controlada de branches em repositórios GitHub.

## Principais recursos

- Remoção de branches sem atualização há mais de X dias
- Remoção de todas as branches elegíveis
- Remoção de branch específica
- Proteção por nome, prefixo e regex
- Modo `dry-run`
- Saída em JSON
- Relatório CSV
- Suporte a GitHub.com e GitHub Enterprise

## Branches protegidas por padrão

As branches abaixo nunca são removidas por padrão:

- `master`
- `develop`
- `main`
- `release/*`
- `release/hotfix/*`
- `release/custom/*`
- `release/custom/hotfix/*`
- `dependabot/*`

## Requisitos

- Node.js 18+
- Token GitHub com permissão para leitura e remoção de refs

## Instalação

```bash
npm install
```

## Autenticação

A aplicação resolve o token nesta ordem:

1. `--token`
2. `GITHUB_TOKEN`
3. `~/.config/branch-cleaner/token`
4. `gh auth token`

### Exemplo com variável de ambiente

```bash
export GITHUB_TOKEN=SEU_TOKEN
node src/index.js --repo owner/repo --dry-run
```

### Exemplo com arquivo local

```bash
mkdir -p ~/.config/branch-cleaner
printf '%s\n' 'SEU_TOKEN' > ~/.config/branch-cleaner/token
chmod 600 ~/.config/branch-cleaner/token
```

## Uso

```bash
node src/index.js --repo owner/repo [opções]
```

## Modos

- `stale`: remove branches sem atualização há mais de `--days`
- `all`: remove todas as branches elegíveis
- `branch`: remove apenas a branch informada em `--branch`

## Opções

- `--repo <owner/repo>`
- `--token <token>`
- `--host <url>`
- `--mode <stale|all|branch>`
- `--branch <name>`
- `--days <number>`
- `--dry-run`
- `--protect <branches>`
- `--protect-prefix <prefixes>`
- `--whitelist-regex <patterns>`
- `--blacklist-regex <patterns>`
- `--json`
- `--csv <file>`
- `--concurrency <number>`
- `--yes`

## Exemplos

### Simular remoção de branches antigas

```bash
node src/index.js \
  --repo owner/repo \
  --mode stale \
  --days 365 \
  --dry-run
```

### Remover todas as branches elegíveis

```bash
node src/index.js \
  --repo owner/repo \
  --mode all \
  --yes
```

### Remover branch específica

```bash
node src/index.js \
  --repo owner/repo \
  --mode branch \
  --branch feature/minha-branch \
  --yes
```

### Proteger branches adicionais por nome

```bash
node src/index.js \
  --repo owner/repo \
  --protect staging,production \
  --dry-run
```

### Proteger por prefixo

```bash
node src/index.js \
  --repo owner/repo \
  --protect-prefix feature/,hotfix/ \
  --dry-run
```

### Aplicar whitelist por regex

```bash
node src/index.js \
  --repo owner/repo \
  --mode all \
  --whitelist-regex "^release/.*$,^feature/protegida-.*$" \
  --dry-run
```

### Aplicar blacklist por regex

```bash
node src/index.js \
  --repo owner/repo \
  --mode all \
  --blacklist-regex "^feature/.*$,^bugfix/.*$" \
  --dry-run
```

### Gerar relatório CSV

```bash
node src/index.js \
  --repo owner/repo \
  --mode stale \
  --dry-run \
  --csv ./relatorio-branches.csv
```

### Saída em JSON

```bash
node src/index.js \
  --repo owner/repo \
  --mode stale \
  --dry-run \
  --json
```

### Usar GitHub Enterprise

```bash
node src/index.js \
  --repo owner/repo \
  --host https://github.seudominio.com/api/v3 \
  --mode stale \
  --dry-run
```

## Regras de remoção

Uma branch só será removida se:

- não estiver na lista padrão de protegidas
- não estiver na lista extra informada em `--protect`
- não corresponder a prefixos protegidos
- não corresponder à whitelist regex
- corresponder ao modo selecionado
- se `--blacklist-regex` for usada, corresponder a pelo menos uma regex informada

## Relatório CSV

Quando `--csv` for informado, o relatório contém:

- `branch`
- `action`
- `lastUpdate`
- `error`

## Testes

```bash
npm test
```

## Recomendação de uso

Executar primeiro em modo de simulação:

```bash
node src/index.js --repo owner/repo --mode stale --dry-run
```

Depois executar a remoção efetiva:

```bash
node src/index.js --repo owner/repo --mode stale --yes
```