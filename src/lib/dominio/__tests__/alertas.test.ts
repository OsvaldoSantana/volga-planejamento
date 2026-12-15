import { describe, expect, it } from 'vitest'
import {
  lerParametros,
  nivelMobilizacao,
  nivelSemInteracao,
  PARAMETROS_PADRAO,
  validarParametros,
} from '../alertas'

describe('lerParametros', () => {
  it('usa o padrão quando a tabela vem vazia ou nula', () => {
    expect(lerParametros(null)).toEqual(PARAMETROS_PADRAO)
    expect(lerParametros([])).toEqual(PARAMETROS_PADRAO)
  })

  it('sobrescreve só as chaves conhecidas e com número válido', () => {
    const p = lerParametros([
      { chave: 'dias_sem_interacao_alerta', valor: 5 },
      { chave: 'chave_desconhecida', valor: 99 },
      { chave: 'dias_sem_interacao_critico', valor: null },
    ])
    expect(p.dias_sem_interacao_alerta).toBe(5)
    expect(p.dias_sem_interacao_critico).toBe(14)
    expect(p).not.toHaveProperty('chave_desconhecida')
  })
})

describe('nivelSemInteracao (mesma regra que a tabela usava: > 7 e > 14)', () => {
  const p = PARAMETROS_PADRAO
  it.each([
    [null, 'ok'],
    [0, 'ok'],
    [7, 'ok'],
    [8, 'alerta'],
    [14, 'alerta'],
    [15, 'critico'],
  ] as const)('%s dias → %s', (dias, esperado) => {
    expect(nivelSemInteracao(dias, p)).toBe(esperado)
  })

  it('respeita parâmetros alterados', () => {
    const p2 = { ...p, dias_sem_interacao_alerta: 2, dias_sem_interacao_critico: 4 }
    expect(nivelSemInteracao(3, p2)).toBe('alerta')
    expect(nivelSemInteracao(5, p2)).toBe('critico')
  })
})

describe('nivelMobilizacao', () => {
  const p = PARAMETROS_PADRAO
  it.each([
    [null, 'ok'],
    [-1, 'ok'],
    [0, 'critico'],
    [30, 'critico'],
    [31, 'alerta'],
    [60, 'alerta'],
    [61, 'ok'],
  ] as const)('%s dias → %s', (dias, esperado) => {
    expect(nivelMobilizacao(dias, p)).toBe(esperado)
  })
})

describe('validarParametros', () => {
  it('aceita os valores do seed', () => {
    expect(validarParametros(PARAMETROS_PADRAO)).toEqual([])
  })

  it('recusa números não inteiros, zero, negativos e acima de 365', () => {
    for (const v of [0, -3, 2.5, 400, Number.NaN]) {
      const erros = validarParametros({ ...PARAMETROS_PADRAO, dias_sem_interacao_alerta: v })
      expect(erros.length, `valor ${v}`).toBeGreaterThan(0)
    }
  })

  it('exige alerta menor que crítico para dias sem interação', () => {
    const erros = validarParametros({
      ...PARAMETROS_PADRAO,
      dias_sem_interacao_alerta: 14,
      dias_sem_interacao_critico: 14,
    })
    expect(erros).toHaveLength(1)
    expect(erros[0]).toMatch(/sem interação/)
  })

  it('exige alerta maior que crítico para mobilização', () => {
    const erros = validarParametros({
      ...PARAMETROS_PADRAO,
      dias_ate_mobilizacao_alerta: 20,
      dias_ate_mobilizacao_critico: 30,
    })
    expect(erros).toHaveLength(1)
    expect(erros[0]).toMatch(/mobilização/)
  })
})
