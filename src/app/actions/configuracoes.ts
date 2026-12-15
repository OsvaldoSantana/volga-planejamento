'use server'

import { revalidatePath } from 'next/cache'
import { z } from 'zod'
import { createClient } from '@/lib/supabase/server'
import {
  CHAVES_PARAMETRO,
  validarParametros,
  type Parametros,
} from '@/lib/dominio/alertas'
import {
  CATEGORIAS_TRAVADAS,
  calcularNovaOrdem,
  normalizarValor,
  proximaOrdem,
} from '@/lib/dominio/opcoes'
import {
  PAPEIS,
  ehAdmin,
  mudancaDePerfilPermitida,
  podeEscrever,
} from '@/lib/dominio/permissoes'

type Resultado = { ok: true } | { ok: false; erro: string }

/** Sessão + papel. As políticas RLS do banco continuam valendo por baixo. */
async function contexto(exige: 'escrita' | 'admin') {
  const supabase = await createClient()
  const {
    data: { user },
  } = await supabase.auth.getUser()
  if (!user) return { erro: 'Não autenticado.' as const }

  const { data: perfil } = await supabase
    .from('profiles')
    .select('papel, ativo')
    .eq('id', user.id)
    .single()

  const ativo = perfil?.ativo ?? false
  const permitido =
    exige === 'admin'
      ? ehAdmin(perfil?.papel, ativo)
      : podeEscrever(perfil?.papel, ativo)
  if (!permitido) {
    return {
      erro:
        exige === 'admin'
          ? ('Só administradores podem fazer isso.' as const)
          : ('Seu perfil só tem permissão de leitura.' as const),
    }
  }
  return { supabase, userId: user.id }
}

function revalidarTudo() {
  revalidatePath('/', 'layout')
}

// ── Listas de opções ────────────────────────────────────────────────

const adicionarSchema = z.object({
  categoria: z.string().trim().min(1).max(60),
  valor: z.string().max(120),
})

export async function adicionarOpcao(input: z.infer<typeof adicionarSchema>): Promise<Resultado> {
  const parsed = adicionarSchema.safeParse(input)
  if (!parsed.success) return { ok: false, erro: 'Dados inválidos.' }
  const categoria = parsed.data.categoria
  const valor = normalizarValor(parsed.data.valor)
  if (!valor) return { ok: false, erro: 'Digite um valor.' }
  if (CATEGORIAS_TRAVADAS.has(categoria)) {
    return { ok: false, erro: 'Esta lista é fixa no banco e não pode ser alterada aqui.' }
  }

  const ctx = await contexto('escrita')
  if ('erro' in ctx) return { ok: false, erro: ctx.erro! }

  const { data: atuais, error: erroLeitura } = await ctx.supabase
    .from('lista_opcoes')
    .select('valor, ordem, ativo, id')
    .eq('categoria', categoria)
  if (erroLeitura) return { ok: false, erro: erroLeitura.message }

  const existente = (atuais ?? []).find(
    (o) => o.valor.toLocaleLowerCase('pt-BR') === valor.toLocaleLowerCase('pt-BR')
  )
  if (existente) {
    if (existente.ativo) return { ok: false, erro: 'Esse valor já existe na lista.' }
    const { error } = await ctx.supabase
      .from('lista_opcoes')
      .update({ ativo: true })
      .eq('id', existente.id)
    if (error) return { ok: false, erro: error.message }
    revalidarTudo()
    return { ok: true }
  }

  const { error } = await ctx.supabase
    .from('lista_opcoes')
    .insert({ categoria, valor, ordem: proximaOrdem(atuais ?? []) })
  if (error) return { ok: false, erro: error.message }

  revalidarTudo()
  return { ok: true }
}

const alternarSchema = z.object({ id: z.string().uuid(), ativo: z.boolean() })

