# 《夜巡錄》交接文件（給接手的 AI）

更新：2026-12-25，版本 `yexun-22`（`sw.js` 的 `VER`）。先讀完這份再動手；一般說明在 `說明.md`。

## 1. 這是什麼
- 手機即時小隊戰鬥遊戲，玩法類似 Battleheart 2，題材是台灣民間傳說。純 HTML / CSS / JS（canvas 2D），沒有框架、沒有後端、不用編譯。
- 可以安裝到手機桌面（PWA）、離線可玩，也要能直接點開 `index.html`（`file://`）玩。
- 正式網址：https://yexun.pcman5566.workers.dev
- 專案資料夾：`D:\台灣傳說\夜巡錄`。發布工具在隔壁的 `D:\台灣傳說\發布工具`。
- 規模：15 章 45 關、10 位英雄、45 種敵人、161 句台語。

## 2. 使用者的要求（一直有效）
**溝通**
- 用繁體中文，白話、簡短。使用者常常只有手機在手上，給他聽或看的東西要直接傳得到手機。
- 需要他在電腦上按的東西（存檔視窗等），先說清楚要按什麼。
- 需要下載的檔案，集中成**一個檔案**一次下載。

**美術**
- 圖片用 Google Flow 生成，額度用完改用 Gemini。**不要**用程式畫粗糙的線條或像素圖。
- 所有角色同一種畫風：Q 版約 2.5 頭身、大頭、深色粗描邊、手繪質感。
- **虎姑婆維持現在這張**（虎頭、紅披肩）。曾經換成老太太版，使用者要求換回來。
- 地圖每一關的小圖不能重複，人物要置中。
- 桌面圖示是「老虎門」，使用者很喜歡，不要換。

**聲音**
- 音樂用生成音樂的 AI（Gemini），恐怖電影感，要配合場景。不要用程式合成的音樂。
- 國語配音用 Speechma；在地角色用台語（見第 7 節）。
- 新角色、新怪物、新場景都要有音樂、音效、旁白。

**玩法與內容**
- 前面章節要簡單，後面才變難。角色技能要有特色，職業之間要平衡。
- 光環、弱化這類技能**只給特定角色**（法師、驅魔神父、亡靈女巫）。
- 場景可以有知名恐怖片的氣氛，但**不寫片名**，角色都是原創。
- 新角色加入要有登場動畫；還沒解鎖的角色也能先看動畫、技能、天賦。
- 手機返回鍵＝回上一步，不是關掉遊戲。
- 橫放提醒：已安裝或全螢幕就不出現；其他情況按「確定」就能跳過，不能強迫。
- 中元守夜一天五次，賺香火錢。

## 3. 還沒做完的事
### A. 國語配音（第 8～15 章與新怪物旁白）——已生成，還沒放進遊戲
- 內容共 426 句，分 10 批，清單在 `tools/voice/lines_final.json`（每句有 `w` 角色、`t` 遊戲原文、`say` 送去念的文字；`a`、`b` 是兩個聲音的名字）。
- 音檔目前只在使用者電腦上 Claude 桌面版的瀏覽器分頁（speechma.com，最新 10 筆）。**關掉或重新整理可能會消失**，消失就照清單重新生成。
- 拿到 10 個 mp3 後放同一個資料夾，執行：
  `python3 tools/voice/cut_merge.py <mp3資料夾>`
  它會用語音辨識對出是哪一批，切成一句一句併進 `voice/` 和 `js/voicedata.js`。已有的句子和台語不會被蓋掉。結束時列出的「要檢查」請抽聽。
- 沒有語音的句子會只顯示字幕，不會出錯，所以現在也能正常玩。

### B. 新場景音樂 8 首 ——已生成，還沒放進遊戲
- 在同一個瀏覽器的 Gemini 對話裡，由上到下：`b-town`、`b-wedding`、`b-harbor`、`b-castle`、`b-woods`、`b-clock`、`b-carnival`、`b-cinema`。每首約 3 分鐘。成功的提示詞在 `tools/換音樂.md`。
- 每首下載「僅音訊 MP3」後執行 `python3 tools/loop.py 檔案.mp3 b-town`，會剪成無縫循環並更新 `js/musicdata.js`。
- 放進去之前，`js/tourfx.js` 最後一行會讓新場景先沿用舊曲；同名的新曲存在就自動改用新曲，不用改程式。

