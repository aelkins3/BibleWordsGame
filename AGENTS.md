# AGENTS.md

## Cursor Cloud specific instructions

Bible Words is a **dependency-free static web game** (vanilla HTML/CSS/JS, HTML5
canvas). There is no package manager, build step, lint config, or automated test
suite. The whole app is `index.html`, `styles.css`, and `src/game.js`.

### Run it (development)

Serve the repo root with any static file server, then open the page in a browser:

```bash
python3 -m http.server 8080
# visit http://localhost:8080/
```

`python3` is preinstalled, so no setup/update step is required. (`index.html` can
also be opened directly as a `file://` URL, but serving over HTTP matches how it
is normally played and avoids browser path quirks.)

### Notes / gotchas

- There are **no dependencies to install** — the update/startup script is a no-op.
  Do not add a `package.json`/build tooling unless the project intentionally
  adopts a toolchain.
- There is **no lint or test command**. "Verifying" a change means loading the
  page and playing it (start the game, move Jesus around the globe with the
  arrow keys / on-screen `<` `>` buttons, send a word with Space / the "Send
  word" button, and confirm Score and the `Reached x/6` counter update).
- The static server does **not** hot-reload; refresh the browser after editing
  files.
