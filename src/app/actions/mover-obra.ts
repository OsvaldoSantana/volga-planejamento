'use server'

import { revalidatePath } from 'next/cache'
import { z } from 'zod'
import { createClient } from '@/lib/supabase/server'
import { podeEscrever } from '@/lib/dominio/permissoes'

const schema = z.object({
  id: z.string().uuid(),
  codigo: z.string().min(1),
  situacao_cronograma: z.string().trim().min(1).max(120),
})

export type MoverObraInput = z.infer<typeof schema>

/** Muda só a situação do cronograma de uma obra (arrastar no Kanban). */
export async function moverObraSituacao(input: MoverObraInput) {
  const parsed = schema.safeParse(input)
  if (!parsed.success) return { ok: false as const, erro: 'Dados inválidos.' }

  const supabase = await createClient()
  const {
    data: { user },
  } = await supabase.auth.getUser()
  if (!user) return { ok: false as const, erro: 'Não autenticado.' }

  const { data: perfil } = await supabase
    .from('profiles')
    .select('papel, ativo')
    .eq('id', user.id)
    .single()
  if (!podeEscrever(perfil?.papel, perfil?.ativo ?? false)) {
    return { ok: false as const, erro: 'Seu perfil só tem permissão de leitura.' }
  }

  const { id, codigo, situacao_cronograma } = parsed.data
  const { error } = await supabase
    .from('obras')
    .update({ situacao_cronograma })
    .eq('id', id)

  if (error) return { ok: false as const, erro: error.message }

  revalidatePath('/')
  revalidatePath('/kanban')
  revalidatePath('/obras')
  revalidatePath(`/obras/${codigo}`)
  return { ok: true as const }
}
