import { KanbanBoard } from '@/components/volga/kanban-board'
import { getKanbanData } from '@/lib/queries/kanban'
import { getPerfilAtual } from '@/lib/queries/perfil'
import { podeEscrever } from '@/lib/dominio/permissoes'

export const dynamic = 'force-dynamic'

export default async function KanbanPage() {
  const [{ obras, situacoes, parametros }, perfil] = await Promise.all([
    getKanbanData(),
    getPerfilAtual(),
  ])

  return (
    <div className="p-4 md:p-8 space-y-6">
      <header>
        <h1 className="text-2xl font-bold text-[var(--volga-deep)]">Kanban</h1>
        <p className="text-sm text-slate-600 mt-1">
          {obras.length} obras por situação do cronograma · arraste o cartão ou
          use “Mover para…” para mudar a situação
        </p>
      </header>

      <KanbanBoard
        obras={obras}
        situacoes={situacoes}
        parametros={parametros}
        podeEditar={podeEscrever(perfil?.papel, perfil?.ativo ?? false)}
      />
    </div>
  )
}