### C. 可以改進
- 三位西洋英雄的技能圖示是用特效圖拼的，可以用 Flow 重畫（`tools/westicons.py`）。
- 妖怪音效和環境音是程式合成的，使用者還沒說好不好聽。
- 沒有在真的手機上測過，只在電腦模擬手機尺寸測過。使用者的手機是小米 17 Ultra，曾經遇到「桌面圖示點了沒反應」，後來改了 `manifest.webmanifest`（`orientation: any`、`display: standalone`、新的 `id`），**還沒得到他確認已經好了**。這三個值不要隨便改。

## 4. 改完要做的事（每次都要）
1. `sw.js` 的 `VER` 數字加 1。沒加的話，玩家手機會一直是舊版。
2. `bash tools/build.sh`：重做字型子集、更新離線檔案清單。**有新的中文字沒跑這步，會變成別的字型。** 需要 `fonttools`、`brotli` 和 Noto Serif CJK 字型。
   更新機制：`sw.js` 記著每個檔案的內容雜湊。新版先抓程式和介面就換過去，圖片聲音在背景補齊，內容沒變的沿用舊快取。首頁右下角有版本號。有人卡在舊版，請他開 `https://yexun.pcman5566.workers.dev/go?.webmanifest`（`go.html`，清快取、保留存檔）。設定裡有「檢查更新」和「重新下載」（不影響存檔）。
3. 跑測試（第 9 節）。
4. 請使用者按 `D:\台灣傳說\發布工具\發布夜巡錄.bat`。它會先確認是 pcman5566 的 Cloudflare 帳號才上傳。要不要發布由使用者決定。
5. 角色換圖後跑 `python3 tools/keyart.py`，重做安裝頁大圖、分享圖和截圖。
6. 換桌面圖示時，手機要移除舊的再重新安裝才會更新。

## 5. 程式地圖
載入順序寫在 `index.html`，全部是一般 `<script>`，共用全域變數，**順序不能亂**。

| 檔案 | 內容 |
|---|---|
| `js/data.js` | 英雄 `HEROES`、天賦 `TALENTS`、敵人 `FOES`、前 21 關 `STAGES`、請神、裝備、`foeScale` 難度曲線 |
| `js/story.js` | 劇情：開打前 `SCRIPT`、打贏後 `AFTER`、頭目半血 `MID`、大招 `CRY`、夜話 `TALES`、投影片 `STORY` |
| `js/tour.js` | 第 8～15 章：敵人、第 22～45 關、劇情、初次登場旁白 `cue` |
| `js/west.js`、`westfx.js` | 驅魔神父、血裔騎士、亡靈女巫（第 28、31、34 關加入） |
| `js/battle.js` | 戰鬥核心：單位、AI、傷害、波次 |
| `js/fx.js`、`vfx.js`、`tourfx.js` | 特效、絕學、請神、頭目招式、Flow 特效圖 |
| `js/status.js` | 中毒、冰凍、感電、催眠、附身、暈眩、光環、磁吸 |
| `js/ui.js` | 所有選單、地圖、戰鬥介面、對話、存檔、按鈕動作 `ACT` |
| `js/merit.js` | 每日功課、擲筊、功德簿、合擊圖鑑 |
| `js/join.js` | 英雄登場動畫 |
| `js/guide.js` | 安裝教學、橫放提醒、全螢幕、離線狀態 |
| `js/back.js` | 手機返回鍵 |
| `js/art.js`、`artdata.js` | 角色繪製；`SHEET` 是每張動作圖的尺寸和腳底位置 |
| `js/audio.js` | 音樂、音效、妖怪叫聲 `Snd.foe`、環境音 `Snd.amb` |
| `js/foesfx.js`、`sfxdata.js` | 內嵌音檔（base64），由工具產生 |
| `js/voice.js`、`voicedata.js` | 角色語音播放與位置表 |

重點觀念：
- 戰場邏輯高度固定 600，寬度隨螢幕變。直拿手機時整個 `#stage` 會旋轉 90 度，算座標要注意。
- 角色動作圖：一張 4 格（待機、走路、攻擊、施法），都面向右。`art/` 是戰場用、`art/big/` 是立繪、`art/face/` 是頭像、`art/hero-*.webp` 是英雄大圖。
- 存檔在 `localStorage`（`yexun-save-v1` 等三格）。**改欄位要相容舊存檔**，新欄位在 `loadSave` 後補預設值。`S.said` 記錄看過的劇情。
- 對話格式：`['角色代號', '台詞', 表情格]`，`'n'` 是旁白。

