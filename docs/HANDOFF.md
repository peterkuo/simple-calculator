# simple-calculator 接手紀錄

## 目標與使用情境
- **目標**：高齡長輩買菜／對帳專用的紙帶大字計算機（`v001 · Beta`），延續 `simple-stopwatch` 的零誤觸防呆哲學與 `TASTE.md` 無印良品日用品美學。
- **適用裝置**：全裝置（優先驗收手機直向 `390×844` 單手握持與大字可讀性；桌面與橫向採左紙帶／右鍵盤並排不溢位）。

## 檔案分工、資料保存、版本與快取機制
- 核心檔案：`index.html`、`style.css`、`app.js`、`locales.js`（18 語系）、`site.js`、`download.js`、`versions.js`、`sw.js`、`version.js`（`const RELEASE = 'v001';`，頁首顯示 `v001 · Beta`）。
- 狀態與偏好保存（全包 `try/catch`、帶 `schemaVersion: 1`）：
  - `simpleCalculator.state.v1`：目前算式 tokens 與最近 60 筆紙帶紀錄。
  - `simpleCalculator.language`：手動語言偏好。
  - `simpleCalculator.voice`：報數開關（預設靜音）。
- 歷史版本：`history/index.json` 為首發空陣列 `[]`。

## 單檔離線版與驗收
- 由 `node tools/offline.mjs` 產生 `offline.html`，內嵌 `version.js`、`locales.js`、`app.js` 與 `style.css`、`LICENSE`，保留 `#feedback` 與 `#moreApps` 並完全離線可執行（`file://`）。
- 圖示由 `node tools/icons.mjs` 產生 `icons/app-180.png`、`app-192.png`、`app-512.png`。

## 預覽、測試與發布指令
- `node tools/icons.mjs`
- `node tools/offline.mjs`
- `node --test tools/verify.mjs`
- `node tools/state-test.mjs`
- `node C:\projects\webApp\webapp-kit\tools\stability-lint.mjs simple-calculator`
- `node C:\projects\webApp\webapp-kit\tools\stability-smoke.mjs simple-calculator`

## GitHub 與清單狀態
- 待建倉發布與投遞更新（本輪完成後會同步更新此節）。

## 已知限制與下一步
- 本機 OAuth 憑證僅具 `repo` 權限、未含 `workflow` scope，為使 `main` 順利推送，首版提交未包含 `.github/workflows/verify.yml`（所有驗證已於本機通過 `verify.mjs`、`state-test.mjs`、`stability-lint.mjs`、`stability-smoke.mjs`；日後若補上 `workflow` scope 可從 `webapp-kit/template` 補回 CI）。
- 目前為 `Beta` 試作版，日後轉正（移除 `Beta` 標記）前須依 `PERSONA-QA.md` 進行 5 角色黑盒假人驗貨並補齊實機測試（iOS Safari / Android Chrome 主畫面安裝與 Web Speech 語音實測）。
