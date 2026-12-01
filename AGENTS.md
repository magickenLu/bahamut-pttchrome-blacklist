# 維護、技術架構與 LLM 移植指南

本文件描述 v1.0.2 的實際程式（執行邏輯與 v1.0.0 相同），並提供未來修改時的約束與測試案例。先讀 README.md 的來源、授權範圍、適用環境及已知限制。

## 檔案及維護規則

- `bbschatblacklist-pttchrome.user.js` 是唯一主要程式；`.txt` 是逐位元相同的手動安裝副本。修改前者後同步後者。
- 不改動 PttChrome 本體。不要為了移植而引入套件、API、後端、遙測或其他額外權限。
- 本 PttChrome 移植版採 MIT License，依 [LICENSE](LICENSE) 允許第三方及 LLM 協助使用、修改、移植、重新散布及商業使用。保留 MIT 版權與授權聲明，以及原作者 maply73（落葉）Term 1.1.1 的署名及來源。不得將未收錄的原 Term 版或 PttChrome 本體宣告為本專案的 MIT 授權內容。獨立散布腳本時保留內嵌完整 MIT 聲明。
- 保留 `@name`、`@namespace` 及儲存鍵，除非有明確遷移計畫。功能變更應更新 `@version`、CHANGELOG、相關說明及測試紀錄。不要把所有文字換成不同格式或順便重構。

## 執行流程

1. Tampermonkey `@match` 為 `https://iamchucky.github.io/PttChrome/*`；IIFE 入口再以 URLSearchParams 驗證 `site` 小寫值為 `bbs.gamer.com.tw`，否則直接 return。`@run-at document-idle`、`@noframes`。
2. `GM.getValue` 讀 `blockedIds`（預設空陣列）及 `maskEnabled`（預設 true）。ID 依 `/^[a-z0-9_][a-z0-9_-]*$/i` 驗證、去重、小寫化。
3. `refresh()` 取得可見 `#mainContainer` 的 `span[type="bbsrow"][srow]`，擷取 `textContent`，將 NBSP 換為 ASCII 空格。`screenKey` 變化才重新執行 `analyze()`，每次刷新仍重建視覺遮罩。
4. `analyze()` 產生 `{i, owner, from, to}` 陣列，`from`/`to` 是 JS UTF-16 文字索引，不是終端欄數。
5. `ranges()` 以 TreeWalker 走訪列內文字節點，將索引轉為 DOM Range；`getClientRects()` 與列的外框用於繪製不透明深灰色矩形。
6. `MutationObserver` 偵測 `#BBSWindow` 相關內容變化，配合 resize、scroll、font ready 及 requestAnimationFrame 排程刷新。

## 關鍵邏輯

| 區段 | 作用與注意 |
|---|---|
| `LIST`, `listEntry()` | 列表標頭及編號、日期、作者欄辨識；保留作者前的編號／游標／日期，勿假設其他 BBS 欄寬相同 |
| `AUTHOR`, `TITLE`, `DATE`, `headerOf()` | 前四列找相鄰作者／標題／時間；辨識看板欄位並盡量保留；用前三列建立文章 identity |
| `STATUS` | 辨識 `瀏覽 P.1(41%)`、`文章選讀` 等狀態列，不將其遮罩 |
| `CITE` 與 `authors` | 計數行首 `>`／`＞`，引述標記將作者存到下一層；行歸屬以當前深度處理，遇到較淺層級縮短堆疊 |
| `article.screens` | 記錄各已讀畫面的 `body`, `before`, `initial`, `page`，上限 64 筆；比對非空連續重疊行復原上下文，無可靠重疊時可能僅能辨識本文作者 |
| `selected`, `navHint` | 列表所選作者及鍵盤／滾輪導航提示；只是輔助判定，不能證明任意跳頁仍屬同一文章 |
| `#bhpc-mask-layer` | fixed、pointer-events:none、z-index:1，覆蓋原文字而非刪除；矩形垂直覆蓋列高，橫向依文字範圍 |
| `maskedLinks`, `previewHide()` | 記錄遮罩範圍的 anchor，捕獲 mouseover 並停止傳播；以 `data-bhpc-hide` 隱藏 `#picPreview`、`#picLoading`；不阻止所有網路請求 |
| `data-bhpc-media` | 對完整遮罩列中的 img/video/iframe 設置隱藏屬性，更新時移除不再適用的屬性 |
| 控制面板、dialog | 隔離部分鍵鼠事件，儲存後 focus `#t`；不可破壞 BBS 鍵盤操作 |

