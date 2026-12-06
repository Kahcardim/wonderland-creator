import { expect, test } from '@playwright/test'
import { readFile } from 'node:fs/promises'
import { unzipSync } from 'fflate'

test('ordena e exporta o carrossel na resolução do projeto', async ({ page }) => {
  await page.goto('/#editor')
  await expect(page.getByText('Salvo no dispositivo')).toBeVisible()
  await page.getByRole('button', { name: 'Duplicar página' }).click()
  await expect(page.getByRole('button', { name: 'Página 2: Capa · cópia' })).toHaveAttribute('aria-current', 'page')
  await page.getByRole('button', { name: 'Mover página para trás' }).click()
  await expect(page.getByRole('button', { name: 'Página 1: Capa · cópia' })).toHaveAttribute('aria-current', 'page')
  await page.getByRole('button', { name: 'Exportar', exact: true }).click()
  await page.getByLabel('Páginas', { exact: true }).selectOption('all')
  const download = page.waitForEvent('download')
  await page.getByRole('button', { name: 'Baixar' }).click()
  const files = unzipSync(new Uint8Array(await readFile(await (await download).path())))
  expect(Object.keys(files)).toEqual([1, 2, 3, 4].map(n => 'alem-do-horizonte-0' + n + '.png'))
  for (const bytes of Object.values(files)) {
    const view = new DataView(bytes.buffer, bytes.byteOffset, bytes.byteLength)
    expect(view.getUint32(16)).toBe(1080)
    expect(view.getUint32(20)).toBe(1350)
  }
})

test('importa imagem, usa borracha, duplica camada e restaura com desfazer', async ({ page }) => {
  await page.goto('/#editor')
  await page.getByRole('button', { name: 'Projetos', exact: true }).click()
  await page.getByRole('button', { name: 'Criar projeto' }).click()
  await page.getByLabel('Fundo transparente').check()
  const data = await page.evaluate(() => {
    const canvas = document.createElement('canvas')
    canvas.width = canvas.height = 128
    const ctx = canvas.getContext('2d')
    ctx.fillStyle = 'red'
    ctx.fillRect(0, 0, 128, 128)
    return canvas.toDataURL().split(',')[1]
  })
  await page.locator('[data-layer-upload]').setInputFiles({ name: 'foto.png', mimeType: 'image/png', buffer: Buffer.from(data, 'base64') })
  await expect(page.getByRole('button', { name: 'foto.png', exact: true })).toBeVisible()
  const pixel = () => page.locator('.sheet canvas').first().evaluate(el => el.getContext('2d').getImageData(el.width / 2, el.height / 2, 1, 1).data[3])
  await expect.poll(pixel).toBe(255)
  await page.getByRole('button', { name: 'Borracha' }).click()
  const bounds = await page.locator('.pointer').boundingBox()
  await page.mouse.click(bounds.x + bounds.width / 2, bounds.y + bounds.height / 2)
  await expect.poll(pixel).toBe(0)
  await page.getByRole('button', { name: 'Modo: ocultar', exact: true }).click()
  await page.mouse.click(bounds.x + bounds.width / 2, bounds.y + bounds.height / 2)
  await expect.poll(pixel).toBe(255)
  await page.getByRole('button', { name: 'Desfazer' }).click()
  await expect.poll(pixel).toBe(0)
  await page.getByRole('button', { name: 'Desfazer' }).click()
  await expect.poll(pixel).toBe(255)
  await page.getByRole('button', { name: 'Duplicar camada' }).click()
  await expect(page.getByRole('button', { name: 'foto.png · cópia', exact: true })).toBeVisible()
  await page.getByRole('button', { name: 'Remover camada' }).click()
  await expect(page.getByRole('button', { name: 'foto.png · cópia', exact: true })).toHaveCount(0)
  await expect(page.getByText('Salvo no dispositivo')).toBeVisible()
  await page.reload()
  await expect(page.getByRole('button', { name: 'foto.png', exact: true })).toBeVisible()
  await page.getByRole('button', { name: 'Projetos', exact: true }).click()
  await page.getByRole('button', { name: 'Além do Horizonte', exact: true }).click()
  await expect(page.getByRole('button', { name: 'Página 1: Capa' })).toBeVisible()
})

