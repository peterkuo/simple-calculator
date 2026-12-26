# simple-calculator 專案規則

此為獨立的 GitHub Pages Web App。先讀相鄰的 `../webapp-kit/AGENTS.md` 及其共用章節。無法存取時，讀 [完整規則快照](docs/WEBAPP-RULES.md)。本專案的具體例外優先。用繁體中文（台灣）溝通。

- 每次施工先查共用規範更新與本專案的 `README.md`、`docs/HANDOFF.md`、`docs/KNOWLEDGE.md`（先讀第一、二層且不擅改真人原話與憲法）、`docs/RIGHTS.md` 和 Git 工作區。
- 修改後執行 `node tools/offline.mjs`、`node --test tools/verify.mjs`、`node tools/state-test.mjs` 及共用庫 `stability-lint.mjs` / `stability-smoke.mjs`，確認離線檔與來源同步。
- 收到明確存檔與發布授權後，依共用流程在乾淨 `main` 使用 `node tools/publish.mjs`（或多站並行時推 `main` 後入 `directory-queue.mjs`）並核對正式站與清單。

## 本專案特有需求（買菜紙帶大字計算機）

- 定位為高齡買菜／對帳專版（對齊 `simple-stopwatch` 的結構性防呆精神），目前為 `v001 · Beta`（頁首顯示低調的 `v001 · Beta` 與純文字不可點擊的 `by TaiOne`）。
- 徹底減法：只保留超大等寬 `0–9`、`.`、`+ − × ÷`、`=`、醒目「退回一字」以及置於安全位置的雙重防誤清 `AC 全部重來`＋「復原清除」。
- 上方保留可捲動等寬紙帶明細（例如 `120 + 85 + 60 = 265`），並提供不強迫、可靜音／開啟的 Web Speech Synthesis 語音報數（支援瀏覽器降級靜默不報錯）。
- 100% 純靜態、零外部 CDN、支援 `file://` 離線單檔 `offline.html`。
- 公開儲存庫為 `peterkuo/simple-calculator`，以 `main` 根目錄發布至 `https://peterkuo.github.io/simple-calculator/`。
