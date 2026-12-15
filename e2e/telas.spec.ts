import { test, expect, type Page } from '@playwright/test'
import { USUARIO_TESTE, OBRA_PRINCIPAL } from './dados-teste'

// Falha o teste se a página lançar erro de JavaScript.
function vigiarErros(page: Page) {
  const erros: string[] = []
  page.on('pageerror', (e) => erros.push(e.message))
  return erros
}

async function entrar(page: Page) {
  await page.goto('/login')
  await page.getByLabel('E-mail').fill(USUARIO_TESTE.email)
  await page.getByLabel('Senha').fill(USUARIO_TESTE.senha)
  await page.getByRole('button', { name: 'Entrar' }).click()
  await page.waitForURL((url) => url.pathname === '/')
}

async function foto(page: Page, nome: string) {
  const projeto = test.info().project.name
  await page.screenshot({
    path: `e2e/fotos/${projeto}/${nome}.png`,
    fullPage: true,
  })
}

test('sem login, qualquer tela leva ao login', async ({ page }) => {
  await page.goto('/kanban')
  await expect(page).toHaveURL(/\/login$/)
})

test('login', async ({ page }) => {
  const erros = vigiarErros(page)
  await page.goto('/login')
  await expect(page.getByRole('button', { name: 'Entrar' })).toBeVisible()
  await foto(page, '01-login')
  expect(erros).toEqual([])
})

test('senha errada mostra aviso e não entra', async ({ page }) => {
  await page.goto('/login')
  await page.getByLabel('E-mail').fill(USUARIO_TESTE.email)
  await page.getByLabel('Senha').fill('senha-errada')
  await page.getByRole('button', { name: 'Entrar' }).click()
  await expect(page.getByText('Não foi possível entrar')).toBeVisible()
  await expect(page).toHaveURL(/\/login$/)
})

test.describe('com login', () => {
  let erros: string[] = []

  test.beforeEach(async ({ page }) => {
    erros = vigiarErros(page)
    await entrar(page)
  })

  test.afterEach(() => {
    expect(erros).toEqual([])
  })

  test('painel', async ({ page }) => {
    await expect(page.getByRole('heading', { name: 'Dashboard' })).toBeVisible()
    await foto(page, '02-painel')
  })

  test('lista de obras', async ({ page }) => {
    await page.goto('/obras')
    await expect(page.getByRole('heading', { name: 'Obras' })).toBeVisible()
    await expect(page.getByText(OBRA_PRINCIPAL).first()).toBeVisible()
    await foto(page, '03-obras')
  })

  test('detalhe da obra e registro de evento', async ({ page }) => {
    await page.goto(`/obras/${OBRA_PRINCIPAL}`)
    await expect(
      page.getByRole('heading', { name: 'Cliente Fictício Alfa' })
    ).toBeVisible()
    await foto(page, '04-obra-detalhe')

    await page.getByRole('button', { name: 'Registrar evento' }).click()
    const modal = page.getByRole('dialog')
    await expect(modal.getByText('Registrar evento').first()).toBeVisible()
    const texto = `Evento do teste automático ${test.info().project.name}`
    await modal.getByLabel('Descrição').fill(texto)
    await foto(page, '05-registrar-evento')
    await modal.getByRole('button', { name: 'Salvar evento' }).click()
    await expect(modal).toBeHidden()
    await expect(page.getByText(texto)).toBeVisible()
  })

  test('kanban', async ({ page }) => {
    await page.goto('/kanban')
    await expect(page.getByRole('heading', { name: 'Kanban' })).toBeVisible()
    await expect(page.getByText(OBRA_PRINCIPAL).first()).toBeVisible()
    await foto(page, '06-kanban')
  })

  test('configurações', async ({ page }) => {
    await page.goto('/config')
    await expect(
      page.getByRole('heading', { name: 'Configurações' })
    ).toBeVisible()
    await expect(
      page.getByRole('heading', { name: 'Parâmetros de alerta' })
    ).toBeVisible()
    await expect(page.getByRole('heading', { name: 'Usuários' })).toBeVisible()
    await foto(page, '07-configuracoes')
  })
})

test.describe('celular', () => {
  test.skip(
    ({ isMobile }) => !isMobile,
    'O menu recolhível só existe na tela de celular'
  )

  let erros: string[] = []

  test.beforeEach(async ({ page }) => {
    erros = vigiarErros(page)
    await entrar(page)
  })

  test.afterEach(() => {
    expect(erros).toEqual([])
  })

  test('menu recolhe e o conteúdo usa a tela toda', async ({ page }) => {
    // Menu fechado: o painel não pode passar da largura da tela.
    await expect(page.getByRole('heading', { name: 'Dashboard' })).toBeVisible()
    const larguras = await page.evaluate(() => ({
      conteudo: document.documentElement.scrollWidth,
      tela: window.innerWidth,
    }))
    expect(larguras.conteudo).toBeLessThanOrEqual(larguras.tela)

    // Abre o menu pelo botão do cabeçalho e vai para o Kanban.
    await page.getByRole('button', { name: 'Abrir menu' }).click()
    const menu = page.getByRole('dialog')
    await expect(menu.getByRole('link', { name: 'Kanban' })).toBeVisible()
    await foto(page, '08-menu-aberto')
    await menu.getByRole('link', { name: 'Kanban' }).click()
    await expect(page).toHaveURL(/\/kanban$/)
    await expect(menu).toBeHidden()
    await expect(page.getByRole('heading', { name: 'Kanban' })).toBeVisible()
  })
})
