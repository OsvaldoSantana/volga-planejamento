<!-- BEGIN:nextjs-agent-rules -->

## This is NOT the Next.js you know

This version has breaking changes — APIs, conventions, and file structure may all differ from your training data. Read the relevant guide in `node_modules/next/dist/docs/` (resolved from this file's directory; in monorepos the `next` package may not be visible from the repo root) before writing any code. Heed deprecation notices.

This block is written and re-added by `next dev` — verify at `node_modules/next/dist/server/lib/generate-agent-files.js`. Removing it from a diff only re-creates the uncommitted change; committing it with your work keeps the tree clean.

<!-- END:nextjs-agent-rules -->

# Regras do projeto para agentes de IA

Este arquivo vale para qualquer agente que trabalhe neste repositório (Codex, Claude Code ou outro). O `CLAUDE.md` só aponta para cá, então as regras ficam num lugar só. O bloco do Next.js acima é gerado pelo `next dev`: não o altere.

Leia também o [CONTRIBUTING.md](CONTRIBUTING.md) e o [guia de arquitetura](docs/ARQUITETURA.md) antes de mudar código.

## O projeto em uma frase

App web da equipe de planejamento da Volga para acompanhar a carteira de obras: dashboard, lista e detalhe de obras, Kanban por situação do cronograma e configurações. Next.js 16 (App Router), React 19, TypeScript, Tailwind 4 e componentes shadcn, com Supabase (Auth e Postgres com RLS). Publicado na Vercel.

## Idioma

- Interface, mensagens de erro, comentários, nomes de funções do domínio, commits e PRs em português do Brasil.
- Explique cada mudança em linguagem simples no PR: o dono do projeto está aprendendo e quer entender o código, não só recebê-lo.

## Comandos

Use **pnpm** (versão fixada em `package.json`) e o lockfile; nunca npm ou yarn.

| Para quê | Comando |
| --- | --- |
| Instalar | `pnpm install --frozen-lockfile` |
| Lint | `pnpm lint` |
| Tipos | `pnpm typecheck` |
| Testes das regras | `pnpm test` (Vitest, `src/**/*.test.ts`) |
| Build | `pnpm build` |
| Teste das telas | `pnpm test:e2e` (Playwright contra Supabase local; veja `e2e/README.md`) |

Antes de abrir um PR com código, rode `pnpm lint`, `pnpm typecheck`, `pnpm test` e `pnpm build`. O teste das telas roda sozinho no GitHub (`.github/workflows/testes.yml`) em todo PR.

## Onde fica cada coisa

| Local | O que vai lá |
| --- | --- |
| `src/app/(app)/` | Páginas autenticadas |
| `src/app/actions/` | Ações de servidor que gravam dados |
| `src/lib/queries/` | Leituras do banco |
| `src/lib/dominio/` | Regras puras (permissões, alertas, situação, opções), com testes em `__tests__/` |
| `src/components/volga/` | Componentes do domínio |
| `src/components/ui/` | Componentes shadcn; prefira reutilizar a criar novos |
| `src/proxy.ts` | Sessão e redirecionamento ao login (no Next 16 substitui o `middleware.ts`) |
| `supabase/migrations/` | Estrutura, políticas RLS e visão de indicadores |
| `scripts/importar-excel.mjs` | Importador administrativo da planilha |

Importe pelo apelido `@/` (aponta para `src/`).

## Regras de código

1. **Toda escrita passa por uma ação de servidor** em `src/app/actions/`, no padrão das existentes: valida a entrada com Zod, confere a sessão, confere o papel com `podeEscrever` ou `ehAdmin` de `src/lib/dominio/permissoes.ts`, grava e chama `revalidatePath` nas páginas afetadas. Retorne `{ ok: true }` ou `{ ok: false, erro: '<mensagem em português>' }`; não lance erro para a interface.
2. **A checagem no código não substitui o RLS.** As políticas do banco continuam valendo. Se mudar quem pode fazer o quê, mude a função de `permissoes.ts`, a política SQL e o teste juntos.
3. **Regra de negócio nova vai para `src/lib/dominio/`** como função pura, com teste em `__tests__/`. Páginas e componentes só chamam essas funções.
4. **Listas e limites vêm do banco** (`lista_opcoes` e `parametros_alerta`). Valores fixos no código servem só de reserva quando a tabela não responde.
5. **Mudança de banco é sempre uma migração nova** em `supabase/migrations/`, com o prefixo de data e hora e o próximo número (`AAAAMMDDHHMMSS_0009_descricao.sql`). Nunca edite uma migração já existente.
6. Não troque bibliotecas nem adicione dependências sem necessidade clara, explicada no PR.

## Dados e segredos

- O repositório é **público**. Nunca coloque chaves, senhas, e-mails reais ou dados de obras em código, testes, issues, PRs ou capturas de tela. Use dados fictícios, como os de `e2e/preparar-banco.mjs`.
- `SUPABASE_SERVICE_ROLE_KEY` é só para o importador e para o teste local. Nunca use o prefixo `NEXT_PUBLIC_` nela nem a leve para o navegador.
- Não rode o importador nem migrações contra o banco de produção. Trabalhe com o Supabase local ou um projeto de desenvolvimento.
- Não altere `Gerenciamento_Planejamento_Instalacao_Volga.xlsx`.

## Pull requests

- Uma branch e um PR por mudança, com propósito claro.
- Siga `.github/pull_request_template.md`: problema, o que muda, verificação com os comandos executados e seus resultados, e decisões pendentes.
- Não declare teste aprovado sem o resultado. Se algo não pôde ser rodado, diga o quê e por quê.
- Mudou comportamento? Atualize o `README.md` e o `docs/ARQUITETURA.md` no mesmo PR.

## Revisão de código

Quem revisar um PR (outro agente ou pessoa) deve olhar primeiro:

1. **Segurança:** segredo ou dado real no diff; chave administrativa no navegador; escrita sem checagem de papel ou que dependa só da interface.
2. **Banco:** migração antiga editada; mudança de permissão sem a política RLS correspondente.
3. **Regras:** lógica de negócio dentro de componente em vez de `src/lib/dominio/`; regra nova sem teste.
4. **Coerência:** README e arquitetura desatualizados em relação ao que o PR muda.

Aponte problemas concretos, com arquivo e linha. Estilo e preferência pessoal não bloqueiam o merge.
