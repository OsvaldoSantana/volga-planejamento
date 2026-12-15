import { describe, expect, it } from 'vitest'
import {
  compararPrioridade,
  montarColunasKanban,
  ORDEM_SITUACAO_PADRAO,
  type ObraKanban,
} from '../situacao'

function obra(p: Partial<ObraKanban> & { codigo: string }): ObraKanban {
  return {
    id: p.codigo,
    cliente: 'Cliente ' + p.codigo,
    pm_nome: null,
    status: 'No prazo',
    situacao_cronograma: null,
    progresso_medio: 0,
    dias_sem_interacao: null,
    ...p,
  }
}

describe('montarColunasKanban', () => {
  it('cria uma coluna por situação, na ordem dada, mesmo vazia', () => {
    const cols = montarColunasKanban([], ORDEM_SITUACAO_PADRAO)
    expect(cols.map((c) => c.situacao)).toEqual([...ORDEM_SITUACAO_PADRAO])
    expect(cols.every((c) => c.obras.length === 0)).toBe(true)
  })

  it('coloca obra sem situação (ou só espaços) em "Não informada"', () => {
    const cols = montarColunasKanban(
      [obra({ codigo: '1' }), obra({ codigo: '2', situacao_cronograma: '  ' })],
      ORDEM_SITUACAO_PADRAO
    )
    const ni = cols.find((c) => c.situacao === 'Não informada')!
    expect(ni.obras.map((o) => o.codigo)).toEqual(['1', '2'])
  })

  it('cria "Não informada" mesmo quando a lista configurada não tem', () => {
    const cols = montarColunasKanban([obra({ codigo: '1' })], ['A', 'B'])
    expect(cols.map((c) => c.situacao)).toEqual(['A', 'B', 'Não informada'])
    expect(cols[2].obras).toHaveLength(1)
  })

  it('não some com obra de situação fora da lista: coluna própria no fim', () => {
    const cols = montarColunasKanban(
      [obra({ codigo: '1', situacao_cronograma: 'Valor antigo' })],
      ['A']
    )
    const ultima = cols[cols.length - 1]
    expect(ultima.situacao).toBe('Valor antigo')
    expect(ultima.foraDaLista).toBe(true)
    expect(ultima.obras).toHaveLength(1)
    expect(cols.find((c) => c.situacao === 'A')!.foraDaLista).toBe(false)
  })

  it('conta cada obra exatamente uma vez', () => {
    const obras = [
      obra({ codigo: '1', situacao_cronograma: 'Em elaboração' }),
      obra({ codigo: '2', situacao_cronograma: 'Validado pelo PM' }),
      obra({ codigo: '3' }),
      obra({ codigo: '4', situacao_cronograma: 'Outro' }),
    ]
    const total = montarColunasKanban(obras, ORDEM_SITUACAO_PADRAO).reduce(
      (n, c) => n + c.obras.length,
      0
    )
    expect(total).toBe(obras.length)
  })

  it('ordena dentro da coluna: Bloqueado, Atenção, mais dias sem interação, código', () => {
    const s = 'Em elaboração'
    const cols = montarColunasKanban(
      [
        obra({ codigo: 'C', situacao_cronograma: s, status: 'No prazo', dias_sem_interacao: 30 }),
        obra({ codigo: 'B', situacao_cronograma: s, status: 'Atenção', dias_sem_interacao: 2 }),
        obra({ codigo: 'A', situacao_cronograma: s, status: 'Atenção', dias_sem_interacao: 9 }),
        obra({ codigo: 'D', situacao_cronograma: s, status: 'Bloqueado', dias_sem_interacao: 0 }),
        obra({ codigo: 'E', situacao_cronograma: s, status: 'Não avaliado' }),
      ],
      ORDEM_SITUACAO_PADRAO
    )
    expect(cols[0].obras.map((o) => o.codigo)).toEqual(['D', 'A', 'B', 'C', 'E'])
  })
})

describe('compararPrioridade', () => {
  it('desempata pelo código quando status e dias são iguais', () => {
    const a = obra({ codigo: '100' })
    const b = obra({ codigo: '200' })
    expect(compararPrioridade(a, b)).toBeLessThan(0)
    expect(compararPrioridade(b, a)).toBeGreaterThan(0)
  })

  it('obra sem registro de interação vai depois de quem tem', () => {
    const sem = obra({ codigo: '1', dias_sem_interacao: null })
    const com = obra({ codigo: '2', dias_sem_interacao: 0 })
    expect(compararPrioridade(com, sem)).toBeLessThan(0)
  })
})
