import { describe, expect, it } from 'vitest'
import {
  agruparPorCategoria,
  calcularNovaOrdem,
  normalizarValor,
  proximaOrdem,
  valoresAtivos,
  type Opcao,
} from '../opcoes'

const op = (id: string, categoria: string, valor: string, ordem: number, ativo = true): Opcao => ({
  id,
  categoria,
  valor,
  ordem,
  ativo,
})

describe('normalizarValor', () => {
  it('tira espaços das pontas e junta espaços repetidos', () => {
    expect(normalizarValor('  Em   ajuste  com o PM ')).toBe('Em ajuste com o PM')
    expect(normalizarValor('   ')).toBe('')
  })
})

describe('valoresAtivos', () => {
  const lista = [
    op('1', 'fase', 'B', 2),
    op('2', 'fase', 'A', 1),
    op('3', 'fase', 'Oculta', 3, false),
    op('4', 'pm', 'X', 1),
  ]
  it('filtra categoria e ativos, na ordem', () => {
    expect(valoresAtivos(lista, 'fase', ['reserva'])).toEqual(['A', 'B'])
  })
  it('usa a reserva quando não há nada ativo', () => {
    expect(valoresAtivos(lista, 'inexistente', ['r1', 'r2'])).toEqual(['r1', 'r2'])
    expect(valoresAtivos(null, 'fase', ['r'])).toEqual(['r'])
  })
})

describe('agruparPorCategoria', () => {
  it('põe as categorias conhecidas na ordem da tela e as novas no fim', () => {
    const grupos = agruparPorCategoria([
      op('1', 'zzz_nova', 'v', 1),
      op('2', 'pm', 'v', 1),
      op('3', 'situacao_cronograma', 'v', 1),
    ])
    expect(grupos.map((g) => g.categoria)).toEqual(['situacao_cronograma', 'pm', 'zzz_nova'])
  })
  it('ordena as opções por ordem e depois por valor', () => {
    const [g] = agruparPorCategoria([
      op('1', 'fase', 'C', 2),
      op('2', 'fase', 'B', 1),
      op('3', 'fase', 'A', 1),
    ])
    expect(g.opcoes.map((o) => o.valor)).toEqual(['A', 'B', 'C'])
  })
})

describe('calcularNovaOrdem', () => {
  const lista = [
    { id: 'a', ordem: 1 },
    { id: 'b', ordem: 2 },
    { id: 'c', ordem: 3 },
  ]
  it('sobe uma posição trocando com a vizinha', () => {
    expect(calcularNovaOrdem(lista, 'b', 'cima')).toEqual([
      { id: 'b', ordem: 1 },
      { id: 'a', ordem: 2 },
    ])
  })
  it('desce uma posição', () => {
    expect(calcularNovaOrdem(lista, 'b', 'baixo')).toEqual([
      { id: 'c', ordem: 2 },
      { id: 'b', ordem: 3 },
    ])
  })
  it('não faz nada nas pontas ou com id desconhecido', () => {
    expect(calcularNovaOrdem(lista, 'a', 'cima')).toEqual([])
    expect(calcularNovaOrdem(lista, 'c', 'baixo')).toEqual([])
    expect(calcularNovaOrdem(lista, 'x', 'cima')).toEqual([])
  })
  it('renumera ordens com buracos ou repetidas', () => {
    const baguncada = [
      { id: 'a', ordem: 5 },
      { id: 'b', ordem: 5 },
      { id: 'c', ordem: 20 },
    ]
    const r = calcularNovaOrdem(baguncada, 'c', 'cima')
    const final = new Map(baguncada.map((o) => [o.id, o.ordem]))
    for (const m of r) final.set(m.id, m.ordem)
    const ids = [...final.entries()].sort((x, y) => x[1] - y[1]).map(([id]) => id)
    expect(ids).toEqual(['a', 'c', 'b'])
    expect(new Set(final.values()).size).toBe(3)
  })
})

describe('proximaOrdem', () => {
  it('vem depois da maior ordem existente', () => {
    expect(proximaOrdem([])).toBe(1)
    expect(proximaOrdem([{ ordem: 3 }, { ordem: 9 }])).toBe(10)
  })
})
