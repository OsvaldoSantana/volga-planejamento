import { describe, expect, it } from 'vitest'
import { ehAdmin, mudancaDePerfilPermitida, podeEscrever } from '../permissoes'

describe('podeEscrever (espelha pode_escrever() do banco)', () => {
  it.each([
    ['admin', true, true],
    ['analista', true, true],
    ['coordenador', true, false],
    ['leitor', true, false],
    ['admin', false, false],
    [null, true, false],
  ] as const)('%s ativo=%s → %s', (papel, ativo, esperado) => {
    expect(podeEscrever(papel, ativo)).toBe(esperado)
  })
})

describe('ehAdmin', () => {
  it('só admin ativo', () => {
    expect(ehAdmin('admin')).toBe(true)
    expect(ehAdmin('admin', false)).toBe(false)
    expect(ehAdmin('analista')).toBe(false)
  })
})

describe('mudancaDePerfilPermitida', () => {
  it('admin pode mudar outra pessoa livremente', () => {
    expect(mudancaDePerfilPermitida('outro', 'eu', { papel: 'leitor', ativo: false })).toBeNull()
  })
  it('admin não pode tirar o próprio admin nem se bloquear', () => {
    expect(mudancaDePerfilPermitida('eu', 'eu', { papel: 'analista', ativo: true })).toMatch(/próprio/)
    expect(mudancaDePerfilPermitida('eu', 'eu', { papel: 'admin', ativo: false })).toMatch(/próprio/)
  })
  it('admin pode salvar o próprio perfil sem perder o acesso', () => {
    expect(mudancaDePerfilPermitida('eu', 'eu', { papel: 'admin', ativo: true })).toBeNull()
  })
})
