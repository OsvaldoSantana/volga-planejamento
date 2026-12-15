'use client'
import { useState, useTransition } from 'react'
import { useRouter } from 'next/navigation'
import { toast } from 'sonner'
import { ArrowDown, ArrowUp, Eye, EyeOff, Lock, Plus } from 'lucide-react'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { cn } from '@/lib/utils'
import {
  adicionarOpcao,
  alternarOpcao,
  moverOpcao,
} from '@/app/actions/configuracoes'
import {
  agruparPorCategoria,
  CATEGORIAS_TRAVADAS,
  ROTULO_CATEGORIA,
  type Opcao,
} from '@/lib/dominio/opcoes'

type Resultado = { ok: true } | { ok: false; erro: string }

export function ListaOpcoesEditor({
  opcoes,
  podeEditar,
}: {
  opcoes: Opcao[]
  podeEditar: boolean
}) {
  const grupos = agruparPorCategoria(opcoes)
  const [aberta, setAberta] = useState(grupos[0]?.categoria ?? '')
  const grupo = grupos.find((g) => g.categoria === aberta) ?? grupos[0]

  if (!grupo) {
    return <p className="text-sm text-slate-500">Nenhuma lista cadastrada.</p>
  }

  return (
    <div className="grid gap-6 md:grid-cols-[220px_1fr]">
      <nav className="flex md:flex-col gap-1 overflow-x-auto" aria-label="Listas">
        {grupos.map((g) => (
          <button
            key={g.categoria}
            type="button"
            onClick={() => setAberta(g.categoria)}
            className={cn(
              'text-left text-sm rounded-md px-3 py-2 whitespace-nowrap transition',
              g.categoria === grupo.categoria
                ? 'bg-[var(--volga-deep)] text-white'
                : 'text-slate-700 hover:bg-slate-100'
            )}
          >
            {ROTULO_CATEGORIA[g.categoria] ?? g.categoria}
            <span className="ml-1 text-xs opacity-70">
              ({g.opcoes.filter((o) => o.ativo).length})
            </span>
          </button>
        ))}
      </nav>

      <ListaCategoria
        key={grupo.categoria}
        categoria={grupo.categoria}
        opcoes={grupo.opcoes}
        podeEditar={podeEditar && !CATEGORIAS_TRAVADAS.has(grupo.categoria)}
        travada={CATEGORIAS_TRAVADAS.has(grupo.categoria)}
      />
    </div>
  )
}

function ListaCategoria({
  categoria,
  opcoes,
  podeEditar,
  travada,
}: {
  categoria: string
  opcoes: Opcao[]
  podeEditar: boolean
  travada: boolean
}) {
  const router = useRouter()
  const [pending, startTransition] = useTransition()
  const [novo, setNovo] = useState('')

  function executar(acao: () => Promise<Resultado>, sucesso?: string) {
    startTransition(async () => {
      const r = await acao()
      if (!r.ok) {
        toast.error('Não foi possível salvar', { description: r.erro })
        return
      }
      if (sucesso) toast.success(sucesso)
      router.refresh()
    })
  }

  function adicionar(e: React.FormEvent) {
    e.preventDefault()
    const valor = novo
    executar(async () => {
      const r = await adicionarOpcao({ categoria, valor })
      if (r.ok) setNovo('')
      return r
    }, 'Opção adicionada')
  }

  return (
    <div className="space-y-3">
      {travada && (
        <p className="text-xs text-slate-500 inline-flex items-center gap-1.5">
          <Lock className="h-3.5 w-3.5" />
          Esta lista é regra do banco de dados e não pode ser alterada aqui.
        </p>
      )}
      {podeEditar && (
        <p className="text-xs text-slate-500">
          Opções ocultas deixam de aparecer nos formulários, mas as obras que já
          usam o valor continuam com ele.
        </p>
      )}

      <ol className="divide-y divide-slate-100 rounded-lg border border-slate-200 bg-white">
        {opcoes.map((o, i) => (
          <li
            key={o.id}
            className={cn(
              'flex items-center gap-2 px-3 py-2 text-sm',
              !o.ativo && 'text-slate-400'
            )}
          >
            <span className="w-6 text-xs tabular-nums text-slate-400">{i + 1}</span>
            <span className={cn('flex-1', !o.ativo && 'line-through')}>{o.valor}</span>
            {!o.ativo && <span className="text-[11px]">oculta</span>}
            {podeEditar && (
              <div className="flex items-center gap-0.5">
                <Button
                  variant="ghost"
                  size="icon"
                  className="h-7 w-7"
                  disabled={pending || i === 0}
                  onClick={() => executar(() => moverOpcao({ id: o.id, direcao: 'cima' }))}
                  aria-label={`Subir ${o.valor}`}
                >
                  <ArrowUp className="h-3.5 w-3.5" />
                </Button>
                <Button
                  variant="ghost"
                  size="icon"
                  className="h-7 w-7"
                  disabled={pending || i === opcoes.length - 1}
                  onClick={() => executar(() => moverOpcao({ id: o.id, direcao: 'baixo' }))}
                  aria-label={`Descer ${o.valor}`}
                >
                  <ArrowDown className="h-3.5 w-3.5" />
                </Button>
                <Button
                  variant="ghost"
                  size="icon"
                  className="h-7 w-7"
                  disabled={pending}
                  onClick={() =>
                    executar(
                      () => alternarOpcao({ id: o.id, ativo: !o.ativo }),
                      o.ativo ? 'Opção oculta' : 'Opção reativada'
                    )
                  }
                  aria-label={o.ativo ? `Ocultar ${o.valor}` : `Reativar ${o.valor}`}
                  title={o.ativo ? 'Ocultar' : 'Reativar'}
                >
                  {o.ativo ? (
                    <EyeOff className="h-3.5 w-3.5" />
                  ) : (
                    <Eye className="h-3.5 w-3.5" />
                  )}
                </Button>
              </div>
            )}
          </li>
        ))}
      </ol>

      {podeEditar && (
        <form onSubmit={adicionar} className="flex gap-2">
          <Input
            value={novo}
            onChange={(e) => setNovo(e.target.value)}
            placeholder="Nova opção…"
            maxLength={120}
            disabled={pending}
            aria-label="Nova opção"
          />
          <Button type="submit" disabled={pending || novo.trim() === ''}>
            <Plus className="h-4 w-4 mr-1" /> Adicionar
          </Button>
        </form>
      )}
    </div>
  )
}
