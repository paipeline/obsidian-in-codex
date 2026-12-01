# Opening the reader in Codex

When the user asks to try the demo, run `node start.mjs` from this checkout in a long-lived terminal. Once it prints the URL, open that exact URL in the current chat's right-hand in-app browser pane. Leave the service running while the user is reading. If the port is occupied, pass a different `--port` and use the new URL.

For a user's own notes, pass their chosen directory with `--vault` and optionally a vault-relative Markdown path with `--note`. The built-in demo is suitable for public screenshots and recordings.
