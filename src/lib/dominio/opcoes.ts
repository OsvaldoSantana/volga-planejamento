export type Opcao = {
  id: string
  categoria: string
  valor: string
  ordem: number
  ativo: boolean
}

/** Nomes legíveis das categorias do seed. Categoria nova aparece pelo nome técnico. */
export const ROTULO_CATEGORIA: Record<string, string> = {
  situacao_cronograma: 'Situação do cronograma',
  fase: 'Fase',
  cadencia_reuniao: 'Cadência de reunião',
  situacao_mobilizacao: 'Situação da mobilização',
  status: 'Status',
  origem_demanda: 'Origem da demanda',
  tipo_evento: 'Tipo de evento',
  pm: 'PMs',
}

/** Categorias cujos valores são regra do banco (check constraint): só leitura na tela. */
export const CATEGORIAS_TRAVADAS = new Set(['status'])

export function normalizarValor(v: string): string {
  return v.replace(/\s+/g, ' ').trim()
}

/** Agrupa por categoria, cada grupo ordenado por `ordem` e depois valor. */
export function agruparPorCategoria(opcoes: Opcao[]): { categoria: string; opcoes: Opcao[] }[] {
  const mapa = new Map<string, Opcao[]>()
  for (const o of opcoes) {
    const l = mapa.get(o.categoria) ?? []
    l.push(o)
    mapa.set(o.categoria, l)
  }
  const conhecidas = Object.keys(ROTULO_CATEGORIA)
  return Array.from(mapa.entries())
    .sort(([a], [b]) => {
      const ia = conhecidas.indexOf(a)
      const ib = conhecidas.indexOf(b)
      if (ia === -1 && ib === -1) return a.localeCompare(b)
      if (ia === -1) return 1
      if (ib === -1) return -1
      return ia - ib
    })
    .map(([categoria, l]) => ({
      categoria,
      opcoes: [...l].sort((x, y) => x.ordem - y.ordem || x.valor.localeCompare(y.valor)),
    }))
}

/** Valores ativos de uma categoria, na ordem; usa a reserva se a lista vier vazia. */
export function valoresAtivos(
  opcoes: Opcao[] | null | undefined,
  categoria: string,
  reserva: readonly string[],
): string[] {
  const l = (opcoes ?? [])
    .filter((o) => o.categoria === categoria && o.ativo)
    .sort((a, b) => a.ordem - b.ordem || a.valor.localeCompare(b.valor))
    .map((o) => o.valor)
  return l.length ? l : [...reserva]
}

/**
 * Troca uma opção de lugar com a vizinha (acima ou abaixo) e devolve
 * as atualizações de `ordem` necessárias, numerando a lista de 1 a N.
 * Retorna [] se o movimento não for possível.
 */
export function calcularNovaOrdem(
  lista: Pick<Opcao, 'id' | 'ordem'>[],
  id: string,
  direcao: 'cima' | 'baixo',
): { id: string; ordem: number }[] {
  const ordenada = [...lista].sort((a, b) => a.ordem - b.ordem)
  const i = ordenada.findIndex((o) => o.id === id)
  const j = direcao === 'cima' ? i - 1 : i + 1
  if (i === -1 || j < 0 || j >= ordenada.length) return []
  ;[ordenada[i], ordenada[j]] = [ordenada[j], ordenada[i]]
  return ordenada
    .map((o, idx) => ({ id: o.id, ordem: idx + 1, antes: o.ordem }))
    .filter((o) => o.ordem !== o.antes)
    .map(({ id, ordem }) => ({ id, ordem }))
}

export function proximaOrdem(lista: Pick<Opcao, 'ordem'>[]): number {
  return lista.reduce((m, o) => Math.max(m, o.ordem), 0) + 1
}