test('mantém controles e carrossel utilizáveis em 390 px', async ({ page }) => {
  await page.setViewportSize({ width: 390, height: 844 })
  await page.goto('/#editor')
  await expect(page.getByRole('button', { name: 'Exportar', exact: true })).toBeVisible()
  await page.getByRole('button', { name: 'Nova página' }).click()
  await expect(page.getByRole('button', { name: 'Página 2: Página 4' })).toHaveAttribute('aria-current', 'page')
  expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBe(390)
})

test('retoca uma área com o carimbo e preserva os pixels da amostra', async ({ page }) => {
  await page.goto('/#editor')
  await page.getByRole('button', { name: 'Projetos', exact: true }).click()
  await page.getByRole('button', { name: 'Criar projeto' }).click()
  const png = await page.evaluate(() => {
    const image = document.createElement('canvas')
    image.width = image.height = 200
    const ctx = image.getContext('2d')
    ctx.fillStyle = '#ff0000'
    ctx.fillRect(0, 0, 100, 200)
    ctx.fillStyle = '#00ff00'
    ctx.fillRect(100, 0, 100, 200)
    return image.toDataURL().split(',')[1]
  })
  await page.locator('[data-layer-upload]').setInputFiles({ name: 'amostra.png', mimeType: 'image/png', buffer: Buffer.from(png, 'base64') })
  await page.getByRole('button', { name: 'Remover objeto' }).click()
  const bounds = await page.locator('.pointer').boundingBox()
  const sourceX = bounds.x + bounds.width * 440 / 1080
  const targetX = bounds.x + bounds.width * 640 / 1080
  const y = bounds.y + bounds.height / 2
  await page.mouse.click(sourceX, y)
  await page.mouse.click(targetX, y)
  const getRed = position => page.locator('.sheet canvas').first().evaluate((el, x) => (
    el.getContext('2d').getImageData(Math.floor(el.width * x / 1080), Math.floor(el.height / 2), 1, 1).data[0]
  ), position)
  await expect.poll(() => getRed(640)).toBe(255)
  await expect.poll(() => getRed(440)).toBe(255)
  await expect.poll(() => getRed(590)).toBe(0)
})

test('insere um modelo, preenche a moldura pela biblioteca e exporta o fundo escolhido', async ({ page }) => {
  await page.goto('/#editor')
  await page.getByRole('button', { name: 'Biblioteca', exact: true }).click()
  await page.getByRole('button', { name: 'Modelos', exact: true }).click()
  await page.getByRole('button', { name: 'Promoção de locação', exact: true }).click()
  await expect(page.getByRole('button', { name: 'Página 2: Promoção de locação' })).toHaveAttribute('aria-current', 'page')
  await page.getByRole('button', { name: 'Moldura da foto', exact: true }).click()
  await page.getByRole('button', { name: 'Biblioteca', exact: true }).click()
  await page.getByRole('button', { name: 'Mídias', exact: true }).click()
  const png = await page.evaluate(() => {
    const canvas = document.createElement('canvas')
    const ctx = canvas.getContext('2d')
    ctx.fillStyle = '#ff0000'
    ctx.fillRect(0, 0, canvas.width, canvas.height)
    return canvas.toDataURL().split(',')[1]
  })
  await page.locator('[data-library-upload]').setInputFiles({ name: 'piscina.png', mimeType: 'image/png', buffer: Buffer.from(png, 'base64') })
  await page.getByRole('button', { name: 'Preencher moldura' }).click()
  await page.getByRole('button', { name: 'Fundos', exact: true }).click()
  await page.getByRole('button', { name: 'Marfim' }).click()
  const pixel = (x, y) => page.locator('.sheet canvas').first().evaluate((canvas, coordinates) =>
    Array.from(canvas.getContext('2d').getImageData(
      Math.floor(canvas.width * coordinates[0]), Math.floor(canvas.height * coordinates[1]), 1, 1
    ).data), [x, y])
  await expect.poll(() => pixel(.5, .3)).toEqual([255, 0, 0, 255])
  await expect.poll(() => pixel(.12, .12)).toEqual([245, 237, 224, 255])
  await expect(page.getByText('Salvo no dispositivo')).toBeVisible()
  await page.reload()
  await page.getByRole('button', { name: 'Página 2: Promoção de locação' }).click()
  await expect.poll(() => pixel(.5, .3)).toEqual([255, 0, 0, 255])
  await page.getByRole('button', { name: 'Exportar', exact: true }).click()
  const download = page.waitForEvent('download')
  await page.getByRole('button', { name: 'Baixar' }).click()
  const bytes = await readFile(await (await download).path())
  const exportedPixels = await page.evaluate(async base64 => {
    const image = new Image()
    image.src = 'data:image/png;base64,' + base64
    await image.decode()
    const canvas = document.createElement('canvas')
    canvas.width = image.width
    canvas.height = image.height
    const ctx = canvas.getContext('2d')
    ctx.drawImage(image, 0, 0)
    return [[540, 405], [130, 162]].map(([x, y]) => Array.from(ctx.getImageData(x, y, 1, 1).data))
  }, bytes.toString('base64'))
  expect(exportedPixels).toEqual([[255, 0, 0, 255], [245, 237, 224, 255]])
})

