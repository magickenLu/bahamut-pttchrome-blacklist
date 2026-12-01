# 巴哈姆特 BBS 指定 ID 遮罩（PttChrome 版）

透過 Tampermonkey 在 PttChrome 的巴哈姆特 BBS 網頁遮罩指定使用者的發文、ID、標題及引述，不刪除文章或改變終端排列。這是獨立的使用者腳本，並非 PttChrome 官方功能。

**目前版本：1.0.2（2026-12-01）**（發布者署名與文件更新；MIT 授權及程式功能不變）。Chrome + Tampermonkey 的實際使用者回報為大致正常，並非所有情境皆已驗收。

## 來源與致謝

本專案引用自巴哈姆特 BBS Chat 板 **maply73（落葉）** 的 Term 版「巴哈姆特 BBS 指定 ID 遮罩」v1.1.1。原作者於 2026-12-01 發表〈叫ai生出來的洽特黑名單功能(term版適用)〉；本專案發布者已取得原作者授權，允許第三方修改、重新散布及商業使用，並依其要求註明來源。PttChrome 版由發布者透過 ChatGPT 協助，依原版功能及 PttChrome 網頁架構重新實作。

- 原版適用：https://term.gamer.com.tw/ （本專案不包含原版完整原始碼）。
- PttChrome 原始碼：https://github.com/iamchucky/PttChrome
- 本專案不代表原作者、PttChrome 或巴哈姆特官方背書。

## 授權（MIT License）

本專案的 PttChrome 移植版及其說明文件採用 [MIT License](LICENSE)，Copyright (c) 2026 magickenLu。允許私人及商業使用、複製、修改、合併、公開、散布、再授權及銷售，須保留 MIT 版權與授權聲明，並依原作者授權保留 maply73（落葉）Term 版來源署名。軟體按現狀提供，不附保證。

此授權僅適用於本專案所發布的內容，不宣告未收錄的原 Term 版或 PttChrome 本體改採 MIT 授權。兩份獨立安裝腳本均附完整 MIT 聲明及來源署名。

## 適用範圍

