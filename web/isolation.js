// Existing installations check this URL for updates even while serving the
// previous launcher from cache. Hand them over to the shared Pages worker.
// prepare-pages.py appends the final HTML revision to this identifier.
const build = 'portarium';
importScripts('./sw.js?build=' + build)
self.addEventListener('activate', (event) => {
    const prefix = 'heroes3-web:' + self.registration.scope + ':'
    event.waitUntil(
        caches
            .keys()
            .then((keys) =>
                Promise.all(
                    keys
                        .filter((key) => key.startsWith(prefix))
                        .map((key) => caches.delete(key)),
                ),
            ),
    )
})
