// A disposable profile with small dummy archives exercises legacy storage and
// service worker isolation without launching VCMI or needing original game data.
import { createRequire } from 'node:module'
import { readFile } from 'node:fs/promises'
import { resolve } from 'node:path'

const require = createRequire(
    resolve(process.env.LAUNCHER_DIR || 'out/web-launcher', 'package.json'),
)
const { chromium, expect } = require('@playwright/test')
const { unzipSync, zipSync } = require('fflate')
const browser = await chromium.launch({ channel: 'chrome' })
try {
    const page = await browser.newPage({
        locale: 'en-US',
        viewport: { width: 1280, height: 800 },
    })
    const errors = []
    page.on('pageerror', (error) => errors.push(error.message))
    page.on('dialog', (dialog) => dialog.accept())
    // Hold the first worker install to simulate a slow VCMI download on Pages.
    await page.addInitScript(() => {
        if (crossOriginIsolated || navigator.serviceWorker.controller) return
        const sw = navigator.serviceWorker
        const register = sw.register.bind(sw)
        const gate = new Promise(resolve => { window.resumeInstall = resolve })
        sw.register = async (...args) => {
            await gate
            return register(...args)
        }
    })
    await page.goto(process.env.SITE || 'http://127.0.0.1:8080/')
    await expect(page.locator('#play')).toBeVisible({ timeout: 15000 })
    const art = page.locator('img#art')
    await expect(art).toHaveJSProperty('naturalWidth', 960)
    await expect(art).toHaveCSS('image-rendering', 'auto')
    if (await page.evaluate(() => !!window.resumeInstall)) {
        await expect(page.locator('#preparing')).toBeVisible()
        await page.click('#options summary')
        await expect(page.getByLabel('Resolution')).toBeVisible()
        await page.evaluate(() => window.resumeInstall())
    }
    await page.waitForFunction(
        () => crossOriginIsolated && !!navigator.serviceWorker.controller,
        null,
        { timeout: 90000 },
    )
    await expect(page).toHaveTitle('Heroes of Might and Magic III — Portarium')
    await expect(page.locator('#play')).toBeDisabled()
    await page.evaluate(async () => {
        localStorage.setItem('vcmi-resolution', '1024x768')
        const files = new Map(
            ['h3bitmap.lod', 'h3sprite.lod'].map((name) => [
                'Data/' + name,
                new File(['test'], name),
            ]),
        )
        await new Promise((resolve, reject) => {
            const open = indexedDB.open('vcmi-vanilla', 1)
            open.onerror = () => reject(open.error)
            open.onsuccess = () => {
                const tx = open.result.transaction('installation', 'readwrite')
                tx.objectStore('installation').put(files, 'files')
                tx.onabort = () => reject(tx.error)
                tx.oncomplete = resolve
            }
        })
    })
    await page.context().setOffline(true)
    await page.reload()
    await expect(page.locator('#play')).toBeEnabled()
    await page.click('#options summary')
    await expect(page.getByLabel('Resolution')).toHaveValue('1024x768')
    await page.click('#saves summary')
    const saved = page.locator('#saved')
    const backup = page.locator('#backup')
    await expect(page.locator('#export')).toBeDisabled()
    // Container fixtures exercise the launcher without using game data.
    const save = Buffer.from('VCMI\x01\0\0\0' +
        ['META', 'HEAD', 'GAME', 'RPLY'].map(
            id => id + '\x01\0\0\0\x01\0\0\0x'
        ).join(''))
    const name = 'Castle/Day 1.vsgm1'
    await backup.setInputFiles({
        name: 'saves.zip', mimeType: 'application/zip',
        buffer: Buffer.from(zipSync({ ['Saves/' + name]: save, 'settings.json': save })),
    })
    await expect(saved).toContainText('Castle/Day 1')
    await backup.setInputFiles({
        name: 'bad.vsgm1', mimeType: 'application/octet-stream', buffer: save.subarray(0, 8),
    })
    await expect(page.locator('#error')).toContainText('Invalid')
    await expect(saved).toContainText('Castle/Day 1')
    const [download] = await Promise.all([
        page.waitForEvent('download'), page.click('#export'),
    ])
    const contents = unzipSync(await readFile(await download.path()))
    expect(Object.keys(contents)).toEqual([name])
    expect(Buffer.from(contents[name])).toEqual(save)
    await page.click('#erase')
    await expect(page.locator('#export')).toBeDisabled()
    await expect(page.locator('#play')).toBeEnabled()
    await backup.setInputFiles({
        name: 'Day 2.vsgm1', mimeType: 'application/octet-stream', buffer: save,
    })
    await expect(saved).toContainText('Day 2')
    await page.click('#clear')
    await expect(page.locator('#clear')).toBeHidden()
    await page.reload()
    await expect(page.locator('#home')).toHaveJSProperty('inert', false)
    await expect(page.locator('#play')).toBeDisabled()
    await page.click('#saves summary')
    await expect(saved).toContainText('Day 2')
    await expect(saved).not.toContainText('Day 1')
    expect(errors).toEqual([])
    console.log(
        'Isolation, offline reload, legacy installation, resolution, VCMI saves and forget passed',
    )
} finally {
    await browser.close()
}