test('carrega fontes selecionadas e exporta em 2×', async ({ page }) => {
  await page.goto('/#editor')
  await page.getByRole('button', { name: 'Texto', exact: true }).click()
  await page.getByRole('combobox', { name: 'Fonte', exact: true }).selectOption('butler')
  await page.getByRole('combobox', { name: 'Peso', exact: true }).selectOption('400')
  await page.getByRole('textbox', { name: 'Texto', exact: true }).fill('Promoção Casa Góes')
  await page.getByRole('combobox', { name: 'Fonte', exact: true }).focus()
  await expect.poll(() => page.evaluate(() => [...document.fonts].some(font =>
    font.family === 'Butler' && font.weight === '400' && font.status === 'loaded'
  ))).toBe(true)
  await page.getByRole('button', { name: 'Exportar', exact: true }).click()
  await page.getByRole('combobox', { name: 'Resolução', exact: true }).selectOption('2')
  const download = page.waitForEvent('download')
  await page.getByRole('button', { name: 'Baixar' }).click()
  const bytes = await readFile(await (await download).path())
  expect(bytes.readUInt32BE(16)).toBe(2160)
  expect(bytes.readUInt32BE(20)).toBe(2700)
})

test('preserva a imagem importada dentro do limite e informa a resolução', async ({ page }) => {
  await page.goto('/#editor')
  const source = await page.evaluate(() => {
    const canvas = document.createElement('canvas')
    canvas.width = 3400
    canvas.height = 1400
    return canvas.toDataURL('image/jpeg')
  })
  await page.getByRole('button', { name: 'Biblioteca', exact: true }).click()
  await page.locator('[data-library-upload]').setInputFiles({
    name: 'piscina-hd.jpg', mimeType: 'image/jpeg', buffer: Buffer.from(source.split(',')[1], 'base64'),
  })
  await expect(page.getByText('3400 × 1400 px')).toBeVisible()
  await page.getByText('Salvo no dispositivo').waitFor()
  const saved = await page.evaluate(() => new Promise((resolve, reject) => {
    const request = indexedDB.open('wonderland-creator')
    request.onerror = () => reject(request.error)
    request.onsuccess = () => {
      const store = request.result.transaction('projects').objectStore('projects')
      const current = store.get('current')
      current.onsuccess = () => {
        const project = store.get(current.result)
        project.onsuccess = () => resolve(project.result.media[0].src)
        project.onerror = () => reject(project.error)
      }
      current.onerror = () => reject(current.error)
    }
  }))
  expect(saved === source).toBe(true)
})