## 6. 常見工作怎麼做
### 新增一隻怪物
1. 用 Flow 生成動作圖：1:1、2k，4 列 × 4 欄，每列一隻，純綠底 `#00FF00`；角色有綠色就改純洋紅底 `#FF00FF`。提示詞範本：
   > Hand-painted 2D mobile game character sprite sheet, polished storybook fantasy art, bold clean dark outlines, soft painterly shading, warm rich colours, strongly chibi proportions exactly 2.5 heads tall with a very large head and big expressive eyes, chunky simple shapes, cute but eerie. Strict grid: 4 rows and 4 columns, 16 full-body figures, equal cells, wide empty gaps, nothing overlaps or touches a neighbouring cell. Each row is ONE character in four poses, all facing right: column 1 idle standing, column 2 walking, column 3 attacking lunging right, column 4 casting with arms raised. Same scale in a row, feet on one baseline. Solid flat pure green #00FF00 background, no ground, no shadow, no text, no grid lines, no glow around the characters. No green on any character. Row 1: … Row 2: … Row 3: … Row 4: …
2. 存成 `tools/flow原圖/sheet-<新字母>.jpg`（2048×2048），在 `tools/newcast.py` 的 `ROWS` 加一行。洋紅底的字母要加進 `if s in 'fghn'`。執行 `python3 tools/newcast.py <字母>`。頭像沒置中就調 `F`（左右、上下、取景大小）。
3. `FOES` 加資料（照 `tour.js` 最後那批的格式）；`js/art.js` 的 `TALL` 加身高。
4. `STAGES` 的波次放進去：`['代號', 數量]`，第三個值 1 代表精英。地圖小圖用關卡的 `icon` 指定。
5. 音效：`tools/foesfx.py` 的 `S` 加一項再執行。旁白：`tour.js` 的 `cue`。

### 改台詞
語音用「角色＋原文」對應。**改了一個字，那句就沒有聲音**，要重新生成那一句。

### 調難度
`js/data.js` 的 `foeScale`；調完用 `python3 tools/test/win.py 10` 看每一關的模擬勝率。小關目標接近 1.0，頭目關約 0.7 以上。

## 7. 台語
- 音源：意傳科技「鬥拍字」 https://suisiann.ithuan.tw ，限制一分鐘 3 句。程式是 MIT 授權，但網站**沒有寫音檔的使用條款**；目前是使用者自己玩，要公開推廣前應先問意傳科技。設定頁已標示來源。
- 全部台詞講台語：青草婆、虎姑婆、林投姐、霜娘、草繩煞、地牛、燈猴、金魅、水鬼、魔神仔。只有喊話和登場講台語：家將、道士、法師、乩童、布袋戲師。其他維持國語。字幕一律國語。
- 只有一個女聲，各角色靠 `tools/voice/taigi_pack.py` 的 `V` 表調音高和速度來區分。
- 重做一句：改 `tools/voice/taigi_lines.py` 的台羅拼音（順序要和台詞清單一致，`-` 代表跳過）→ 在專案根目錄跑 `node tools/voice/export_lines.js` → `python3 tools/voice/taigi_gen.py` → `python3 tools/voice/taigi_pack.py`。
- 台語用字是 AI 寫的，使用者聽過覺得效果不錯，但沒有逐句校對。

## 8. 生成網站的眉角
- **Flow**：打完提示詞等 2 秒以上再按送出，太快會沒送出，下一段會黏在一起。送完看到「已排入佇列」才算。
- **Gemini 音樂**：提示詞避開宗教和靈異字眼（church、temple、ghost），會被拒絕；改說 clock tower、lantern-lit street。偶爾失敗，重送即可。每首 4～8 分鐘。
- **Speechma**：雙人模式總字數 2000，但每個聲音各有 1000 上限，而且中文加權計算，**每個聲音抓 450 個中文字以內**最安全。每批要輸入一次驗證碼，要經過使用者同意，或請他自己輸入。
- 使用者的電腦下載檔案會跳存檔視窗，要他本人按。

