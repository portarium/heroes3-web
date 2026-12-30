# VCMI web client

This experimental build targets desktop browsers with WebAssembly threads and IndexedDB. Single player and hotseat use the local server in a worker. The build includes SDL2, Lua, Nullkiller2, BattleAI and the essential VCMI files. It omits the Qt tools, dedicated server, video playback, Discord and MMAI.

## Build and run

Use CMake 3.24 or later, Make, Python 3, Node.js 22.12+ with npm and Emscripten on PATH. Set `EMSCRIPTEN_ROOT` to the directory containing Emscripten's `cmake/Modules/Platform/Emscripten.cmake`. With Homebrew on macOS, run these commands from the repository root.

```sh
export EMSCRIPTEN_ROOT="$(brew --prefix emscripten)/libexec"
make web-serve JOBS=8
```

The launcher is built from [portarium/web-launcher](https://github.com/portarium/web-launcher) at `main` on the first build. To test another checkout, run `npm ci` there and pass `LAUNCHER_DIR=/path/to/web-launcher` to Make.

Use `make web` for compilation alone and `make web-dist` for the site in
`out/dist/web/`. Run `make web-test` with Node.js and `make web-clean` to clear
the browser build and distribution. In CI, a VCMI cache hit skips compilation
and packages the cached engine with the current launcher. Portarium adds
`build.json`, social metadata and the preview during deployment.

The first build downloads source archives and Emscripten ports. Serve the packaged site from `out/dist/web`. For public hosts, use HTTPS with the COOP and COEP headers in `serve.py`. On GitHub Pages, the shared `sw.js` supplies these headers after one reload. Existing installations update through `isolation.js`. The deployment workflow adds the social preview and license to the published files. Keep the same origin between sessions to retain access to saves.

Open <http://127.0.0.1:8080/> and select your Heroes III Complete installation folder with the Data, Maps and Mp3 subfolders. The browser stores a copy of selected files locally. Choose the game resolution and click Play. The launcher remembers the selection. The game starts in the browser tab and scales down to fit the window while preserving its aspect ratio. Use Multiplayer in the game menu to select hotseat players. To change installations, forget the cached files and select another folder. The launcher continues to use the original `vcmi-vanilla` installation database and the separate `/persist` IDBFS mount for VCMI saves and settings. Clearing site data deletes both resources and saves.

Under **Saved games**, use **Export ZIP** to back up all VCMI games, including their scenario folders. **Import** accepts individual `.vsgm1` files or a ZIP from the same VCMI format. Matching paths are replaced after confirmation. Original Heroes III saves (`.GM1`, `.GM2`) are incompatible. **Delete** removes all VCMI saves and leaves the installation and settings intact. **Forget files** removes the installation only. The browser may decline the request for persistent storage, so keep an exported backup.

Use `make web-test` to check the import filter. For a browser smoke test, serve the site, install Chrome, and run `node web/smoke.mjs` with the same `LAUNCHER_DIR`. This test uses synthetic files in a disposable browser profile.

## Install and play offline

Open the launcher in Chrome or Edge and use **Install app** when available, or install from the browser menu. The app opens in a separate window. Let the service worker finish caching the launcher and engine after each deployment before going offline. The service worker caches only launcher and engine files within its own scope. The installed app shares the browser profile's game files and saves.
