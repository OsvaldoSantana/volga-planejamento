// Prepara o banco LOCAL de teste: cria um usuário fictício (admin) e algumas
// obras fictícias. Recusa rodar contra qualquer Supabase que não seja local.
import { createClient } from '@supabase/supabase-js'

const url = process.env.NEXT_PUBLIC_SUPABASE_URL
const serviceKey = process.env.SUPABASE_SERVICE_ROLE_KEY

if (!url || !serviceKey) {
  console.error('Faltam NEXT_PUBLIC_SUPABASE_URL e SUPABASE_SERVICE_ROLE_KEY.')
  process.exit(1)
}
const host = new URL(url).hostname
if (!['127.0.0.1', 'localhost'].includes(host)) {
  console.error(`Recusado: ${host} não é um Supabase local.`)
  process.exit(1)
}

const USUARIO = {
  email: 'teste@volga-planejamento.local',
  senha: 'senha-de-teste-local-123',
  nome: 'Usuário de Teste',
}

const sb = createClient(url, serviceKey, { auth: { persistSession: false } })

function falhou(etapa, error) {
  if (error) {
    console.error(`Erro em ${etapa}:`, error.message)
    process.exit(1)
  }
}

const { data: criado, error: errUser } = await sb.auth.admin.createUser({
  email: USUARIO.email,
  password: USUARIO.senha,
  email_confirm: true,
  user_metadata: { nome: USUARIO.nome },
})
falhou('criar usuário', errUser)

const { error: errPerfil } = await sb
  .from('profiles')
  .update({ papel: 'admin' })
  .eq('id', criado.user.id)
falhou('promover usuário', errPerfil)

const hoje = new Date()
const dia = (n) => {
  const d = new Date(hoje)
  d.setDate(d.getDate() + n)
  return d.toISOString().slice(0, 10)
}

const obras = [
  {
    codigo: 'TESTE-001',
    cliente: 'Cliente Fictício Alfa',
    pm_nome: 'PAULO NETTO',
    origem_demanda: 'Distribuição do coordenador',
    fase_epc_atual: 2,
    situacao_cronograma: 'Em ajuste com o PM',
    cadencia_reuniao: 'Semanal',
    data_mobilizacao: dia(25),
    situacao_mobilizacao: 'Estimada',
    status: 'Atenção',
    pendencia: 'Aguardando retorno do PM sobre a linha de base.',
    resumo_executivo: 'Obra fictícia para o teste das telas.',
  },
  {
    codigo: 'TESTE-002',
    cliente: 'Cliente Fictício Beta',
    pm_nome: 'LAURA',
    origem_demanda: 'Solicitação direta do PM',
    fase_epc_atual: 1,
    situacao_cronograma: 'Em elaboração',
    cadencia_reuniao: 'Quinzenal',
    data_mobilizacao: dia(90),
    situacao_mobilizacao: 'Definida',
    status: 'No prazo',
  },
  {
    codigo: 'TESTE-003',
    cliente: 'Cliente Fictício Gama',
    pm_nome: 'MATHEUS',
    origem_demanda: 'Distribuição do coordenador',
    fase_epc_atual: 5,
    situacao_cronograma: 'Validado e entregue',
    cadencia_reuniao: 'Mensal',
    data_mobilizacao: dia(-10),
    situacao_mobilizacao: 'Definida',
    status: 'Bloqueado',
    pendencia: 'Material retido no fornecedor.',
  },
  {
    codigo: 'TESTE-004',
    cliente: 'Cliente Fictício Delta',
    pm_nome: 'ERIKA',
    origem_demanda: 'Distribuição do coordenador',
    situacao_cronograma: null,
    status: 'Não avaliado',
  },
]

const { data: inseridas, error: errObras } = await sb
  .from('obras')
  .insert(obras.map((o) => ({ ...o, criado_por: criado.user.id })))
  .select('id, codigo')
falhou('inserir obras', errObras)

const id = Object.fromEntries(inseridas.map((o) => [o.codigo, o.id]))

const { error: errEventos } = await sb.from('eventos').insert([
  { obra_id: id['TESTE-001'], data_evento: dia(-20), tipo_evento: 'Linha de base', descricao: 'Linha de base enviada.' },
  { obra_id: id['TESTE-001'], data_evento: dia(-9), tipo_evento: 'Envio para validação', descricao: 'Cronograma enviado ao PM.' },
  { obra_id: id['TESTE-002'], data_evento: dia(-2), tipo_evento: 'Reunião', descricao: 'Reunião de alinhamento.' },
  { obra_id: id['TESTE-003'], data_evento: dia(-16), tipo_evento: 'Pendência / bloqueio', descricao: 'Fornecedor sem previsão.' },
])
falhou('inserir eventos', errEventos)

const { error: errFases } = await sb
  .from('obra_fases')
  .update({ progresso: 100, status: 'Concluída' })
  .eq('obra_id', id['TESTE-003'])
  .in('fase_epc_id', [1, 2, 3, 4])
falhou('atualizar fases', errFases)

console.log(`Banco de teste pronto: 1 usuário fictício e ${inseridas.length} obras fictícias.`)
