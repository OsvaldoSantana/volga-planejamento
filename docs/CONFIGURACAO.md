# Configuração e importação

[← Voltar ao início](../README.md) · [Arquitetura](ARQUITETURA.md)

## Banco de desenvolvimento

1. Prepare um projeto Supabase de desenvolvimento ou instalação local compatível.
2. Aplique [supabase/migrations/](../supabase/migrations/) em ordem de nome: catálogos, tabelas, perfil, políticas, indicadores e correções.
3. Crie um usuário de teste em Auth. A migração `0004` cria seu perfil como `leitor`.
4. O primeiro administrador ainda precisa ser definido direto no banco (`profiles.papel = 'admin'`). Depois disso, os papéis dos demais usuários são alterados em **Configurações → Usuários**.
5. Preencha `.env.local`, inicie a aplicação e confira login, leitura e edição com dados fictícios.

[supabase/config.toml](../supabase/config.toml) é a configuração versionada. A CLI não tem versão fixada; confira os comandos disponíveis na instalação antes de executar migrações. Não é necessário alterar produção para estudar a aplicação.

## Variáveis

[.env.example](../.env.example) usa valores ilustrativos ou vazios. `NEXT_PUBLIC_*` chega ao navegador. `SUPABASE_SERVICE_ROLE_KEY` é administrativa: pertence somente ao ambiente que executa o importador, sem prefixo `NEXT_PUBLIC_`.

O código exige `NEXT_PUBLIC_SUPABASE_ANON_KEY`. Uma migração para outro formato de chave deve ser tratada como alteração de configuração/código, com validação própria.

## Importação da planilha

O [importador](../scripts/importar-excel.mjs) espera `Gerenciamento_Planejamento_Instalacao_Volga.xlsx` na raiz. Interpreta **Carteira** e **Histórico** a partir da linha 5, com posições fixas.

| Passo | Comportamento |
| --- | --- |
| Carteira | Lê códigos numéricos e atualiza ou insere obras por `codigo` |
| Associação | Busca obras existentes para relacionar código e ID |
| Histórico | Monta eventos a partir das linhas da planilha |
| Substituição | Apaga eventos das obras retornadas pelo banco e insere os eventos lidos |

> [!CAUTION]
> A substituição alcança as obras encontradas na consulta ao banco. O script não tem simulação, não mantém o histórico anterior e não envolve todas as etapas em uma transação única. Execute primeiro em cópia de desenvolvimento, com recuperação disponível.

Após conferir arquivo, ambiente e consequência, o comando existente é:

```bash
node --env-file=.env.local scripts/importar-excel.mjs
```

Confira quantidade de obras, datas e eventos. Essa operação administrativa não faz parte da inicialização comum do frontend.

## Problemas frequentes

| Sintoma | Primeira conferência |
| --- | --- |
| Falha de conexão | URL e chave do mesmo ambiente; tabelas criadas |
| Volta ao login | Usuário criado e sessão válida |
| Leitura funciona, edição falha | Papel, perfil ativo e políticas RLS |
| Indicadores vazios | Obras não arquivadas, fases e eventos datados |
| Kanban vazio | Obras não arquivadas e permissão de leitura; coluna fora da lista indica situação que não está em `lista_opcoes` |
| Importação interrompida | Formato das abas, credencial administrativa e estado parcial antes de repetir |

## Decisões pendentes

🟡 Fixar Node e CLI; definir dados sintéticos; documentar o provisionamento do primeiro administrador; confirmar titularidade/licença e política da planilha operacional versionada.
