import assert from 'node:assert/strict'
import test from 'node:test'
import { resolve } from 'node:path'
import { createRequire } from 'node:module'
import { pathToFileURL } from 'node:url'

// Exercise the same profile that gets bundled into the site.
const root = resolve(process.env.LAUNCHER_DIR || 'out/web-launcher')
const require = createRequire(resolve(root, 'package.json'))
const { createServer } = await import(pathToFileURL(require.resolve('vite')))
const server = await createServer({
    root,
    configFile: false,
    optimizeDeps: { noDiscovery: true },
    server: { middlewareMode: true, ws: false, watch: null },
})
const { portProfile } = await server.ssrLoadModule('/src/ports/index.ts')
test.after(() => server.close())
const { prepare, validate } = portProfile('heroes3-web')
async function selectFiles(files) {
    const entries = await prepare(
        files.map((file) => ({ file, path: file.webkitRelativePath })),
    )
    validate(entries)
    return entries.map(({ path }) => path)
}

function file(path, size = 1) {
    return { webkitRelativePath: 'Heroes III/' + path, size }
}

const base = [file('Data/H3bitmap.lod'), file('DATA/H3SPRITE.LOD')]

test('accepts a Complete installation and skips addons and executables', async () => {
    const files = await selectFiles([
        ...base,
        file('Data/H3ab_bmp.lod'),
        file('Data/Heroes3.snd'),
        file('Maps/Allies/Castle.h3m'),
        file('Mp3/Win Battle.MP3'),
        file('Maps/test.h3c'),
        file('Mods/new/mod.json'),
        file('Heroes3.exe'),
        file('Data/extra.lod'),
        file('Maps/../test.h3m'),
        file('Maps/version.txt'),
    ])
    assert.deepEqual(files, [
        'Data/h3bitmap.lod',
        'Data/h3sprite.lod',
        'Data/h3ab_bmp.lod',
        'Data/heroes3.snd',
        'Maps/Allies/Castle.h3m',
        'Mp3/win battle.mp3',
        'Maps/test.h3c',
    ])
})

test('requires both nonempty base archives', async () => {
    await assert.rejects(selectFiles([base[0], file('Data/h3sprite.lod', 0)]))
    await assert.rejects(selectFiles([base[1]]))
})
