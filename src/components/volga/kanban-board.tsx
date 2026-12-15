'use client'
import { useMemo, useState, useTransition } from 'react'
import Link from 'next/link'
import { useRouter } from 'next/navigation'
import { toast } from 'sonner'
import { Clock, Search, User, X } from 'lucide-react'
import { Input } from '@/components/ui/input'
import { Button } from '@/components/ui/button'
import { StatusChip } from './status-chip'
import { cn } from '@/lib/utils'
import { moverObraSituacao } from '@/app/actions/mover-obra'
import { nivelSemInteracao, type Parametros } from '@/lib/dominio/alertas'
import {
  montarColunasKanban,
  SITUACAO_NAO_INFORMADA,
  type ObraKanban,
} from '@/lib/dominio/situacao'

const SELECT =
  'h-9 rounded-md border border-slate-200 bg-white px-3 text-sm'

export function KanbanBoard({
  obras: obrasIniciais,
  situacoes,
  parametros,
  podeEditar,
}: {
  obras: ObraKanban[]
  situacoes: string[]
  parametros: Parametros
  podeEditar: boolean
}) {
  const router = useRouter()
  const [pending, startTransition] = useTransition()
  // Cópia local para a obra mudar de coluna na hora; o servidor confirma depois.
  const [obras, setObras] = useState(obrasIniciais)
  const [base, setBase] = useState(obrasIniciais)
  if (base !== obrasIniciais) {
    setBase(obrasIniciais)
    setObras(obrasIniciais)
  }

  const [busca, setBusca] = useState('')
  const [pmFiltro, setPmFiltro] = useState('todos')
  const [arrastando, setArrastando] = useState<string | null>(null)
  const [alvo, setAlvo] = useState<string | null>(null)

  const pms = useMemo(() => {
    const set = new Set<string>()
    obras.forEach((o) => o.pm_nome && set.add(o.pm_nome))
    return Array.from(set).sort()
  }, [obras])

  const colunas = useMemo(() => {
    const termo = busca.trim().toLowerCase()
    const filtradas = obras.filter((o) => {
      if (pmFiltro !== 'todos' && o.pm_nome !== pmFiltro) return false
      if (
        termo &&
        !o.codigo.toLowerCase().includes(termo) &&
        !o.cliente.toLowerCase().includes(termo)
      )
        return false
      return true
    })
    return montarColunasKanban(filtradas, situacoes)
  }, [obras, situacoes, busca, pmFiltro])

  const destinos = useMemo(
    () => colunas.filter((c) => !c.foraDaLista).map((c) => c.situacao),
    [colunas]
  )

  function mover(obra: ObraKanban, destino: string) {
    const atual = obra.situacao_cronograma?.trim() || SITUACAO_NAO_INFORMADA
    if (atual === destino) return
    const anterior = obras
    setObras((l) =>
      l.map((o) => (o.id === obra.id ? { ...o, situacao_cronograma: destino } : o))
    )
    startTransition(async () => {
      const r = await moverObraSituacao({
        id: obra.id,
        codigo: obra.codigo,
        situacao_cronograma: destino,
      })
      if (!r.ok) {
        setObras(anterior)
        toast.error('Não foi possível mover a obra', { description: r.erro })
        return
      }
      toast.success(`${obra.codigo} → ${destino}`)
      router.refresh()
    })
  }

  const temFiltro = busca !== '' || pmFiltro !== 'todos'

  return (
    <div className="space-y-4">
      <div className="flex flex-wrap items-center gap-2">
        <div className="relative flex-1 min-w-[200px] max-w-sm">
          <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-slate-400" />
          <Input
            value={busca}
            onChange={(e) => setBusca(e.target.value)}
            placeholder="Buscar código ou cliente…"
            className="pl-9"
            aria-label="Buscar obra"
          />
        </div>
        <select
          value={pmFiltro}
          onChange={(e) => setPmFiltro(e.target.value)}
          className={SELECT}
          aria-label="Filtrar por PM"
        >
          <option value="todos">Todos os PMs</option>
          {pms.map((pm) => (
            <option key={pm} value={pm}>
              {pm}
            </option>
          ))}
        </select>
        {temFiltro && (
          <Button
            variant="ghost"
            size="sm"
            onClick={() => {
              setBusca('')
              setPmFiltro('todos')
            }}
          >
            <X className="h-3.5 w-3.5 mr-1" /> Limpar
          </Button>
        )}
        {!podeEditar && (
          <span className="text-xs text-slate-500 ml-auto">
            Modo leitura: só admin e analista movem obras.
          </span>
        )}
      </div>

      <div className="flex gap-4 overflow-x-auto pb-4">
        {colunas.map((col) => (
          <section
            key={col.situacao}
            aria-label={col.situacao}
            onDragOver={(e) => {
              if (!podeEditar || !arrastando || col.foraDaLista) return
              e.preventDefault()
              setAlvo(col.situacao)
            }}
            onDragLeave={() => setAlvo((a) => (a === col.situacao ? null : a))}
            onDrop={(e) => {
              e.preventDefault()
              setAlvo(null)
              const obra = obras.find((o) => o.id === arrastando)
              setArrastando(null)
              if (obra && !col.foraDaLista) mover(obra, col.situacao)
            }}
            className={cn(
              'w-72 shrink-0 rounded-xl bg-slate-100/80 p-3 flex flex-col gap-3 transition',
              alvo === col.situacao && 'ring-2 ring-[var(--volga-green)] bg-emerald-50'
            )}
          >
            <header className="flex items-start justify-between gap-2 px-1">
              <h2 className="text-sm font-semibold text-[var(--volga-deep)] leading-tight">
                {col.situacao}
                {col.foraDaLista && (
                  <span className="block text-[11px] font-normal text-amber-700">
                    fora da lista de situações
                  </span>
                )}
              </h2>
              <span className="text-xs font-medium text-slate-500 tabular-nums rounded-full bg-white px-2 py-0.5">
                {col.obras.length}
              </span>
            </header>

            {col.obras.length === 0 && (
              <p className="text-xs text-slate-400 px-1 py-6 text-center">
                Nenhuma obra
              </p>
            )}

            {col.obras.map((o) => {
              const nivel = nivelSemInteracao(o.dias_sem_interacao, parametros)
              const progresso = Math.round(Number(o.progresso_medio ?? 0))
              return (
                <article
                  key={o.id}
                  draggable={podeEditar && !pending}
                  onDragStart={(e) => {
                    e.dataTransfer.effectAllowed = 'move'
                    setArrastando(o.id)
                  }}
                  onDragEnd={() => {
                    setArrastando(null)
                    setAlvo(null)
                  }}
                  className={cn(
                    'rounded-lg border border-slate-200 bg-white p-3 shadow-xs',
                    podeEditar && 'cursor-grab active:cursor-grabbing',
                    nivel === 'critico' && 'border-l-4 border-l-red-500',
                    nivel === 'alerta' && 'border-l-4 border-l-amber-500',
                    arrastando === o.id && 'opacity-50'
                  )}
                >
                  <div className="flex items-start justify-between gap-2">
                    <div className="min-w-0">
                      <Link
                        href={`/obras/${o.codigo}`}
                        className="font-mono text-xs text-slate-500 hover:text-[var(--volga-forest)] hover:underline"
                      >
                        {o.codigo}
                      </Link>
                      <div className="font-semibold text-sm text-slate-900 truncate">
                        {o.cliente}
                      </div>
                    </div>
                    <StatusChip status={o.status} size="sm" />
                  </div>

                  <div
                    className="mt-2 h-1.5 w-full rounded-full bg-slate-100 overflow-hidden"
                    title={`Progresso médio ${progresso}%`}
                  >
                    <div
                      className="h-full rounded-full bg-[var(--volga-forest)]"
                      style={{ width: `${progresso}%` }}
                    />
                  </div>

                  <div className="mt-2 flex items-center gap-3 text-[11px] text-slate-500 flex-wrap">
                    {o.pm_nome && (
                      <span className="inline-flex items-center gap-1">
                        <User className="h-3 w-3" />
                        {o.pm_nome}
                      </span>
                    )}
                    {typeof o.dias_sem_interacao === 'number' && (
                      <span
                        className={cn(
                          'inline-flex items-center gap-1',
                          nivel === 'critico' && 'text-red-700',
                          nivel === 'alerta' && 'text-amber-700'
                        )}
                      >
                        <Clock className="h-3 w-3" />
                        {o.dias_sem_interacao}d sem interação
                      </span>
                    )}
                  </div>

                  {podeEditar && (
                    <select
                      value=""
                      disabled={pending}
                      onChange={(e) => e.target.value && mover(o, e.target.value)}
                      className="mt-2 w-full h-7 rounded-md border border-slate-200 bg-white px-2 text-[11px] text-slate-600"
                      aria-label={`Mover ${o.codigo} para outra situação`}
                    >
                      <option value="">Mover para…</option>
                      {destinos
                        .filter((d) => d !== col.situacao)
                        .map((d) => (
                          <option key={d} value={d}>
                            {d}
                          </option>
                        ))}
                    </select>
                  )}
                </article>
              )
            })}
          </section>
        ))}
      </div>
    </div>
  )
}