test('a home cria modelos editáveis, lista recentes e mantém o projeto ao voltar', async ({ page }) => {
  await page.goto('/')
  await expect(page.getByRole('heading', { name: 'Crie no Wonderland.' })).toBeVisible()
  await expect(page.getByRole('heading', { name: 'Projetos recentes' })).toBeVisible()
  await page.getByRole('button', { name: /Promoção de locação/ }).click()
  await expect(page.getByRole('button', { name: 'Moldura da foto', exact: true })).toBeVisible()
  await expect(page.getByRole('textbox', { name: 'Nome do projeto' })).toHaveValue('Promoção de locação')
  const name = page.getByRole('textbox', { name: 'Nome do projeto' })
  await name.fill('Campanha de dezembro')
  await name.press('Enter')
  await expect(page.getByText('Salvo no dispositivo')).toBeVisible()
  await page.getByRole('button', { name: 'Início do Wonderland Creator' }).click()
  await page.getByRole('button', { name: /Campanha de dezembro/ }).click()
  await expect(page.getByRole('textbox', { name: 'Nome do projeto' })).toHaveValue('Campanha de dezembro')
  await page.getByRole('button', { name: 'Início do Wonderland Creator' }).click()
  await page.getByRole('button', { name: /Story vertical/ }).click()
  await expect(page.getByRole('combobox', { name: 'Formato do projeto' })).toHaveValue('story')
  await expect(page.getByRole('textbox', { name: 'Nome do projeto' })).toHaveValue('Projeto sem título')
})

test.describe('fluxo mobile com toque', () => {
  test.use({ viewport: { width: 360, height: 780 }, isMobile: true, hasTouch: true })
  test('abre Biblioteca na lateral, fecha ao aplicar e mantém páginas visíveis', async ({ page }) => {
    await page.goto('/')
    await page.getByRole('button', { name: /Além do Horizonte/ }).tap()
    const tools = page.getByRole('navigation', { name: 'Ferramentas' })
    const panel = page.getByRole('complementary', { name: 'Propriedades' })
    const pages = page.getByRole('region', { name: 'Páginas do projeto' })
    await expect(panel).toBeHidden()
    await tools.getByRole('button', { name: 'Biblioteca' }).tap()
    await expect(panel).toBeVisible()
    await panel.getByRole('button', { name: 'Fundos', exact: true }).tap()
    await panel.getByRole('button', { name: 'Rosa Alice' }).tap()
    await expect(panel).toBeHidden()
    await expect(pages).toBeInViewport()
    await tools.getByRole('button', { name: 'Texto', exact: true }).tap()
    await expect(panel.getByRole('textbox', { name: 'Texto', exact: true })).toBeVisible()
    await panel.getByRole('button', { name: 'Fechar propriedades' }).tap()
    await expect(panel).toBeHidden()
    const dock = page.getByRole('button', { name: 'Redimensionar a área das páginas' })
    const before = await pages.boundingBox()
    await dock.focus()
    await page.keyboard.press('ArrowUp')
    const after = await pages.boundingBox()
    expect(after.height).toBeGreaterThan(before.height)
    expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBe(360)
    await page.setViewportSize({ width: 320, height: 640 })
    expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBe(320)
    await expect(page.getByRole('button', { name: 'Exportar', exact: true })).toBeInViewport()
  })
})

async function solidPng(page, name, color) {
  const data = await page.evaluate(color => {
    const canvas = document.createElement('canvas')
    canvas.width = canvas.height = 64
    const ctx = canvas.getContext('2d')
    ctx.fillStyle = color
    ctx.fillRect(0, 0, 64, 64)
    return canvas.toDataURL().split(',')[1]
  }, color)
  return { name, mimeType: 'image/png', buffer: Buffer.from(data, 'base64') }
}

