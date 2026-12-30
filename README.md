# heroes3-web

<p align="center">
  <strong><a href="https://portarium.github.io/heroes3-web/">Play in your browser</a></strong> ·
  <a href="web/README.md">Build locally</a> ·
  <a href="https://github.com/vcmi/vcmi">Upstream VCMI</a>
</p>

<p align="center">
  <a href="https://portarium.github.io/heroes3-web/"><img src="assets/social-preview.png" alt="The Dungeon town and recruitment screen in Heroes III beside the Portarium logo." width="800"></a><br>
  <sub>1999 · Turn-based strategy · VCMI · Heroes III Complete folder</sub>
</p>

An unofficial WebAssembly port of [VCMI 1.8.0](https://github.com/vcmi/vcmi/tree/1.8.0), the open-source engine for Heroes of Might and Magic III. Play a solo scenario against the AI or take turns on one computer in hotseat mode.

## Getting started

1. Open the [launcher](https://portarium.github.io/heroes3-web/) in a recent desktop version of Chrome or Edge. The page may reload once to enable WebAssembly threads.
2. Select the installed **Heroes III Complete** folder from your own copy of the game. Choose the folder containing `Data`, `Maps` and `Mp3`. If you have a GOG installer, install or extract it first.
3. Choose a resolution and click **Play**. The game opens in the same tab. The canvas scales down to fit the window.
4. Choose **New Game → Single Scenario** or **New Game → Multiplayer** for hotseat.

The launcher imports selected files locally. The original game data is not part of this repository or the Pages deployment. Saves, settings and imported files stay in browser storage. Use the same browser profile and site to resume. Clearing site data removes saves. A local build and GitHub Pages use separate storage.

## Web build

The browser client uses SDL2, Emscripten workers and IndexedDB. The local game server runs in the browser. This build targets the base game with VCMI's required engine resources. Online multiplayer, third-party add-ons and video playback are outside the scope of this build. Gameplay and AI follow VCMI rules and may differ from the original executable.

See [build instructions](web/README.md) and the [Pages workflow](.github/workflows/pages.yml). The [upstream documentation](docs/Readme.md) covers the native VCMI project.

## Credits and license

This modified version is independent of the VCMI team and the owners of Heroes of Might and Magic III. The engine and web port are distributed under the [GNU GPL version 2 or later](license.txt). The [VCMI assets and their contributors](https://github.com/vcmi/vcmi-assets) are credited under [CC BY-SA 4.0](https://creativecommons.org/licenses/by-sa/4.0/). Original game content belongs to its respective owners.
