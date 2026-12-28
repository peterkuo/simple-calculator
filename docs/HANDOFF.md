# simple-calculator 接手紀錄

## 2026-12-28 · v003 · Beta 本機修繕

- [核心任務及能力](../tools/test-profile.json)。保留 v002 歷史、雙擊 AC、預設靜音與無科學記號。續算使用精確分數，近似讀數標示 ≈，極小非零量延伸小數。混用滑鼠與鍵盤時 Enter 計算，Tab 導覽則維持原按鈕操作。
- 同一來源的分頁只同步已完成的紙帶，不把另一頁未完成的按鍵接入算式。相同金額可有多筆，最多 60 筆。重開載入最後一次成功儲存的算式。跨頁同時輸入的未完成草稿不提供分頁歷史。AC 復原保留清空後的他頁新增，配額不足時提示尚未保存。
- 指令為 `node tools/prepare-preview.mjs`、`node --test tools/verify.mjs tools/regression.test.mjs`、`node tools/state-test.mjs`、`node ../webapp-kit/tools/test-profile.mjs . --require-confirmed`、`node tools/preview.mjs`。26 項、隨機 300 次、嚴格 lint 與八關煙霧通過。Chrome 桌機及手機模擬各十輪並行、反序、復原、空操作、額度、重載與中文空白路徑單檔。18 組視窗核對輸入及續算，報數 18 組仍待語音包、音量、真實環境實聽。保留 Beta，尚待同版獨立驗收，未發布。
- 領域來源為本案定案。simple-stopwatch 僅參考高齡操作防誤觸，計算與紙帶邏輯沒有共用相依。無登錄反向待辦。歷史 v001 評審不代表本版驗收。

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
- 儲存庫：`https://github.com/peterkuo/simple-calculator`（public，`main` 分支根目錄啟用 GitHub Pages）。
- 正式網址：`https://peterkuo.github.io/simple-calculator/`（GitHub Pages API `status: "built"`、deployment `8855004744` `state: "success"`；本機網路連 `github.io` 逾時故待外部網路實機確認 HTTP 200）。
- 公開目錄投遞箱：`directory-queue.mjs` 已登記待處理（`simple-calculator`、`v001`），待 `webApps` 窗口 `flush` 合併上線。
- Local 測試清單：`@catalog` 鎖於本輪結案時由背景儀表板刷新持有中（待其釋放後補跑 `catalog.mjs --add simple-calculator` 與 `--refresh`）。

## 已測項目與結果
- `node --test tools/verify.mjs`：19/19 全過（含 18 語系、離線單檔一致性、GoatCounter 隱私隔離、計算機精確有理數、紙帶與毀損儲存復原）。
- `node tools/state-test.mjs`：300 次隨機狀態轉移、不變量與 JSON 往返驗證通過。
- `node ../webapp-kit/tools/stability-lint.mjs simple-calculator --strict`：0 error、0 warn。
- `node ../webapp-kit/tools/stability-smoke.mjs simple-calculator`：5/5 gates 通過。
- 無頭 Edge `390×844` 實互動與 `file://offline.html` 檢查：完成 `120 + 85 + 60 = 265`、雙重確認 AC + 復原清除、報數切換、`de` / `ar` RTL 零水平溢位、最小觸控尺寸 `64×86px`、零 console/page 錯誤。

## 已知限制與下一步
- 本機 OAuth 憑證僅具 `repo` 權限、未含 `workflow` scope，為使 `main` 順利推送，首版提交未包含 `.github/workflows/verify.yml`（所有驗證已於本機通過 `verify.mjs`、`state-test.mjs`、`stability-lint.mjs`、`stability-smoke.mjs`；日後若補上 `workflow` scope 可從 `webapp-kit/template` 補回 CI）。
- 目前為 `Beta` 試作版，日後轉正（移除 `Beta` 標記）前須依 `PERSONA-QA.md` 進行 5 角色黑盒假人驗貨並補齊實機測試（iOS Safari / Android Chrome 主畫面安裝與 Web Speech 語音實測）。

- 2026-12-27 (v002): 依 R105/R154 補齊 `[hidden] { display: none !important; }` / `#toast:not(:popover-open):not(.show)` 防護，`stability-lint` 0 錯誤與 `stability-smoke` 8/8 通過。