test('monta um carrossel em lote e exporta as páginas escolhidas em ordem', async ({ page }) => {
  await page.goto('/')
  await page.getByRole('button', { name: 'Carrossel com fotos', exact: true }).waitFor()
  await page.locator('[data-carousel-upload]').setInputFiles([
    await solidPng(page, '01-capa.png', '#ff0000'),
    await solidPng(page, '02-espaco.png', '#00ff00'),
    await solidPng(page, '03-final.png', '#0000ff'),
  ])
  await expect(page.getByRole('button', { name: 'Página 3: 03-final' })).toBeVisible()
  const openExport = () => page.getByRole('button', { name: 'Exportar', exact: true }).click()
  const download = async () => {
    const pending = page.waitForEvent('download')
    await page.getByRole('button', { name: 'Baixar' }).click()
    return readFile(await (await pending).path())
  }
  await openExport()
  await page.getByLabel('Páginas', { exact: true }).selectOption('custom')
  await page.getByLabel('3. 03-final').check()
  await page.getByLabel('1. 01-capa').check()
  await page.getByRole('combobox', { name: 'Resolução', exact: true }).selectOption('0.5')
  expect(Object.keys(unzipSync(await download()))).toEqual(['carrossel-de-fotos-01.png', 'carrossel-de-fotos-03.png'])
  await openExport()
  await page.getByLabel('Arquivo', { exact: true }).selectOption('pdf')
  const { PDFDocument } = await import('pdf-lib')
  const doc = await PDFDocument.load(await download())
  expect(doc.getPageCount()).toBe(2)
  await openExport()
  await page.getByLabel('Arquivo', { exact: true }).selectOption('strip')
  await page.getByRole('combobox', { name: 'Direção' }).selectOption('horizontal')
  const png = await download()
  expect([png.readUInt32BE(16), png.readUInt32BE(20)]).toEqual([1080, 675])
  await openExport()
  await page.getByLabel('Páginas', { exact: true }).selectOption('page')
  await page.getByLabel('Arquivo', { exact: true }).selectOption('jpeg')
  const jpg = await download()
  expect([...jpg.subarray(0, 3)]).toEqual([255, 216, 255])
  await openExport()
  await page.getByLabel('Arquivo', { exact: true }).selectOption('webp')
  const webp = await download()
  expect(webp.toString('ascii', 0, 4)).toBe('RIFF')
  expect(webp.toString('ascii', 8, 12)).toBe('WEBP')
})

test('captura cor na prancheta e guarda logos para outros projetos após recarregar', async ({ page }) => {
  await page.goto('/#editor')
  await page.getByRole('button', { name: 'Nova página' }).click()
  await page.getByLabel('Cor de fundo', { exact: true }).fill('#174bce')
  await page.getByRole('button', { name: 'Favoritos do estúdio' }).click()
  await page.getByLabel('Nome do favorito').fill('Logo de teste')
  const upload = page.waitForEvent('filechooser')
  await page.getByRole('button', { name: 'Importar logo' }).click()
  await (await upload).setFiles(await solidPng(page, 'logo.png', '#f093bc'))
  await expect(page.getByRole('button', { name: 'Logo de teste', exact: true })).toBeVisible()
  await page.getByRole('button', { name: 'Cores', exact: true }).click()
  await page.getByRole('button', { name: 'Capturar cor da prancheta' }).click()
  await page.locator('.pointer').click()
  await expect(page.getByRole('button', { name: '#174BCE', exact: true })).toBeVisible()
  await page.reload()
  await page.getByRole('button', { name: 'Projetos', exact: true }).click()
  await page.getByRole('button', { name: 'Criar projeto' }).click()
  await page.getByRole('button', { name: 'Favoritos do estúdio' }).click()
  await page.getByRole('button', { name: 'Cores', exact: true }).click()
  await page.getByRole('button', { name: '#174BCE', exact: true }).click()
  await page.getByRole('button', { name: 'Logos', exact: true }).click()
  await page.getByRole('button', { name: 'Logo de teste', exact: true }).click()
  await page.getByRole('button', { name: 'Camadas', exact: true }).click()
  await expect(page.getByLabel('Cor de fundo', { exact: true })).toHaveValue('#174bce')
  await expect(page.getByRole('button', { name: 'logo.png', exact: true })).toBeVisible()
})

test('troca foto pela seleção, mantém a moldura e aplica efeito na prancheta', async ({ page }) => {
  await page.goto('/#editor')
  await page.getByRole('button', { name: 'Nova página' }).click()
  await page.locator('[data-layer-upload]').setInputFiles(await solidPng(page, 'verde.png', '#00ff00'))
  await expect(page.getByRole('button', { name: 'Trocar foto', exact: true })).toBeVisible()
  await page.getByRole('button', { name: 'Ajustes da foto', exact: true }).click()
  await page.getByLabel('Formato da moldura').selectOption('oval')
  const bounds = await page.locator('.selection').boundingBox()
  await page.locator('[data-replace-upload]').setInputFiles(await solidPng(page, 'rosa.png', '#ff0066'))
  const pixel = () => page.locator('.sheet canvas').first().evaluate(el => [...el.getContext('2d').getImageData(el.width / 2, el.height / 2, 1, 1).data])
  await expect.poll(pixel).toEqual([255, 0, 102, 255])
  expect(await page.locator('.selection').boundingBox()).toEqual(bounds)
  await expect(page.getByLabel('Formato da moldura')).toHaveValue('oval')
  await page.getByRole('button', { name: 'P&B', exact: true }).click()
  await expect.poll(async () => { const [r, g, b] = await pixel(); return r === g && g === b }).toBe(true)
})

