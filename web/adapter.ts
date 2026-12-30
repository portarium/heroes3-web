import { saveStorage } from './saves'
import {
    language,
    mount,
    portProfile,
    stageFiles,
    type Selection,
    type Session,
    type Running,
} from '@portarium/web-launcher'
import metadata from './portarium.json'
import cover from './heroes3.webp'

declare const PORT_BUILD: { engine: string; source: string; version: string }

const profile = portProfile('heroes3-web', language)
const settings = 'portarium:options:' + profile.id
const resolution = localStorage.getItem('vcmi-resolution')
if (resolution && !localStorage.getItem(settings))
    localStorage.setItem(settings, JSON.stringify({ resolution }))

// Keep the original database and Map format. A Complete installation can be
// hundreds of MB, so upgrading the UI shouldn't require a second copy.
function installation() {
    const db = new Promise<IDBDatabase>((resolve, reject) => {
        const request = indexedDB.open('vcmi-vanilla', 1)
        request.onupgradeneeded = () =>
            request.result.createObjectStore('installation')
        request.onsuccess = () => resolve(request.result)
        request.onerror = () => reject(request.error)
    })
    async function transact(files?: Selection | null) {
        const connection = await db
        return new Promise<Selection>((resolve, reject) => {
            const tx = connection.transaction(
                'installation',
                files === undefined ? 'readonly' : 'readwrite',
            )
            const store = tx.objectStore('installation')
            const read = files === undefined ? store.get('files') : undefined
            if (files === null) store.delete('files')
            else if (files)
                store.put(
                    new Map(files.map(({ path, file }) => [path, file])),
                    'files',
                )
            tx.oncomplete = () => {
                const entries: Map<string, File> = read?.result ?? new Map()
                resolve(Array.from(entries, ([path, file]) => ({ path, file })))
            }
            tx.onabort = () => reject(tx.error)
        })
    }
    return {
        ...saveStorage(),
        restore: () => transact(),
        async remember(files: Selection) {
            await navigator.storage?.persist?.().catch(() => false)
            await transact(files)
        },
        async forget() {
            await transact(null)
        },
    }
}

interface Client {
    FS: Parameters<typeof stageFiles>[0] & {
        mount(backend: unknown, options: object, path: string): void
        syncfs(populate: boolean, callback: (error?: unknown) => void): void
    }
    ENV: Record<string, string>
    IDBFS: unknown
    addRunDependency(name: string): void
    removeRunDependency(name: string): void
}

function start(session: Session): Promise<Running> {
    const {
        canvas,
        files,
        progress,
        resolution: [w, h],
        log,
    } = session
    canvas.width = Math.max(800, w)
    canvas.height = Math.max(600, h)
    const engine = new URL(PORT_BUILD.engine, document.baseURI)
    return new Promise((resolve, reject) => {
        let queue = Promise.resolve()
        const sync = (client: Client, populate: boolean) =>
            new Promise<void>((done, fail) =>
                client.FS.syncfs(populate, (error) =>
                    error ? fail(error) : done(),
                ),
            )
        async function prepare(client: Client) {
            const { FS, ENV } = client
            FS.mkdirTree('/persist')
            FS.mount(client.IDBFS, { autoPersist: true }, '/persist')
            ENV.HOME = '/persist'
            ENV.XDG_CACHE_HOME = '/tmp'
            // Pthreads leave the SDL2 EGL context on the browser thread.
            ENV.SDL_RENDER_DRIVER = 'software'
            ENV.SDL_FRAMEBUFFER_ACCELERATION = '0'
            await sync(client, true)
            await stageFiles(FS, '/', files, progress)
        }
        // PROXY_TO_PTHREAD loads the same classic script in the worker.
        // The data package also needs the engine URL as its base.
        Object.assign(window, {
            Module: {
                canvas,
                arguments: ['--nointro'],
                locateFile: (name: string) => new URL(name, engine).href,
                print: log,
                printErr: log,
                preRun: [
                    (client: Client) => {
                        client.addRunDependency('installation')
                        prepare(client)
                            .then(() =>
                                client.removeRunDependency('installation'),
                            )
                            .catch(reject)
                    },
                ],
                onRuntimeInitialized(this: Client) {
                    resolve({
                        flush: () =>
                            (queue = queue
                                .catch(() => {})
                                .then(() => sync(this, false))),
                        stop: () => location.reload(),
                    })
                },
                returnToLauncher: () => session.exit(),
                onAbort(error: unknown) {
                    reject(error)
                    log(String(error))
                    session.status(
                        language === 'ru'
                            ? 'Ошибка VCMI'
                            : 'VCMI stopped unexpectedly',
                    )
                },
            },
        })
        const script = document.createElement('script')
        script.src = engine.href
        script.onerror = reject
        document.body.append(script)
    })
}

mount(document.querySelector('#app')!, {
    ...profile,
    storage: installation,
    rememberOnImport: true,
    worker: './sw.js',
    metadata: {
        ...metadata,
        source: PORT_BUILD.source,
        version: PORT_BUILD.version,
        game_files: 'Heroes III Complete folder with Data, Maps and Mp3',
        ...(language === 'ru' && {
            description:
                'Одиночная игра и хотсит в браузере на движке VCMI.',
            game_files: 'Папка Heroes III Complete с Data, Maps и Mp3',
            genre: 'Пошаговая стратегия',
        }),
    },
    artwork: cover,
    start,
})
