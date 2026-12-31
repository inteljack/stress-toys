# 舒壓玩具大集合 Review Report（v0.2.2 掃描 → v0.2.3 修復）

日期：2026-12-29
範圍：鍵盤方塊（3D + 2D fallback）＋泡泡袋。方法：逐行 code review＋headless 手機尺寸測試（390×844、320×700、390×1400、844×390 橫向、無 Three.js fallback），含按壓／轉面／選單／捲動／30 列保留／雙指／音訊解碼／resize／方向。

結論：無 P0。確認 8 個小 bug（P2×5、P3×3）已全數在 v0.2.3 修掉並回歸通過；另列 10 項優化建議（未做，附工時／效益供排程）。

## 已修 bug（v0.2.3）

| # | 嚴重度 | 問題（實測證據） | 修法 |
|---|---|---|---|
| B1 | P2 | 窄螢幕泡泡被切邊：320px 寬時泡泡固定 62px，5 顆一排左右各溢出 31px 被裁掉 | 泡泡尺寸依 sheet 寬度計算（320px→46px），resize／切換玩具時重新排版 |
| B2 | P2 | 高螢幕下方空白：390×1400 時 sheet 高 1090px、泡泡只覆蓋 816px，空白 274px（初始 build 時 sheet 隱藏、高度用猜的） | build 用視窗高度估算＋切換／resize 時 `ensureStrip()` 補列 |
| B3 | P2 | 手指滑出泡泡外放開，泡泡仍自己蓄壓破掉（無 pointer capture，pointerup 送不到泡泡） | 泡泡 `setPointerCapture`＋`lostpointercapture`，sheet 層再兜底結束該 pointer 的按壓 |
| B4 | P2 | 按壓中切換玩具／換新條／切到背景，舊泡泡在背景繼續破、摩擦聲 loop 殘留、計數被偷加 | `cancelAllPresses()` 統一在切換玩具、換新條、`visibilitychange` 時取消按壓與摩擦聲；鍵盤 pending 按壓一併取消 |
| B5 | P2 | 橫向（844×390）泡泡區只剩 81px 高，幾乎不能玩 | `max-height:520px` 緊湊版面（縮標題／選單／統計、藏副標），泡泡區 →173px |
| B6 | P3 | COMBO 過期不歸零，畫面永遠停在舊連擊數（兩款皆然） | 兩款各加計時器，逾時顯示歸零 |
| B7 | P3 | 每次切到鍵盤方塊多掛一個空 resize listener（洩漏）；滑動慣性 glide 可疊加、切換後還在捲 | 移除空 listener；glide 用 token 單例化，切換／新觸摸即取消 |
| B8 | P3 | 音訊樣本解碼失敗一次就永不重試（flag 先設）；Ctrl/Del 深色鍵帽配深色字對比不足；提示列 🫧 重複；「即將推出」chip 是無語意 div | 解碼改逐樣本追蹤、可重試；深色鍵改米色字；chip 改 disabled button |

附帶修：放開彈回動畫與重新按壓打架（spring token）、雙指放開一指後另一指移動誤觸捲動（重置捲動狀態）、鍵盤軸心點擊無反應（raycast 找第一個有 rec 的命中）、長按 context menu 攔截、fallback 鍵帽 pointercancel 卡住。

## 回歸測試（v0.2.3）

- `test/toy-v023.mjs`（本次掃描）：窄螢幕不切邊、高螢幕無空白、滑出放開不破、換新條／切換不背景破、橫向高度、雙指同顆、轉面吸附 — ALL PASS，零 page error
- `test/toy-v020.mjs`／`toy-v021.mjs`／`toy-v022.mjs`：泡泡長按／雙指／5-4 交錯／30 列保留／800ms±15% 分布／摩擦音高抖動 — ALL PASS（v020 一條舊預期與 30 列保留規格衝突，已更正測試）
- 無 Three.js fallback：鍵盤可按、6 樣本解碼 — PASS
- 未驗證（需真機）：音效實際聽感、震動、iOS Safari、雙指觸感、幀率

## 優化建議（v0.3.0 處理結果：O4、O8 依 Lin 指示不修，其餘已做）

