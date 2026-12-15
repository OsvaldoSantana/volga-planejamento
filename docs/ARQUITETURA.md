# Como funciona o planejamento de instalações

[← Voltar ao início](../README.md) · [Configuração](CONFIGURACAO.md)

## 1. A pergunta que o sistema responde

“Qual é a situação de cada obra e qual foi sua última interação?” A carteira é formada por obras; cada obra tem fases e eventos. Os indicadores resumem essa informação para consulta e priorização.

## 2. Do navegador ao banco

| Camada | Arquivos | O que faz |
| --- | --- | --- |
| Entrada e sessão | `src/proxy.ts`, `src/app/login/page.tsx` | Confere usuário autenticado e direciona ao login |
| Páginas | `src/app/(app)/` | Monta dashboard, carteira e detalhe por código da obra |
| Leitura | `src/lib/queries/` | Consulta indicadores, fases e eventos |
| Escrita | `src/app/actions/` | Valida dados com Zod, verifica a sessão e grava sob as políticas RLS do banco |
| Persistência | `supabase/migrations/` | Define tabelas, políticas de acesso, gatilhos e visão de indicadores |

Uma ação de servidor é uma função executada no servidor a partir da interface. Ela não elimina a necessidade de autorização no banco: as políticas continuam sendo uma camada separada.

## 3. Modelo principal

```mermaid
erDiagram
    OBRAS ||--o{ OBRA_FASES : possui
    FASES_EPC ||--o{ OBRA_FASES : define
    OBRAS ||--o{ EVENTOS : registra
```

O diagrama resume relações do domínio; consulte [as migrações](../supabase/migrations/) para colunas, restrições e chaves efetivas. `profiles` associa o usuário autenticado a nome, papel e situação de acesso. `lista_opcoes` e `parametros_alerta` são catálogos auxiliares. A tabela `auditoria` reserva uma estrutura para registros, mas as migrações não implementam um gatilho de auditoria automática.

| Indicador | Cálculo presente | Interpretação |
| --- | --- | --- |
| Progresso médio | Média simples de `obra_fases.progresso` | Não pondera custo ou homem-hora |
| Última interação | Maior `eventos.data_evento` da obra | Pode ficar vazia sem evento datado |
| Dias sem interação | Data atual menos última interação | Depende da data registrada no evento |
| Dias até mobilização | Mobilização menos data atual | Fica vazio sem data de mobilização |
| Obras do dashboard | Visão com `arquivada = false` | A carteira é filtrada antes da contagem |

Definições em [0006_view_indicadores.sql](../supabase/migrations/20261008190120_0006_view_indicadores.sql). A priorização coloca obras bloqueadas antes das que pedem atenção em [dashboard.ts](../src/lib/queries/dashboard.ts).

## 4. Autenticação e autorização

**Autenticação** verifica quem entrou. **Autorização** define o que essa pessoa pode fazer. O projeto usa Supabase Auth para a primeira e `profiles.papel` com políticas RLS para a segunda.

| Papel | Intenção implementada |
| --- | --- |
| `leitor` | Consultar; papel atribuído pelo gatilho de criação do perfil |
| `analista` | Gravar nos recursos permitidos por `pode_escrever()` quando ativo |
| `admin` | Administrar perfis e acessar operações reservadas nas políticas |

RLS significa **Row Level Security**, controle de acesso às linhas do banco. A migração `0007` substitui políticas de perfil que causavam recursão. Aplicar somente as primeiras tabelas não reproduz o estado final esperado. A visão usa `security_invoker`, respeitando as permissões de quem consulta.

> [!IMPORTANT]
> Esta descrição reflete os arquivos versionados. Configuração e políticas de uma instalação remota precisam de verificação própria; a auditoria documental não consultou nem alterou o banco.

## 5. Decisões observáveis e limites

| Escolha presente | Evidência | Consequência |
| --- | --- | --- |
| Páginas dinâmicas | `force-dynamic` nas páginas relevantes | Leituras por requisição; não foi identificado fluxo de assinaturas em tempo real |
| pnpm | `packageManager` e lockfile | Usar o lockfile para reproduzir dependências |
| Migrações do banco | Oito arquivos SQL | Preservar ordem e registrar novas mudanças em arquivos próprios |
| Importação específica de Excel | Abas e posições fixas no script | Mudança de planilha exige revisão do importador |
| Regras de negócio em funções puras | `src/lib/dominio/` com testes em `__tests__/` | Kanban, alertas e listas podem ser testados sem banco; as ações repetem a checagem de papel e o RLS continua valendo |
| Listas e alertas lidos do banco | `lista_opcoes` e `parametros_alerta` alimentam Kanban, edição de obra, registro de evento e tabela de obras | Valores fixos no código ficam só como reserva quando a tabela não responde |

O motivo histórico de escolhas sem registro está **a definir**. A tabela descreve o que existe, sem atribuir justificativas não documentadas.

## 6. Glossário

| Termo | Neste projeto |
| --- | --- |
| Carteira | Conjunto de obras acompanhado pela equipe |
| PM | Responsável pelo projeto, identificado em `pm_nome` |
| EPC | Engenharia, suprimentos e construção; organiza o catálogo de fases |
| Evento | Registro de interação ou ocorrência ligada à obra |
| Migração | Arquivo SQL de mudança de estrutura ou regra do banco |
| View / visão | Consulta salva para apresentar dados calculados |
| KPI | Indicador resumido, como a quantidade de obras em atenção |
