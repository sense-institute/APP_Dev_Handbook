# APP Development Handbook · App 多仓库协作开发手册

Author: Sense Institute · © 2026 Sense Institute

A bilingual (English / 中文) handbook for building one app with a main repo and several team repos: repo structure, the `_shared/` folder, the data layer, project rules, workflows and monitoring. It is a general template; Growplora is the worked example.

一份中英双语的手册，说明一个 App 如何由一个主仓库和多个团队仓库协作开发：仓库结构、共享文件夹、数据层、项目规则、工作流程与监控。它是通用模板，以 Growplora 为例检验。

## Files

| Path | What it holds |
| --- | --- |
| `index.html` | The page shell |
| `assets/content.js` | All text, in English and Chinese, plus the folder trees |
| `assets/map.js` | The single page: which group each part of main belongs to, and which explanation goes with each file |
| `assets/app.js` | Rendering, the cover structure map, the interactive figures and the anatomy (exploded-view) figures, the language switch |
| `assets/style.css` | Dark plate style |
| `.nojekyll` | Tells GitHub Pages to serve the files as they are |

No build step and no dependencies. Open `index.html` in a browser to read it locally.

The site is one page: the full folder tree of the main repo on the right, and an explanation panel on the left. Point at any line to see what it is, who looks after it and where it comes from; click to pin it. Rules, the daily route, data rules and the other guidance appear next to the file they belong to (for example `RULES.md`, `deploy-prod.yml`, `tables.md`). The groups and the extra explanations are set in `assets/map.js`.

To change any text, edit `assets/content.js`: every string is written as `L("English", "中文")`.

Language: English by default. The EN / 中文 switch is in the top right; `?lang=zh` opens the Chinese version directly.

## Publish on GitHub Pages

1. Push these files to the `main` branch of `sense-institute/APP_Dev_Handbook`.
2. On GitHub, open **Settings → Pages**.
3. Under **Build and deployment**, set **Source** to *Deploy from a branch*, branch `main`, folder `/ (root)`, and save.
4. After a minute the site is live at `https://sense-institute.github.io/APP_Dev_Handbook/`.

GitHub Pages on a private repo needs a paid GitHub plan; on a public repo it is free.
