/** Ordem oficial das situações de cronograma (seed 0002). Usada como reserva
 *  quando `lista_opcoes` não estiver disponível. */
export const ORDEM_SITUACAO_PADRAO = [
  'Em elaboração',
  'Estruturado – aguardando validação',
  'Em ajuste com o PM',
  'Validado pelo PM',
  'Validado e entregue',
  'Em atualização periódica',
  'Não informada',
] as const

export const SITUACAO_NAO_INFORMADA = 'Não informada'

export type ObraKanban = {
  id: string
  codigo: string
  cliente: string
  pm_nome: string | null
  status: 'No prazo' | 'Atenção' | 'Bloqueado' | 'Não avaliado'
  situacao_cronograma: string | null
  progresso_medio: number | null
  dias_sem_interacao: number | null
}

export type ColunaKanban<T> = {
  situacao: string
  /** true quando a situação não está na lista oficial (valor antigo ou digitado). */
  foraDaLista: boolean
  obras: T[]
}

/**
 * Agrupa as obras em colunas, na ordem informada.
 * - Obra sem situação vai para "Não informada".
 * - Situação fora da lista ganha coluna própria no fim, para não sumir do quadro.
 * - Dentro da coluna: Bloqueado, Atenção, depois mais dias sem interação, depois código.
 */
export function montarColunasKanban<
  T extends Pick<ObraKanban, 'codigo' | 'status' | 'situacao_cronograma' | 'dias_sem_interacao'>,
>(obras: T[], ordem: readonly string[]): ColunaKanban<T>[] {
  const colunas = new Map<string, ColunaKanban<T>>()
  for (const s of ordem) colunas.set(s, { situacao: s, foraDaLista: false, obras: [] })
  if (!colunas.has(SITUACAO_NAO_INFORMADA)) {
    colunas.set(SITUACAO_NAO_INFORMADA, {
      situacao: SITUACAO_NAO_INFORMADA,
      foraDaLista: false,
      obras: [],
    })
  }

  for (const o of obras) {
    const s = o.situacao_cronograma?.trim() || SITUACAO_NAO_INFORMADA
    let col = colunas.get(s)
    if (!col) {
      col = { situacao: s, foraDaLista: true, obras: [] }
      colunas.set(s, col)
    }
    col.obras.push(o)
  }

  for (const col of colunas.values()) col.obras.sort(compararPrioridade)
  return Array.from(colunas.values())
}

const PESO_STATUS: Record<ObraKanban['status'], number> = {
  Bloqueado: 0,
  'Atenção': 1,
  'No prazo': 2,
  'Não avaliado': 3,
}

export function compararPrioridade(
  a: Pick<ObraKanban, 'codigo' | 'status' | 'dias_sem_interacao'>,
  b: Pick<ObraKanban, 'codigo' | 'status' | 'dias_sem_interacao'>,
): number {
  const p = (PESO_STATUS[a.status] ?? 9) - (PESO_STATUS[b.status] ?? 9)
  if (p !== 0) return p
  const d = (b.dias_sem_interacao ?? -1) - (a.dias_sem_interacao ?? -1)
  if (d !== 0) return d
  return a.codigo.localeCompare(b.codigo)
}
