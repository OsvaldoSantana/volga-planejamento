export const PAPEIS = ['admin', 'analista', 'coordenador', 'leitor'] as const
export type Papel = (typeof PAPEIS)[number]

/** Espelha `pode_escrever()` do banco (0007): admin ou analista, com perfil ativo. */
export function podeEscrever(papel: string | null | undefined, ativo = true): boolean {
  return ativo && (papel === 'admin' || papel === 'analista')
}

/** Espelha `is_admin()` do banco (0007). */
export function ehAdmin(papel: string | null | undefined, ativo = true): boolean {
  return ativo && papel === 'admin'
}

/**
 * Admin não pode tirar o próprio acesso de admin pela tela,
 * para não deixar a instalação sem ninguém que administre usuários.
 */
export function mudancaDePerfilPermitida(
  alvoId: string,
  usuarioId: string,
  novo: { papel: Papel; ativo: boolean },
): string | null {
  if (alvoId !== usuarioId) return null
  if (novo.papel !== 'admin' || !novo.ativo) {
    return 'Você não pode remover o seu próprio acesso de administrador.'
  }
  return null
}
