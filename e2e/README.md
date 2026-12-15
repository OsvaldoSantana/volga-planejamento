# Teste das telas (ponta a ponta)

Abre o app num navegador automático, entra com um usuário fictício e confere
se cada tela carrega: login, painel, obras, detalhe da obra (com registro de
evento), Kanban e Configurações. Tira uma foto de cada tela, no tamanho de
computador e de celular.

Tudo roda contra um **Supabase local** com dados fictícios. O banco de
produção e as contas reais nunca são usados: `e2e/preparar-banco.mjs` se recusa
a rodar se a URL do Supabase não for `127.0.0.1` ou `localhost`.

## No GitHub

O workflow `.github/workflows/testes.yml` roda em todo PR e em todo push no
`main`. As fotos ficam no artefato **fotos-das-telas** da execução e no ramo `fotos-das-telas` (só a última execução).

## Na sua máquina

Precisa de Docker e do Supabase CLI.

```bash
supabase start -x studio,imgproxy,storage-api,realtime,edge-runtime,logflare,vector,supavisor,postgres-meta,mailpit
supabase status -o env   # copie API_URL, ANON_KEY e SERVICE_ROLE_KEY

export NEXT_PUBLIC_SUPABASE_URL=http://127.0.0.1:54321
export NEXT_PUBLIC_SUPABASE_ANON_KEY=...       # ANON_KEY local
export SUPABASE_SERVICE_ROLE_KEY=...           # SERVICE_ROLE_KEY local

pnpm e2e:preparar            # usuário e obras fictícias
pnpm build
pnpm exec playwright install chromium
pnpm test:e2e                # fotos em e2e/fotos/
```

Para começar do zero: `supabase db reset` e rode `pnpm e2e:preparar` de novo.