## 以其他 BBS 介面為目標的移植程序

先確定目標 URL、渲染方式（DOM / Canvas / 其他）、終端列容器、原始文字與 ANSI 樣式的存取方式、翻頁行為，以及圖片預覽機制。查閱實際原始碼與去識別化 DOM 樣本；只有截圖不能證明選擇器或事件名稱正確。

DOM 介面可保留大部分分析邏輯，但要替換選擇器、格式 regex、行索引到畫面位置的映射及事件監聽。Canvas 介面不能直接用 DOM Range；需要取得合法可讀的終端文字緩衝與實際格座標，再畫覆蓋層。不要僅修改 `@match` 就宣稱相容。

若跨頁無法確認作者，寧可保留未辨識的引述，避免把其他人的文章錯歸黑名單。每次換文、回列表、換看板或離開閱讀模式，都要驗證狀態是否正確清除。當目標站點有不同格式，應使用獨立測試資料或適配函式，不要破壞巴哈姆特既有規則。

## 回歸測試清單（合成資料，不含真實黑名單）

可用 Node.js 執行 `node --check bbschatblacklist-pttchrome.user.js` 檢查語法。這不是瀏覽器執行測試；需另以 DOM fixture 或實際瀏覽器驗證。此 repository 初次發布未附自動測試 harness。

| 案例 | 預期 |
|---|---|
| 非目標 site 參數 | 無按鈕、遮罩或名單操作 |
| 空名單 | 不遮罩 |
| 列表指定 ID（大小寫混用） | 只遮作者與標題，保留日期、編號和游標 |
| 同名片段（example 與 example2） | 僅完全符合 ID 者遮罩 |
| 普通文章 | 作者、標題、本文遮罩；狀態列可讀 |
| 雙層引述 | 分別加入本文 A、引述 B、內層 C，確認只遮罩各自歸屬的行 |
| PgDn 頁首重疊、PgUp 回看 | 已讀畫面上下文復原，不跨作者誤遮 |
| 直接跳到未讀頁、返回列表再開別篇 | 不沿用前文作者；未知引述可能漏遮，須記錄 |
| ANSI 簽名、非黑名單圖片 | 色塊遮罩；其他圖片照常顯示 |
| 遮罩連結 hover、取消遮罩、移動滑鼠 | 遮罩時不應出現該連結預覽，正常連結仍可預覽 |
| 名單新增、刪除、取消、錯誤 ID | 即時更新、取消不修改、非法 ID 顯示錯誤 |
| 關閉／開啟遮罩、重新整理 | 原文恢復／遮罩恢復，GM 設定保留 |
| 縮放、調整視窗、快速翻頁 | 無明顯錯位或累積覆蓋層；操作無卡頓 |
| 易讀模式、特殊看板 | 未驗證情境，不預設通過 |

雙層引述合成 fixture（作者 header A，B、C 為引用者）：

```text
作者  exampleA (A)                        看板  Chat
標題  Re: 測試
時間  Tue Dec  1 12:00:00 2026
────────────────────────────────────────
※ 引述《exampleB (B)》之銘言：
> ※ 引述《exampleC (C)》之銘言：
> > C 的文字
> B 的文字
A 的文字
瀏覽 P.1(41%)
```

逐次只封鎖 A、B、C，核對遮罩歸屬；再測跨頁從 `> B 的文字` 開始，以及完全無重疊行的跳頁。注意 fixture 僅表示語意，不等同完整 PttChrome 真實 DOM 結構。

## 目前證據與待改善風險

v1.0.0 為 ChatGPT 協助重製，使用者回報在其 Chrome + Tampermonkey 的 PttChrome 巴哈姆特 BBS 中大致正常。沒有逐項實際站點測試紀錄，不把上述案例列為全部通過。本次發布整理重新核對原始檔一致性及語法，未重跑先前的瀏覽器模擬測試。

從程式可看出尚需驗證：快速換文及無重疊頁面時的狀態、空白 ANSI 色塊無文字節點時的矩形、DOM 重排及 z-index、圖片已載入時的遮蔽、非標準 ID 或引述、易讀模式、儲存失敗回復。請先重現，再小幅修正；保留現行版作比較。
