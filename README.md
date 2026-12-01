# Obsidian in Codex

Keep the Codex conversation on the left and read linked Markdown notes on the right. A small launcher starts [Markport](https://github.com/MusiCode1/markport) on your computer and gives you a URL for the Codex in-app browser. Obsidian renders the headings, tables, callouts, and wikilinks. Its Quick switcher lets you jump to another note by name.

## Try the demo

On macOS or Linux, install Node.js 22.13 or newer, npm, Git, and unzip. The first launch needs internet access to fetch the pinned runtime and Obsidian's renderer.

```sh
git clone https://github.com/paipeline/obsidian-in-codex.git
cd obsidian-in-codex
node start.mjs
```

Open the URL printed in your terminal in the **browser pane of a Codex desktop chat**. The default is [the local reader](http://127.0.0.1:32187/). You can also ask Codex in the cloned project:

> Start the demo and open its local URL in the right-hand browser pane.

The three original, fictional notes make a short recording sequence. Open **雨后的站台** (the platform after rain), follow **选片记录** (the photo selection), then use the **Quick switcher** to find **雨后的站台** again. The chat stays visible throughout.

## Read your own notes

```sh
node start.mjs --vault "/path/to/your/vault"
node start.mjs --vault "/path/to/your/vault" --note "Research/Field notes.md" --port 32188
```

Each launch copies Markdown, Bases, Canvas files, common images, and PDFs into a fresh temporary vault. The source folder stays untouched. Hidden folders, symlinks, community plugins, and personal appearance settings are skipped. The reader starts in reading view with Obsidian's default styling. Changes made in the pane belong to the temporary copy. Stop with **Ctrl-C** and relaunch to pick up source changes. The session folder is removed on normal shutdown.

## How it works

The launcher caches a [pinned Markport revision](https://github.com/MusiCode1/markport/tree/e321e7c6b7d693a4c56ae9cf2054cf8e61188988) under `$XDG_CACHE_HOME/obsidian-in-codex` (default `~/.cache/obsidian-in-codex`). Markport's installer downloads Obsidian 1.12.7 from the official release on first use. The reader binds to `127.0.0.1`. Its Node process can read its runtime and session copy, and write into the session directory. The Codex browser opens the same URL you could open in a regular browser.

## 中文快速上手

运行上面的三行命令，在 Codex 聊天里说「把本地阅读页打开到右侧」。从《雨后的站台》点进《选片记录》，再用左边的「打开快速切换」输入笔记名，就能回到刚才那一页。录演示可以直接用这三篇虚构笔记。要读自己的库，加上 `--vault` 指定文件夹，每次启动会读取一份新的副本。

## Verification

Run `node --test` to exercise a Unicode note path, the temporary copy, file-change notifications, and session cleanup. The browser demo was also tested in the Codex desktop app on macOS.

## Credits and license

The launcher and demo notes are released under [GPL-3.0-only](LICENSE). Markport provides the browser adaptation and has its [own GPL license](https://github.com/MusiCode1/markport/blob/main/LICENSE). Obsidian and Codex are separate products of their respective owners. Obsidian's proprietary renderer is downloaded locally and is governed by [Obsidian's terms](https://obsidian.md/terms). This is an independent community project.