test('guarda formas agrupadas, reutiliza e redimensiona uma camada', async ({ page }) => {
  await page.goto('/#editor')
  await page.getByRole('button', { name: 'Nova página' }).click()
  await page.getByRole('button', { name: 'Forma', exact: true }).click()
  await page.getByRole('button', { name: 'Círculo', exact: true }).click()
  const handle = await page.getByRole('button', { name: 'Redimensionar canto inferior direito' }).boundingBox()
  const before = await page.getByLabel('Largura', { exact: true }).inputValue()
  expect(await page.evaluate(({ x, y, width, height }) => document.elementFromPoint(x + width / 2, y + height / 2)?.className, handle)).toContain('handle-se')
  await page.mouse.move(handle.x + handle.width / 2, handle.y + handle.height / 2)
  await page.mouse.down()
  await page.mouse.move(handle.x + 55, handle.y + 55, { steps: 5 })
  await page.mouse.up()
  await expect.poll(async () => Number(await page.getByLabel('Largura', { exact: true }).inputValue())).toBeGreaterThan(Number(before))
  await page.getByRole('button', { name: 'Forma', exact: true }).click()
  await page.getByRole('button', { name: 'Quadrado', exact: true }).click()
  await page.getByRole('button', { name: 'Camadas', exact: true }).click()
  await page.getByLabel('Incluir na seleção: Círculo').check()
  await page.getByRole('button', { name: 'Agrupar', exact: true }).click()
  await page.getByRole('button', { name: 'Favoritos do estúdio' }).click()
  await page.getByRole('button', { name: 'Elementos e páginas', exact: true }).click()
  await page.getByLabel('Nome do favorito').fill('Minha composição')
  await page.getByRole('button', { name: 'Guardar seleção', exact: true }).click()
  await page.getByRole('button', { name: 'Nova página' }).click()
  await page.getByRole('button', { name: 'Minha composição', exact: true }).click()
  await expect(page.locator('.selection')).toHaveCount(2)
})

test('abre o editor com outra aba usando a versão anterior do armazenamento', async ({ context, page }) => {
  await page.route('**/db-fixture', route => route.fulfill({ contentType: 'text/html', body: '<!doctype html>' }))
  await page.goto('/db-fixture')
  await page.evaluate(() => new Promise((resolve, reject) => {
    const request = indexedDB.open('wonderland-creator', 2)
    request.onupgradeneeded = () => {
      request.result.createObjectStore('projects')
      request.result.createObjectStore('index', { keyPath: 'id' })
    }
    request.onsuccess = () => { window.previousConnection = request.result; resolve() }
    request.onerror = () => reject(request.error)
  }))
  const editor = await context.newPage()
  await editor.goto('/#editor')
  await expect(editor.getByText('Salvo no dispositivo')).toBeVisible()
  await editor.getByRole('button', { name: 'Favoritos do estúdio' }).click()
  await editor.getByRole('button', { name: 'Cores', exact: true }).click()
  await editor.getByRole('button', { name: 'Guardar cor atual' }).click()
  await expect(editor.getByRole('button', { name: '#19152c', exact: true })).toBeVisible()
})

test('busca modelos pelo uso, filtra categorias e abre o conjunto pela prévia', async ({ page }) => {
  await page.goto('/')
  await expect(page.getByAltText('Alice', { exact: true })).toBeVisible()
  await expect(page.getByAltText('Tartaruga Haze', { exact: true })).toBeVisible()
  const icon = await page.locator('link[rel="icon"]').getAttribute('href')
  expect((await page.request.get(new URL(icon, page.url()).href)).headers()['content-type']).toContain('image/svg+xml')
  await page.getByRole('button', { name: 'Redes sociais', exact: true }).click()
  const search = page.getByRole('searchbox', { name: 'Buscar modelos' })
  await search.fill('guia passo')
  await expect(page.getByRole('button', { name: /Carrossel de dicas/ })).toBeVisible()
  await expect(page.getByRole('button', { name: /Vitrine de produto/ })).toHaveCount(0)
  await page.getByRole('button', { name: 'Ver páginas', exact: true }).click()
  await page.getByRole('button', { name: 'Dica 2', exact: true }).click()
  await expect(page.locator('canvas[aria-label="Prévia: Dica 2"]')).toBeVisible()
  await page.getByRole('button', { name: 'Usar modelo', exact: true }).click()
  await expect(page.getByRole('button', { name: 'Página 5: Fechamento' })).toBeVisible()
  await expect(page.getByAltText('Tartaruga Haze', { exact: true })).toBeVisible()
})

