# Volga Report — VR02

Módulo isolado do portal de planejamento: importação local de dois cronogramas MPP14 e da Curva S XLSX, comparação das revisões, controle de qualidade e exportação gráfica PNG. O editor é empacotado no Worker da homologação. A aplicação principal do repositório não é modificada.

## Build e testes

Requisitos: Node.js 22+, Python 3.11+ e Chromium compatível com Playwright.

```sh
cd volga-report
node scripts/build.mjs
node --test tests/api.test.mjs
python -m pip install -r requirements-dev.txt
python -m playwright install chromium
python tests/e2e.py
```

Para usar um Chromium já instalado, informe CHROMIUM_PATH com o caminho do executável. A compilação não depende de credenciais nem de rede. A marca institucional não integra o repositório público: para uma instalação autorizada, configure VR02_LOGO_PATH apontando para um PNG local antes do build. Não versionar a marca, arquivos reais, artefatos compilados com a marca nem credenciais.

- scripts/build.mjs produz dist/index.html, dist/worker.mjs e dist/assets.mjs; o Worker usa o binding D1 DB e o segredo HML_PASSWORD (mínimo de 24 caracteres).
- src/importer.mjs extrai o subconjunto homologado do formato binário MPP14 e a aba Calc do XLSX; compara pelo identificador único da tarefa.
- src/ui-import.mjs integra o seletor, QA e bloqueios de exportação/salvamento.
- src/editor.html mantém o editor SVG/PNG; src/worker.mjs implementa o histórico protegido.
- tests/fixtures.py cria arquivos mínimos sintéticos para testar o parser, não substitui arquivos produzidos pelo MS Project.
- tests/e2e.py exercita o bundle compilado no navegador com a API de histórico simulada; tests/api.test.mjs exercita o Worker real com D1 em memória.
- schema.sql documenta a criação do D1 de homologação.

## Fluxo de uso

1. Selecionar os MPP anterior e atualizado da mesma obra e a Curva S XLSX. Conferir o campo personalizado de avanço ponderado (Número7 por padrão, configurável) e se o Excel recalculou e salvou as fórmulas.
2. Importar e comparar. O processamento ocorre no navegador, sem envio dos arquivos à API.
3. Conferir identificação, datas de status, percentuais, marcos e reprogramações. Mudança na composição de uma frente é exibida como não comparável.
4. Conferir QA. Alertas ficam no painel e no JSON de QA. Quando houver divergências, a exportação exige confirmação explícita e o PNG é identificado como minuta de conferência. Editar a minuta não corrige o arquivo-fonte. Reimportar após corrigir as origens.
5. Exportar PNG de largura 1.200 px, dados JSON e/ou QA JSON. A exportação de uma prévia obsoleta após erro de importação é bloqueada.
6. O histórico compartilhado é apenas para dados fictícios DEMO-. Importações locais e JSONs abertos localmente têm gravação online desabilitada, inclusive se o nome for editado. Reabrir uma revisão fictícia do histórico restaura o modo online.

## Compatibilidade e limites

- MPP14: estrutura binária validada nos arquivos disponíveis; não é uma implementação universal do formato, nem um motor de cálculo do Project.
- XLSX: aba Calc, cabeçalhos M/N/O/R na linha 5 e dados armazenados em cache. Não recalcula fórmulas. Calendário 1904, layouts desconhecidos, arquivos corrompidos ou acima de 32 MiB são rejeitados.
- As datas de status são lidas do MPP; o identificador da revisão é extraído do nome. Campos não reconhecidos devem ser conferidos. O importador preserva o texto do objeto conforme gravado no MPP.
- Comparações por UID, janela próxima ao corte, frentes e marcos selecionados por regras de nível e nome. O resultado é uma proposta editável, não uma validação contratual.
- Homologação: autenticação HTTP Basic sobre HTTPS; HML_PASSWORD é segredo do Worker; D1 deve conter apenas registros fictícios. Para uso corporativo, exige autorização de armazenamento e autenticação individual/gestão de permissões. Não há envio automático de e-mail.

## Evidências do VR02

A suíte de navegador com fixtures sintéticas passou (confirmação obrigatória, importação, QA, PNG, JSON, reabertura, edição, arquivo corrompido, cache ausente, obras diferentes, nenhuma requisição externa de arquivos). As quatro suítes de API passaram. O bundle de homologação foi testado também com arquivos reais apenas no ambiente local, sem versionar seus conteúdos, seus nomes ou seus resultados específicos no GitHub. O teste automatizado de navegação autenticada no endereço público não foi possível pelas restrições de rede/ferramenta; não se confunde confirmação de deploy com teste HTTP remoto.

## Aceite remoto pelo navegador corporativo

A rota protegida `/aceite` executa nove verificações automatizadas sobre o editor implantado com fixtures sintéticas geradas por `tests/fixtures.py`. O operador declara estar na rede corporativa autorizada e inicia os testes. São verificados health, histórico, gravação/leitura D1 de um registro de demonstração, importação, bloqueios de QA, PNG com largura 1200, JSON, rejeição de MPP corrompido e recuperação. O PNG é capturado em memória; a gravação no disco e a inserção no Outlook não integram esse teste. O resultado, com IDs dos checks, data UTC do servidor e declaração do operador, é gravado em `vr02_acceptance`; não são coletados dados reais, IP ou credenciais pelo runner. O servidor valida formato e versão da evidência, mas não certifica por si só a origem de rede nem a execução do JavaScript do cliente. A aprovação requer confirmação do operador e todos os checks positivos; a mera publicação não constitui aceite.
