# Como contribuir

[← Visão geral](README.md) · [Arquitetura](docs/ARQUITETURA.md)

## Comece pela necessidade

Descreva o problema do planejamento, a pessoa afetada e o resultado esperado. Para mudanças maiores, registre o escopo antes de implementar. Kanban, administração e novos indicadores precisam de definição de produto; um link na navegação não equivale a requisito aprovado.

## Fluxo de uma alteração

1. Crie uma branch a partir da versão atual.
2. Leia os arquivos relacionados e preserve [AGENTS.md](AGENTS.md).
3. Faça uma alteração com propósito claro; mudanças de banco entram em migrações novas.
4. Execute `pnpm lint`, `pnpm test` e `pnpm build` quando houver alteração de código; descreva bloqueios de ambiente. O teste das telas (`pnpm test:e2e`, veja `e2e/README.md`) roda sozinho no GitHub em todo PR.
5. Confira interface com dados fictícios. Para documentação, confira links, comandos e diagramas.
6. Abra um pull request com problema, solução, evidências e limites da validação.

## Documentação como parte do produto

- Explique o que existe e o que depende de decisão.
- Aponte os arquivos que sustentam a arquitetura.
- Use 🟢 implementado/evidenciado, 🔵 em andamento documentado, 🟡 a definir, 🟣 experimental e 🔴 bloqueio/cuidado concreto, sempre com palavras.
- Não declare teste aprovado sem resultado nem instalação homologada apenas pela presença do código.

## Dados e conduta

Use dados fictícios em exemplos, capturas e issues. Não envie chaves, senhas ou dados de obras que não devam ser divulgados. Relate problemas de acesso ao responsável, sem reproduzir credenciais em uma issue pública.

Mantenha discussões respeitosas e técnicas: explique o impacto, critique a proposta e considere quem está aprendendo. A política formal de comunidade e a licença estão a definir pelo titular.
