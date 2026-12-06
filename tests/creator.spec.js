import { expect, test } from '@playwright/test'
import { readFile } from 'node:fs/promises'
import { unzipSync } from 'fflate'

test('ordena e exporta o carrossel na resolução do projeto', async ({ page }) => {
  await page.goto('/')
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
  await page.goto('/')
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
  await page.goto('/')
  await expect(page.getByRole('button', { name: 'Exportar', exact: true })).toBeVisible()
  await page.getByRole('button', { name: 'Nova página' }).click()
  await expect(page.getByRole('button', { name: 'Página 2: Página 4' })).toHaveAttribute('aria-current', 'page')
  expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBe(390)
})

test('retoca uma área com o carimbo e preserva os pixels da amostra', async ({ page }) => {
  await page.goto('/')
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
  await page.goto('/')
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
