# Playground

Playground is a static browser-game portal. The main application UI, styles, and JavaScript are inline in `index.html`; `games.json` holds the catalog and `games/` contains the local game entry points.

The separate `search.html`, `favorites.html`, `settings.html`, and `play.html` pages are retained as bookmarkable compatibility pages. They use the shared utilities in `assets/js/` and styles in `assets/css/`; the main navigation uses the single-file app.

## Run locally

Serve the repository over HTTP so the browser can fetch the catalog and game files:

```sh
./run-site.sh
```

On Windows, run `run-site.bat`. Then open `http://localhost:8000`. Opening `index.html` directly with `file://` is not supported.

## Main features

- Search, genre filters, random pick, daily pick, recent games, and saved favorites.
- Game cards use upstream artwork when available and unique generated covers when it is missing or unavailable.
- Player routes such as `index.html#play?id=0`, with reload, fullscreen, theater, mute, volume, share, and best-effort screenshot controls.
- Local preferences, license listings, profile name, and JSON save export/import.
- Loading and network recovery views, a 404 mini-game, player diagnostics, and crash recovery.
- Keyboard shortcuts: `M` mute, `T` theater, `~` opens the notes screen, `Escape` closes it, and the Konami sequence toggles the retro effect. `Shift+~` opens diagnostics.

Favorites, preferences, and recent games are stored in this browser. The portal does not include an account backend, cloud saves, a proxy, or a mini-browser.

## Game and browser limitations

The catalog contains 100 local entry points and 9 external embeds. Some entries load game assets from their publishers' servers; a game may be unavailable if its host is offline, blocks embedding, or cannot be reached. The player can offer a listed local alternative and open the publisher's page.
Ruffle-backed games load their SWF by its explicit file URL and display a connection error if the runtime or game file cannot be reached.

Browsers isolate cross-origin iframes. Therefore portal audio controls, automatic pause, screenshots, and diagnostics can only control or inspect compatible same-origin media/canvases. Many game-specific options (key remapping, difficulty, subtitles, graphics, and saves) are stored as preferences but only take effect in games that provide a compatible interface. No third-party game save data is exported.