## 9. 測試（`tools/test/`）
需要 `pip install playwright` 和 Chromium。截圖會存到 `/tmp`。

| 指令 | 檢查什麼 |
|---|---|
| `python3 tools/test/flow45.py` | 第 21～45 關流程、劇情、新英雄加入、結局 |
| `python3 tools/test/screens.py` | 地圖小圖不重複、鎖住的英雄頁、新怪物、直拿手機的提醒 |
| `python3 tools/test/voice.py` | 語音能播 |
| `python3 tools/test/first.py`、`loc.py` | 第一次開啟、直接點開 index.html |
| `python3 tools/test/bk.py`、`zy.py` | 返回鍵、中元守夜 |
| `python3 tools/test/win.py 10` | 各關模擬勝率 |
| `python3 tools/test/update.py <舊版資料夾>` | 舊版更新到新版：多久換過去、重抓多少、離線能不能玩 |

改完畫面一定要實際截圖看過，直拿（390×844）和橫拿都要看。

## 10. 不要做的事
- 不要刪除或覆蓋 `tools/flow原圖/`，那是所有圖的原稿。
- 不要改已發布的網址、`manifest` 的 `id`、存檔的鍵名，否則使用者的進度和桌面圖示會失效。
- 不要自己發布，也不要動 `D:\台灣傳說` 以外的資料夾。
- `D:\台灣傳說\_to_delete` 是舊的更新包，可以請使用者自己刪。

## 宣傳片（2026-12-25）

`tools/宣傳片/`：用遊戲本身逐格拍出來的 90 秒影片。`film.js` 是各鏡頭，`dom.js` 是操作與升級畫面，`render.py <鏡頭名>` 重拍單一鏡，`audio.py` 重混聲音（會讀 `out/*.json`，配音長度函式借自 `tools/voice/taigi_pack.py`），最後用 ffmpeg concat 接起來。腳本裡的路徑是當時工作區的 `/home/claude/...`，換環境要改。沒有放台語配音，因為音源授權條款不明。

yexun-20：修正香火值集滿時，虎爺按鈕會跳到左上角蓋住暫停鍵（`style.css` 的 `#god` 補上 `left/top: auto`）。

## 語音補齊（yexun-22，2026-12-25）

- 第 8～15 章的 422 句國語配音與 8 首西洋篇配樂都已放進遊戲，第 5 節「音檔還在瀏覽器分頁」的說明作廢。
- 新增 `js/lines.js`：前六章敵人的初登場旁白、14 種敵人的進場喊話 `FSAY`、關卡名稱旁白 `stageLine(n)`（點開關卡時唸）。頭目出招、請神、操作教學也有語音。台詞清單在 `tools/voice/lines_extra.json`。
- 家將全部改台語（`tools/voice/taigi_jiang.txt`）。男聲改用「先略降共鳴、再單獨降音高」（`taigi_pack.py` 的 `M`），舊的直接壓低加重低音會糊，不要再用。
- `js/voice.js` 的 `chain` 是播放時的清晰度處理（切低頻、提亮 3k、壓縮），講話時音樂降到 30%。
- 從瀏覽器取音檔不必按儲存：Speechma 的結果在 IndexedDB `speechma-results`，可以用 JavaScript 分段轉 base64 讀出來。

## 第 23 版：分批載入與開場影片
- 圖片分批載入（js/art.js 的 `Art`）：封面 `COVER` → 開場故事、第一章、教學 → 目前進度的關卡 → 其他章節。`IMG` 是 Proxy，用到還沒載的圖會自動去抓。進關卡、劇情、登場動畫前由 `Art.gate()` 補齊缺圖（畫面「點燈中」），按返回可取消。新增會召喚小怪的頭目時，在 `SUMMON` 加上小怪名稱（有 `sum` 欄位的會自動算）。
- `js/ratio.js` 是每張動作圖的寬高比；換動作圖尺寸時要一起更新。
- 開場影片：`video/opening.mp4`（10.7 秒，Flow 生成三段剪接），`js/opening.js` 播放。localStorage `yexun-op` 記錄看過了；設定裡可重看。影片不放進離線清單。iPhone 先整支抓下來再播，因為 Safari 需要伺服器支援分段下載。
- 測試：`tools/test/op.py`（開場影片）、`tools/test/lazy.py`（慢網路）。