| # | 項目 | 效益 | 工時估 | 備註 |
|---|---|---|---|---|
| O1 | Three.js 延遲載入：預設開泡泡袋，卻先下載＋執行 Three.js r128（~600KB）才顯示 | 首屏更快、省流量 | 中（1–2h） | 切到鍵盤方塊時才載入；需處理載入中狀態與 fallback；✅ 已做（v0.3.0）：切到鍵盤方塊才動態載入 Three.js，載入中顯示提示、失敗走 2D fallback；預設泡泡袋首屏零 Three.js 下載 |
| O2 | 統計持久化（localStorage）：捏破／按壓累計、最佳連擊跨次保留 | 回訪有累積感 | 小（30m） | 注意 key 命名空間與版本；✅ 已做（v0.3.0）：localStorage `stresstoys_stats_v1` 保存捏破／按壓累計、最佳連擊、上一顆鍵，reload 保留 |
| O3 | og meta＋分享圖：目前貼到 LINE／Messenger 無預覽圖 | 分享轉換 | 小（30m） | 舒壓娃娃那份 og 當時被停放，這款可直接做；✅ 已做（v0.3.0）：og/twitter meta＋`og-cover.png`（1200×630） |
| O4 | 音訊樣本改外部檔案或更低位元率：index.html 104KB（gzip 60KB），base64 樣本佔大半 | 首載再瘦身 | 中 | 外部化需同步部署路徑；或 pop 樣本 280ms→180ms 裁切；⏭️ 不修（Lin 2026-12-29 指示） |
| O5 | 捲動速度時間正規化：慣性以「每事件位移」計，幀率不同手感不同 | 手感一致 | 小（30m） | 改 dt-based velocity；✅ 已做（v0.3.0）：速度改 px/ms（dt 正規化＋EMA 平滑），慣性 glide 以 dt 積分、衰減依 dt |
| O6 | 無障礙：泡泡／鍵帽加 role＋aria-label、鍵盤操作（方向鍵轉面、空白鍵按壓、Tab 選泡泡） | 桌面與輔助科技可用 | 中（1h） | 目前桌面只能滑鼠；✅ 已做（v0.3.0）：泡泡 role=button＋aria-label＋Tab 聚焦、Space/Enter 長按捏；方向鍵捲動泡泡帶／轉面、Space 按正面鍵帽；選單 chip 改 button＋aria-pressed、focus-visible 外框 |
| O7 | 泡泡 DOM 回收池：捲動時不斷 createElement＋掛 4 個 listener，長時間玩 GC 壓力 | 長時間流暢度 | 中 | 目前總列數封頂 ~39 列，影響有限；✅ 已做（v0.3.0）：泡泡 DOM 回收池（上限 220），捲動回收列的節點重用、listener 只綁一次 |
| O8 | 鍵盤方塊渲染降耗：已修「泡泡模式停渲染」；可再加 pixelRatio 依幀率動態調整 | 低階機幀率／電量 | 中 | 先真機量測再決定；⏭️ 不修（Lin 2026-12-29 指示） |
| O9 | PWA（manifest＋service worker）：可加到主畫面、離線玩 | 回訪便利 | 中（1h） | 需 icon 與快取策略，注意版本更新；✅ 已做（v0.3.0）：`manifest.webmanifest`＋`sw.js`（頁面 network-first、資產 cache-first、舊快取清理）＋icon-192/512，可加主畫面／離線玩泡泡袋 |
| O10 | 死碼清理：`resetRow`、`cutCount` 未顯示、`samplesReady` 等 | 可維護性 | 小（15m） | 下次大改時順手；✅ 已做（v0.3.0）：移除 `resetRow`、`cutCount`、`samplesReady`/`bubbleSamplesReady` 死碼 |

## 效能快照

- index.html 104,546 bytes（gzip 59,693），單檔＋Three.js CDN
- 泡泡 DOM 總量封頂：保留 30 列＋可視列 ≈ 39 列、約 180 顆
- 鍵盤方塊：泡泡模式已停渲染迴圈（v0.2.3），切回自動恢復

## v0.3.0 驗證（2026-12-29）

- 新增 `test/toy-v030.mjs`：首屏 Three.js 零下載、切鍵盤才載入（1 次）並進 3D；Space 長按捏破＋aria 更新、方向鍵捲動／轉面、Space 按鍵帽；DOM 回收池＋30 列保留；統計 reload 持久化；manifest/sw/icon/og 資產 200；service worker active — ALL PASS，零 page error
- 回歸 `toy-v020`／`v021`／`v022`／`v023` 全 PASS（測試伺服器改為正確提供 PWA 資產、版號斷言更新）
- Cloudflare Worker 代理 allowlist 同步擴充新資產路徑，兩處逐 byte 驗證（見發布紀錄）
- 未驗證（需真機）：PWA 安裝流程、iOS Safari、離線實機、鍵盤操作手感

## v0.5.0 森林 Day3 最終版（2026-12-31）
- 細節：藤蔓（垂降＋攀爬螺旋，586 段＋293 葉）、蘑菇群（~166＋層孔菌 39）、倒木苔蘚/年輪、苔蘚岩石紋理＋8 苔帽巨石、花粉 650＋孢子 380 shader 粒子、蜘蛛網×2 光澤、遠景森林剪影雙層（新 distant-forest 層，8 視差層＋散景＋天空）
- 色調/相機：ACES exposure 1.12＋split-tone 覆層＋暗角；多頻相機漂移＋推拉呼吸＋微滾轉，逐層 x/y 視差
- 效能：樹幹/樹冠核心/方塊硬體/岩石全實例化＋幾何分段削減，draw calls ~278→~160、三角形 ~224k→~183k（tier0）
- LOD：4 級自動降載（fps 持續監測；pixelRatio/陰影/葉草密度均勻稀疏/粒子/光束/散景），弱機起始 tier1，`?quality=` 可鎖定，headless 軟體渲染豁免自動降級
- 驗證：`test/toy-v050.mjs` ALL PASS（細節計數、8 層景深、無人造物命名、相機漂移、tier2/3 降載與 tier0 還原、按壓/轉面/泡泡切換、零 page error）＋`toy-v030` 回歸 PASS；截圖 toy-v050-front/rotated/closeup/bubble
- 未驗證（需真機）：實際幀率與自動降載觸發、音效聽感、震動、iOS Safari