/** Ativa/desativa. Não apagamos valores: obras antigas podem estar usando. */
export async function alternarOpcao(input: z.infer<typeof alternarSchema>): Promise<Resultado> {
  const parsed = alternarSchema.safeParse(input)
  if (!parsed.success) return { ok: false, erro: 'Dados inválidos.' }

  const ctx = await contexto('escrita')
  if ('erro' in ctx) return { ok: false, erro: ctx.erro! }

  const { data: opcao } = await ctx.supabase
    .from('lista_opcoes')
    .select('categoria')
    .eq('id', parsed.data.id)
    .single()
  if (!opcao) return { ok: false, erro: 'Opção não encontrada.' }
  if (CATEGORIAS_TRAVADAS.has(opcao.categoria)) {
    return { ok: false, erro: 'Esta lista é fixa no banco e não pode ser alterada aqui.' }
  }

  const { error } = await ctx.supabase
    .from('lista_opcoes')
    .update({ ativo: parsed.data.ativo })
    .eq('id', parsed.data.id)
  if (error) return { ok: false, erro: error.message }

  revalidarTudo()
  return { ok: true }
}

const moverSchema = z.object({
  id: z.string().uuid(),
  direcao: z.enum(['cima', 'baixo']),
})

export async function moverOpcao(input: z.infer<typeof moverSchema>): Promise<Resultado> {
  const parsed = moverSchema.safeParse(input)
  if (!parsed.success) return { ok: false, erro: 'Dados inválidos.' }

  const ctx = await contexto('escrita')
  if ('erro' in ctx) return { ok: false, erro: ctx.erro! }

  const { data: opcao } = await ctx.supabase
    .from('lista_opcoes')
    .select('categoria')
    .eq('id', parsed.data.id)
    .single()
  if (!opcao) return { ok: false, erro: 'Opção não encontrada.' }

  const { data: irmas, error: erroLeitura } = await ctx.supabase
    .from('lista_opcoes')
    .select('id, ordem')
    .eq('categoria', opcao.categoria)
  if (erroLeitura) return { ok: false, erro: erroLeitura.message }

  const mudancas = calcularNovaOrdem(irmas ?? [], parsed.data.id, parsed.data.direcao)
  for (const m of mudancas) {
    const { error } = await ctx.supabase
      .from('lista_opcoes')
      .update({ ordem: m.ordem })
      .eq('id', m.id)
    if (error) return { ok: false, erro: error.message }
  }

  revalidarTudo()
  return { ok: true }
}

// ── Parâmetros de alerta ────────────────────────────────────────────

const parametrosSchema = z.object(
  Object.fromEntries(CHAVES_PARAMETRO.map((c) => [c, z.number().int()])) as Record<
    keyof Parametros,
    z.ZodNumber
  >
)

export async function salvarParametros(input: Parametros): Promise<Resultado> {
  const parsed = parametrosSchema.safeParse(input)
  if (!parsed.success) return { ok: false, erro: 'Use apenas números inteiros.' }
  const p = parsed.data as Parametros
  const erros = validarParametros(p)
  if (erros.length) return { ok: false, erro: erros.join(' ') }

  const ctx = await contexto('escrita')
  if ('erro' in ctx) return { ok: false, erro: ctx.erro! }

  for (const chave of CHAVES_PARAMETRO) {
    const { error } = await ctx.supabase
      .from('parametros_alerta')
      .update({ valor: p[chave] })
      .eq('chave', chave)
    if (error) return { ok: false, erro: error.message }
  }

  revalidarTudo()
  return { ok: true }
}

// ── Usuários (só admin) ─────────────────────────────────────────────

const perfilSchema = z.object({
  id: z.string().uuid(),
  papel: z.enum(PAPEIS),
  ativo: z.boolean(),
})

export async function atualizarPerfil(input: z.infer<typeof perfilSchema>): Promise<Resultado> {
  const parsed = perfilSchema.safeParse(input)
  if (!parsed.success) return { ok: false, erro: 'Dados inválidos.' }

  const ctx = await contexto('admin')
  if ('erro' in ctx) return { ok: false, erro: ctx.erro! }

  const bloqueio = mudancaDePerfilPermitida(parsed.data.id, ctx.userId, parsed.data)
  if (bloqueio) return { ok: false, erro: bloqueio }

  const { error } = await ctx.supabase
    .from('profiles')
    .update({ papel: parsed.data.papel, ativo: parsed.data.ativo })
    .eq('id', parsed.data.id)
  if (error) return { ok: false, erro: error.message }

  revalidarTudo()
  return { ok: true }
}