- 網頁：[PttChrome 巴哈姆特 BBS](https://iamchucky.github.io/PttChrome/?site=bbs.gamer.com.tw)
- Chrome + [Tampermonkey（竄改猴）](https://www.tampermonkey.net/)。其他瀏覽器、腳本管理器與 PttChrome 版本未全面驗證。
- 不支援原作者的 Term 網頁版、PTT 本站或 `chrome-extension://` 形式的 PttChrome 頁面；腳本會檢查 `site=bbs.gamer.com.tw`。
- 不需要 Node.js、外部程式庫、API 金鑰或修改 PttChrome 本體。

## 功能

- 文章列表：遮罩指定作者 ID 與標題，保留編號、日期、游標位置。
- 文章：遮罩作者 ID、暱稱、標題及其內文，包括可辨識的 ANSI 彩色簽名檔。
- 引述：依 `※ 引述《ID ...》` 與 `>` 層級分別辨識作者，盡量保留未列入黑名單者的文字。
- 跨頁：依文章標頭、頁碼、已讀畫面重疊行及操作提示追蹤作者；未能可靠判定的引述不強制遮罩。
- 圖片：對辨識到的遮罩連結攔截 hover 預覽，並隱藏部分列內媒體。不是網路請求封鎖器。
- 右上角「遮罩：開／關」與「名單」；設定保存在腳本管理器，ID 不分大小寫。

## 安裝（Chrome）

1. 從 [Tampermonkey 官網](https://www.tampermonkey.net/) 前往 Chrome 線上應用程式商店安裝正式擴充功能。
2. 在 `chrome://extensions/` 找到 **Tampermonkey（不是 PttChrome）** → 詳細資料；如果顯示「允許使用者指令碼」（Allow User Scripts），開啟它。舊版 Chrome 的要求可能不同，依 Tampermonkey 當前提示處理。
3. 開啟 [bbschatblacklist-pttchrome.txt](bbschatblacklist-pttchrome.txt)，按 GitHub 的 Raw 或下載原始檔，用記事本開啟；複製**全部內容**。也可使用 [bbschatblacklist-pttchrome.user.js](bbschatblacklist-pttchrome.user.js)，兩份內容相同。
4. 點擊 Chrome 工具列 Tampermonkey 圖示 → 新增腳本（Create a new script）。點進編輯器，`Ctrl+A`、`Ctrl+V` 取代預設內容，`Ctrl+S` 儲存。
5. 到 Tampermonkey 控制台確認「巴哈姆特 BBS 指定 ID 遮罩（PttChrome 版）」已啟用。
6. 開啟或重新整理上述 PttChrome 巴哈姆特 BBS 網頁。重新整理可能中斷目前的 BBS 連線，請先完成編輯或發文。
7. 確認右上角出現「遮罩：開」與「名單」。

若 Raw 的 `.user.js` 連結直接觸發 Tampermonkey 安裝畫面，也可檢閱程式碼後按安裝；若沒有，使用上述手動方式。

## 使用方式

點「名單」，每行輸入一個 ID，或使用空格、半形／全形逗號、頓號分隔。例如（僅虛構示例）：

```text
example123
sample_user
```

點「儲存」後立即重新套用遮罩；刪除 ID 後儲存可解除其遮罩。「遮罩：開」點一下即關閉，再點一下恢復；切換不會清除名單。設定通常在同一瀏覽器設定檔及同一腳本身份下跨重載保留；並非跨裝置同步保證。

初次測試建議關閉 PttChrome 自己的黑名單，避免兩套規則同時作用。Term 版與本版名單各自獨立。

## 注意事項與隱私

- 本工具只是視覺遮罩：原始文字仍存在於 DOM，並可能透過複製、搜尋、開發者工具或其他方式讀取。不是刪文、伺服器封鎖或安全性隔離。
- 腳本只宣告 `GM.getValue`、`GM.setValue`，不使用外部依賴，原始碼未見主動外傳名單或讀取帳密的程式。這不等於全面資安稽核；瀏覽器擴充功能及 PttChrome 本體有各自的權限與行為。
- 圖片預覽隱藏不保證既有圖片請求被取消；不要用於防追蹤或防惡意連結。
- BBS 格式變化、跳到未讀頁、快速換文、重複行或特殊引述都可能漏遮或誤遮；Origin／發信站等結尾行及 `--` 分隔線刻意保留。
- 易讀模式、其他終端尺寸、其他瀏覽器、非 Chat 板格式及所有跳頁情境尚未全面實測。
- 本專案不包含真實黑名單、帳密、Cookie、IP、登入截圖或私人操作資料。

## 排除問題

| 現象 | 建議檢查 |
|---|---|
| 沒有右上角按鈕 | 網址及 `site` 參數、腳本是否啟用、Tampermonkey 使用者指令碼權限；儲存後重載 |
| 名單有效但文章不遮罩 | 遮罩開關、ID 拼寫、是否使用不同閱讀模式；先從列表進入文章首頁 |
| 內文翻頁後漏遮／誤遮 | 記錄從哪一頁、按哪個鍵到哪一頁；回列表再進入首頁測試 |
| 圖片仍跳出預覽 | 記錄連結所在列、遮罩狀態、滑鼠操作；不要分享私人網址 |
| 遮罩位置異常 | 記錄瀏覽器縮放、字型、視窗大小，重整或調整視窗驗證 |

停用方式：在 Tampermonkey 控制台關閉或移除本腳本，完成手上 BBS 操作後重整網頁。更新時保留腳本 `@name` 與 `@namespace`，並先備份名單，避免重複安裝或遺失設定。

## 開發、移植及 AI／LLM 使用

先閱讀 [AGENTS.md](AGENTS.md)，再查看 [完整原始碼](bbschatblacklist-pttchrome.user.js)。其中說明解析、遮罩、跨頁狀態、事件處理、測試案例與移植限制，可交給其他 LLM 理解或協助維護。[CHANGELOG.md](CHANGELOG.md) 紀錄版本狀態。

可使用以下提示詞：

> 讀取此 repository 的 README.md、AGENTS.md、CHANGELOG.md 和 bbschatblacklist-pttchrome.user.js。先解釋實際程式如何運作，列出與目標 BBS 介面的差異及待查證事項，再提出最小改動方案。保留作者署名及既有功能，不要將未測試的能力宣稱為已完成。

回報問題時可在 GitHub Issues（若開放）提供版本、瀏覽器、重現步驟、預期／實際結果，以及去識別化截圖。不要公開他人的 IP、個資、私人連結、完整黑名單或憑證。
