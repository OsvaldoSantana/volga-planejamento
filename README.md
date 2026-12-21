# Planejamento de instalações · Volga

![Estado: implementação parcial](https://img.shields.io/badge/estado-implementa%C3%A7%C3%A3o_parcial-7c3aed) ![TypeScript](https://img.shields.io/badge/linguagem-TypeScript-57606a) ![Next.js 16](https://img.shields.io/badge/interface-Next.js_16-57606a) ![Banco: Supabase](https://img.shields.io/badge/banco-Supabase-57606a)

**Uma visão compartilhada da carteira de obras, das pendências e do histórico de interação da equipe de planejamento.** O projeto reúne dashboard, lista de obras e detalhes por obra em uma aplicação web com autenticação.

| Quero… | Comece por… |
| --- | --- |
| Entender o que já existe | [Estado atual](#estado-atual) |
| Executar em desenvolvimento | [Como começar](#como-começar) |
| Entender os dados e componentes | [Arquitetura e glossário](docs/ARQUITETURA.md) |
| Preparar banco ou importar uma planilha | [Configuração e importação](docs/CONFIGURACAO.md) |
| Corrigir ou ampliar o projeto | [Como contribuir](CONTRIBUTING.md) |

## Para quem serve

Analistas de planejamento, responsáveis por projetos e pessoas que acompanham mobilização e andamento das instalações. Quem desenvolve o sistema encontra a interface, as consultas, as regras de acesso e as migrações do banco.

A direção evidenciada pelo código é centralizar a situação das obras e seus registros. **Prioridades futuras, prazo de entrega e regime de manutenção estão a definir.**

## Estado atual

| Capacidade | Estado | Evidência no repositório |
| --- | --- | --- |
| Login e sessão | 🟢 Implementado | `src/app/login/`, `src/proxy.ts` |
| Dashboard por status, situação do cronograma e PM | 🟢 Implementado | `src/app/(app)/page.tsx`, `src/lib/queries/dashboard.ts` |
| Lista, detalhe e edição de obra; registro de eventos | 🟢 Implementado | `src/app/(app)/obras/`, `src/app/actions/` |
| Banco e regras de acesso | 🟢 Versionados | Oito arquivos em `supabase/migrations/` |
| Kanban por situação do cronograma | 🟢 Implementado | `src/app/(app)/kanban/`, `src/components/volga/kanban-board.tsx`; admin e analista movem obras |
| Configurações: listas, parâmetros de alerta e usuários | 🟢 Implementado | `src/app/(app)/config/`, `src/app/actions/configuracoes.ts` |
| Testes automatizados | 🟢 Pronto | `pnpm test` (Vitest) cobre as regras puras; `pnpm test:e2e` (Playwright) abre as telas contra um Supabase local com dados fictícios e roda em todo PR (veja `e2e/README.md`) |

> [!NOTE]
> “Implementado” indica presença no código. Não significa que uma instalação específica, seu banco ou suas credenciais foram homologados.

## Como começar

### 1. Prepare o ambiente

É necessário Node.js compatível com o Next.js do projeto, **pnpm 12.10.1**, Git e um banco Supabase de desenvolvimento. A versão do Node ainda não está fixada em `engines`; o gerenciador está declarado em [package.json](package.json).

```bash
git clone https://github.com/OsvaldoSantana/volga-planejamento.git
cd volga-planejamento
pnpm install --frozen-lockfile
```

### 2. Configure sua instalação

Copie [.env.example](.env.example) para `.env.local` e preencha os valores do seu ambiente. No terminal Unix, use `cp .env.example .env.local`; no PowerShell, `Copy-Item .env.example .env.local`.

| Variável | Uso |
| --- | --- |
| `NEXT_PUBLIC_SUPABASE_URL` | Endereço do projeto Supabase de desenvolvimento |
| `NEXT_PUBLIC_SUPABASE_ANON_KEY` | Chave pública esperada pelo código atual; o acesso depende das políticas do banco |
| `SUPABASE_SERVICE_ROLE_KEY` | Opcional para a interface; somente para o importador administrativo no servidor |

Prepare as migrações e um usuário de teste conforme o [guia de configuração](docs/CONFIGURACAO.md). Preencher as variáveis não cria tabelas nem usuários.

### 3. Abra a aplicação

```bash
pnpm dev
```

Abra <http://localhost:3000>. Sem sessão, a aplicação direciona para `/login`. Depois de entrar, explore o dashboard, abra **Obras**, selecione uma obra e consulte sua linha do tempo. A edição depende do papel atribuído ao usuário no banco.

> [!WARNING]
> O importador de Excel substitui eventos existentes das obras encontradas no banco. Leia a [explicação da importação](docs/CONFIGURACAO.md#importação-da-planilha) antes de executá-lo.

## Como funciona

```mermaid
flowchart TD
    U["Pessoa usuária"] --> A{"Sessão autenticada?"}
    A -->|Não| L["Login pelo Supabase Auth"]
    L --> A
    A -->|Sim| P["Dashboard e obras"]
    P --> Q["Consultas e indicadores"]
    P --> E["Edição e registro de eventos"]
    Q --> D["Postgres com políticas de acesso"]
    E --> D
```

O Next.js organiza páginas e operações de servidor. O Supabase fornece autenticação e banco Postgres. A interface consulta uma visão de indicadores e usa operações de servidor para validar e gravar alterações. O [guia de arquitetura](docs/ARQUITETURA.md) explica esses termos, o modelo e os limites dos indicadores.

## Mapa do repositório

| Local | Responsabilidade |
| --- | --- |
| `src/app/` | Páginas, layouts e ações de servidor |
| `src/components/volga/` | Componentes do domínio: obras, status, fases e eventos |
| `src/components/ui/` | Elementos reutilizáveis da interface |
| `src/lib/queries/` | Leituras da carteira e dos detalhes |
| `src/lib/supabase/` | Clientes de conexão para navegador e servidor |
| `supabase/migrations/` | Estrutura, catálogos, políticas e indicadores do banco |
| `scripts/importar-excel.mjs` | Importação administrativa da planilha específica do projeto |
| `docs/` | Arquitetura, configuração e explicações de manutenção |
| `AGENTS.md` e `CLAUDE.md` | Regras para agentes de IA (Codex, Claude Code); o `CLAUDE.md` só aponta para o `AGENTS.md` |

## Planejamento e decisões abertas

Este quadro organiza o estado observado; **não estabelece novas entregas ou datas**.

| Etapa | Situação | Próxima definição necessária |
| --- | --- | --- |
| Consulta da carteira e histórico | 🟢 Código disponível | Definir critérios de homologação com dados de teste |
| Edição e registro de eventos por perfil | 🟢 Código disponível | Validar os papéis em uma instalação de desenvolvimento; criação de obras pelo importador administrativo |
| Kanban e administração | 🔵 Código disponível | Conferir com a equipe a ordem das colunas e quem pode mover obras |
| Reprodutibilidade | 🟡 A definir | Fixar Node e escolher dados sintéticos de demonstração |
| Distribuição e manutenção | 🟡 A definir | Confirmar licença, responsáveis e adequação dos arquivos operacionais à visibilidade pública |

## Qualidade e contribuição

```bash
pnpm lint
pnpm test
pnpm build
```

Esses são os comandos existentes. Uma mudança de interface também deve ser conferida no navegador; mudanças de banco precisam de validação em desenvolvimento. Consulte [CONTRIBUTING.md](CONTRIBUTING.md) para registrar evidências e limitações.

## Licença

Não há licença de distribuição definida. A escolha e a titularidade aplicável estão **a definir**; a visibilidade pública não é uma declaração de licença aberta.

---

**Legenda visual:** 🟢 Implementado/evidenciado · 🔵 Em andamento documentado · 🟡 Pendente/a definir · 🟣 Experimental · 🔴 Bloqueio/cuidado concreto. A cor sempre acompanha uma descrição textual.
