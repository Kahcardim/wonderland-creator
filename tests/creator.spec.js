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
  await page.locator('input[type=file]:not([data-library-upload])').setInputFiles({ name: 'foto.png', mimeType: 'image/png', buffer: Buffer.from(data, 'base64') })
  await expect(page.getByRole('button', { name: 'foto.png', exact: true })).toBeVisible()
  const pixel = () => page.locator('.sheet canvas').first().evaluate(el => el.getContext('2d').getImageData(el.width / 2, el.height / 2, 1, 1).data[3])
  await expect.poll(pixel).toBe(255)
  await page.getByRole('button', { name: 'Borracha' }).click()
  const bounds = await page.locator('.pointer').boundingBox()
  await page.mouse.click(bounds.x + bounds.width / 2, bounds.y + bounds.height / 2)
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
  await page.locator('input[type=file]:not([data-library-upload])').setInputFiles({ name: 'amostra.png', mimeType: 'image/png', buffer: Buffer.from(png, 'base64') })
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
    const request = indexedDB.open('wonderland-creator', 2)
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