test('aplica paleta ao carrossel inteiro sem alterar páginas fora do modelo', async ({ page }) => {
  await page.goto('/')
  await page.getByRole('button', { name: /Carrossel de dicas/ }).click()
  await page.getByRole('button', { name: 'Personalizar modelo' }).click()
  await page.getByLabel('Aplicar a todas as páginas do modelo').check()
  await page.getByRole('button', { name: 'Editorial', exact: true }).click()
  await page.getByRole('button', { name: 'Página 5: Fechamento' }).click()
  await page.getByRole('button', { name: 'Camadas', exact: true }).click()
  await expect(page.getByLabel('Cor de fundo', { exact: true })).toHaveValue('#f5eddf')
  await page.getByRole('button', { name: 'Nova página', exact: true }).click()
  await expect(page.getByLabel('Cor de fundo', { exact: true })).toHaveValue('#19152c')
  await page.getByRole('button', { name: 'Página 1: Capa' }).click()
  await expect(page.getByLabel('Cor de fundo', { exact: true })).toHaveValue('#f5eddf')
})

test('preenche a moldura pelo painel do modelo e arrasta mídia para trocar outra', async ({ page }) => {
  await page.goto('/')
  await page.getByRole('button', { name: /Antes e depois/ }).click()
  await page.getByRole('button', { name: 'Personalizar modelo' }).click()
  const choose = page.waitForEvent('filechooser')
  await page.getByRole('button', { name: 'Preencher foto antes', exact: true }).click()
  await (await choose).setFiles(await solidPng(page, 'antes.png', '#ff0000'))
  await expect(page.getByRole('button', { name: 'Trocar foto antes', exact: true })).toBeVisible()
  await page.getByRole('button', { name: 'Mídias', exact: true }).click()
  await page.locator('[data-library-upload]').setInputFiles(await solidPng(page, 'depois.png', '#0000ff'))
  const media = page.locator('.media-card').filter({ hasText: 'depois.png' }).locator('img')
  const target = page.locator('.pointer')
  const bounds = await target.boundingBox()
  await media.dragTo(target, { targetPosition: { x: Math.round(bounds.width * .7), y: Math.round(bounds.height * .64) } })
  const pixel = x => page.locator('.sheet canvas').first().evaluate((canvas, x) =>
    [...canvas.getContext('2d').getImageData(Math.floor(canvas.width * x), Math.floor(canvas.height * .64), 1, 1).data], x)
  await expect.poll(() => pixel(.27)).toEqual([255, 0, 0, 255])
  await expect.poll(() => pixel(.7)).toEqual([0, 0, 255, 255])
})

test('exporta o flyer com dimensões físicas A4 no PDF', async ({ page }) => {
  await page.goto('/')
  await page.getByRole('button', { name: /Flyer de evento/ }).click()
  await expect(page.getByRole('combobox', { name: 'Formato do projeto' })).toHaveValue('a4')
  await page.getByRole('button', { name: 'Exportar', exact: true }).click()
  await page.getByLabel('Arquivo', { exact: true }).selectOption('pdf')
  await page.getByRole('combobox', { name: 'Resolução', exact: true }).selectOption('0.5')
  const download = page.waitForEvent('download')
  await page.getByRole('button', { name: 'Baixar', exact: true }).click()
  const { PDFDocument } = await import('pdf-lib')
  const doc = await PDFDocument.load(await readFile(await (await download).path()))
  const sheet = doc.getPage(0)
  expect(sheet.getWidth() * 25.4 / 72).toBeCloseTo(210, 2)
  expect(sheet.getHeight() * 25.4 / 72).toBeCloseTo(297, 2)
})
