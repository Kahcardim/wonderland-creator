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
  await page.locator('input[type=file]').setInputFiles({ name: 'foto.png', mimeType: 'image/png', buffer: Buffer.from(data, 'base64') })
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
