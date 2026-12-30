import type { Entries } from '@portarium/web-launcher'

// Access the same IDBFS mount as VCMI while the engine is stopped. Keep
// settings, other VCMI data and the separate installation database intact.
const root = '/persist/.local/share/vcmi/Saves/'
const range = () => IDBKeyRange.bound(root, root + '\uffff', true, true)

function open() {
    return new Promise<IDBDatabase>((resolve, reject) => {
        // Match library_idbfs.js, including the timestamp index used by syncfs.
        const request = indexedDB.open('/persist', 21)
        request.onupgradeneeded = () => {
            const db = request.result
            const store = db.objectStoreNames.contains('FILE_DATA')
                ? request.transaction!.objectStore('FILE_DATA')
                : db.createObjectStore('FILE_DATA')
            if (!store.indexNames.contains('timestamp'))
                store.createIndex('timestamp', 'timestamp')
        }
        request.onsuccess = () => resolve(request.result)
        request.onerror = () => reject(request.error)
    })
}

async function access(mode: IDBTransactionMode, run: (store: IDBObjectStore) => void) {
    const db = await open()
    try {
        await new Promise<void>((resolve, reject) => {
            const tx = db.transaction('FILE_DATA', mode)
            tx.oncomplete = () => resolve()
            tx.onabort = () => reject(tx.error)
            try {
                run(tx.objectStore('FILE_DATA'))
            } catch (error) {
                tx.abort()
                reject(error)
            }
        })
    } finally {
        db.close()
    }
}

export function saveStorage() {
    let latest: number | undefined
    return {
        async load() {
            const files: Entries = Object.create(null)
            latest = undefined
            await access('readonly', store => {
                const request = store.openCursor(range())
                request.onsuccess = () => {
                    const cursor = request.result
                    if (!cursor) return
                    const path = String(cursor.key)
                    const { contents, timestamp } = cursor.value
                    if (contents && /\.vsgm1$/i.test(path)) {
                        // IDBFS can return an Int8Array.
                        files[path.slice(root.length)] = new Uint8Array(contents)
                        latest = Math.max(latest ?? 0, Number(timestamp))
                    }
                    cursor.continue()
                }
            })
            return Object.keys(files).length ? files : undefined
        },
        date: async () => latest,
        async save(value: unknown) {
            const timestamp = new Date()
            await access('readwrite', store => {
                const dirs = new Set<string>()
                for (const [name, contents] of Object.entries(value as Entries)) {
                    if (!/\.vsgm1$/i.test(name) || name.split('/').some(
                        part => !part || part === '.' || part === '..' || part.includes('\\')
                    )) throw Error('Invalid VCMI save path')
                    const path = root + name
                    // A fresh profile may not have started the engine yet.
                    let dir = '/persist'
                    for (const part of path.split('/').slice(2, -1)) {
                        dir += '/' + part
                        dirs.add(dir)
                    }
                    const read = store.get(path)
                    read.onsuccess = () => {
                        const old = read.result?.contents
                        if (old?.length === contents.length &&
                            contents.every((byte, i) => (old[i] & 255) === byte)) return
                        store.put({ timestamp, mode: 0o100644, contents }, path)
                    }
                }
                for (const dir of dirs) {
                    const read = store.getKey(dir)
                    read.onsuccess = () => {
                        if (read.result === undefined)
                            store.add({ timestamp, mode: 0o40755 }, dir)
                    }
                }
            })
        },
        async clear() {
            await access('readwrite', store => {
                const request = store.openCursor(range())
                request.onsuccess = () => {
                    const cursor = request.result
                    if (!cursor) return
                    if (cursor.value.contents && /\.vsgm1$/i.test(String(cursor.key)))
                        cursor.delete()
                    cursor.continue()
                }
            })
        },
    }
}
