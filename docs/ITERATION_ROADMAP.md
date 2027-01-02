# Hydraulic Edu Lab — 持續推進路線圖與 YouTube Shorts 製作紀錄

本文件追蹤 `Hydraulic_Edu_Lab` 每天 6 次的自動推進進度：
- **每次推進新增 1 個互動油壓範例**（含物理模擬元件／ISO 符號／2.5D 機台／引導步驟／自動檢查／典型錯誤測試／中英雙語）。
- **每次完成後製作 1 支可上傳 YouTube Shorts 的 30 秒直式動畫影片**（`1080×1920` 9:16、30 fps、30.0 秒、H.264 + AAC MP4，含真實模擬動畫、重點字幕、配樂與音效，以及對應的 YouTube 標題／說明／標籤腳本），存放在 `shorts/`。

---

## 推進清單（每輪挑下一個未勾選項目）

### C 速度控制（續）
- [x] **C-03 旁通節流（Bleed-off Flow Control）**
  - 觀念：節流閥並聯在進油管與油箱之間，多餘油在負載壓力直接回油箱（溢流閥不開、省電少發熱），但負載上升時速度明顯下降。
  - 引擎／畫面：沿用既有 `throttle` 元件與 `slide` 機台，搭配工件接觸負載（`contactAt` / `contactK`）。
  - Shorts 影片：`shorts/C-03-bypass-throttle.mp4`
- [x] **C-04 調速閥：負載變了速度不變（Pressure-Compensated Flow Control）**
  - 觀念：壓力補償器維持節流口前後壓差恆定，無論空載或撞到工件重載，進給速度維持穩定。
  - 引擎／畫面：新增壓力補償調速閥元件（`pcflow`）與 ISO 符號（節流口＋減壓補償箭頭）。
  - Shorts 影片：`shorts/C-04-flow-regulator.mp4`
- [x] **C-05 差動迴路：快速前進（Differential / Regenerative Circuit）**
  - 觀念：把桿側回油導回無桿側進油口，流量相加（僅靠桿面積推進），伸出速度加倍但推力變小。
  - 引擎／畫面：沿用既有元件（3/2 閥或 4/3 閥搭配三通接法）與 `slide` 機台。
  - Shorts 影片：`shorts/C-05-differential-circuit.mp4`

### E 壓力控制
- [x] **E-01 配衡閥：穩穩放下重物（Counterbalance Valve）**
  - 觀念：垂直負載在出口加外部先導配衡閥建立背壓，防止失控墜落與氣穴，下降平穩不抖動。
  - 引擎／畫面：新增配衡閥元件（`counterbalance`，含單向閥旁路與先導口 X）與 ISO 符號，搭配 `ram` 機台。
  - Shorts 影片：`shorts/E-01-counterbalance.mp4`
- [x] **E-02 順序閥：先夾緊再加工（Sequence Valve）**
  - 觀念：雙缸系統以順序閥設定開啟壓力，確保夾緊缸達到夾緊壓力後，加工缸才開始伸出。
  - 引擎／畫面：新增順序閥元件（`sequence`，含外洩口／單向回油）與雙缸 2.5D 機台（`clampDrill`）。
  - Shorts 影片：`shorts/E-02-sequence-valve.mp4`
- [x] **E-03 減壓閥：一個泵兩種壓力（Pressure Reducing Valve）**
  - 觀念：主迴路維持高壓，夾緊支路透過常開型減壓閥限制二次側最高壓力，避免夾壞工件。
  - 引擎／畫面：新增減壓閥元件（`reducing`）與雙壓力錶比較。
  - Shorts 影片：`shorts/E-03-pressure-reducing.mp4`
- [x] **E-04 蓄壓器：保壓與緊急動力（Hydraulic Accumulator）**
  - 觀念：充氣囊式蓄壓器儲存壓力油，在停泵時保壓並提供緊急行程；拆管前需操作手動洩壓閥。
  - 引擎／畫面：新增蓄壓器元件（`accumulator`，氣體波義耳定律模型）與手動洩壓閥，搭配 2.5D 顯示充壓液位。
  - Shorts 影片：`shorts/E-04-accumulator.mp4`

### F 電氣油壓（Electro-Hydraulics）
- [x] **F-01 電磁閥與極限開關（Solenoid Valve & Limit Switch）**
  - 觀念：以按鈕與線圈取代手把，結合繼電器自保持（Latching）與終點極限開關自動停止／復歸。
  - 引擎／畫面：新增單／雙電磁方向閥控制與簡易按鈕／極限開關互動面板。
  - Shorts 影片：`shorts/F-01-solenoid-limit-switch.mp4`
- [x] **F-02 單一循環與連續往復（Single & Continuous Reciprocation）**
  - 觀念：前後兩顆極限開關（LS1／LS2）自動切換雙電磁閥，切換單次循環與連續往復模式。
  - 引擎／畫面：擴充電氣控制面板與行程終點感測指示燈。
  - Shorts 影片：`shorts/F-02-reciprocation-cycle.mp4`
- [x] **F-03 兩支缸的順序動作（A+ B+ B− A−）**
  - 觀念：四顆極限開關控制雙缸四步循環，理解並消除訊號重疊（串聯步進／記憶繼電器）。
  - 引擎／畫面：雙缸機台加上 4 顆極限開關狀態顯示與步驟追蹤器。
  - Shorts 影片：`shorts/F-03-two-cylinder-sequence.mp4`

### G 故障診斷（Troubleshooting）
- [ ] **G-01 診斷實習：壓力上不去（Low System Pressure）**
  - 觀念：透過移動式測試壓力錶量測各點壓力，判斷溢流閥卡開／設定過低或泵內漏。
  - 引擎／畫面：引擎支援故障注入（fault injection）與診斷作答檢查。
  - Shorts 影片：`shorts/G-01-troubleshoot-low-pressure.mp4`
- [ ] **G-02 診斷實習：負載下滑與油溫過高（Load Drift & Overheating）**
  - 觀念：比對中位壓力、溢流流量與發熱功率，找出內漏與無效溢流來源。
  - Shorts 影片：`shorts/G-02-troubleshoot-drift-heat.mp4`

### H 綜合案例（Capstone Systems）
- [ ] **H-01 油壓沖床（Hydraulic Press）**
  - 觀念：快速下降（差動／大流量）→ 慢速加壓 → 保壓 → 快速回程。
  - Shorts 影片：`shorts/H-01-hydraulic-press.mp4`
- [ ] **H-02 堆高機升降（Forklift Mast）**
  - 觀念：單動舉升缸、出口節流限速下降與管路破裂防墜保護。
  - Shorts 影片：`shorts/H-02-forklift-lift.mp4`
- [ ] **H-03 夾緊與鑽孔工作站（Clamp & Drill Station）**
  - 觀念：減壓閥控制夾緊力＋順序閥觸發進給＋調速閥穩定鑽孔速度。
  - Shorts 影片：`shorts/H-03-clamp-and-drill.mp4`
- [ ] **H-04 風力機油壓變槳與失壓安全煞車（Wind Turbine Pitch & Fail-Safe Brake）**
  - 觀念：蓄壓器緊急順槳＋斷電／失壓時彈簧自動煞車（Fail-Safe）。
  - Shorts 影片：`shorts/H-04-wind-turbine-brake.mp4`

---

## YouTube Shorts 影片標準規格

每一支影片由 `node scripts/shorts/render.mjs <ID>` 產出：
1. **解析度與幀率**：`1080 × 1920`（9:16 直式），`30 fps`，精準 `30.0 秒`（900 幀）。
2. **編碼格式**：MP4（H.264 `yuv420p` + AAC 44.1 kHz 立體聲，`-movflags +faststart`），可直接上傳 YouTube Shorts。
3. **語言規範**：**全程使用英文（English）**，包含標題、鉤子、ISO 實習台元件標籤、2.5D 機台數據標籤、字幕、對比圖表與上傳文案（`render.mjs` 會自動檢查不得殘留中文）。
4. **結尾署名**：固定於結尾畫面與簡介署名：
   - `Prof. Jui-Hung Liu's Lab`
   - `Department of Intelligent Automation Engineering`
   - `National Chin-Yi University of Technology (NCUT)`
5. **隱私規範**：**禁止公開任何 GitHub 網址**（`github.com` / `github.io` 皆不可出現在影片畫面或 YouTube 簡介中，`render.mjs` 會自動攔截）。
6. **五段式節奏**：
   - `0.0–4.5s` Hook（Problem & live 2.5D rig preview）
   - `4.5–11.5s` Circuit Wiring（ISO 1219 bench highlighting key components & ports）
   - `11.5–20.5s` Live Physics Simulation（Pressure-colored ISO circuit + 2.5D machine rig + live pressure / speed / heat KPIs）
   - `20.5–26.5s` Key Comparison & Takeaway（Animated comparison bars）
   - `26.5–30.0s` Outro & Credits（NCUT Prof. Jui-Hung Liu's Lab attribution + next episode teaser，無 GitHub 網址）
7. **安全區域**：標題與字幕避開底部 240px 與右側 140px 的 YouTube Shorts 介面遮擋區。
8. **配套文案**：同步產出英文 `shorts/<slug>.md`，內含 YouTube 標題、簡介、標籤與 30 秒分鏡（不含 GitHub 網址）。

---

## 推進紀錄（Iteration Log）

| 時間 (Asia/Taipei) | Commit | 新增案例 | Shorts 影片 | 驗證摘要 | 下一步建議 |
| --- | --- | --- | --- | --- | --- |
| 2026-12-31 21:47 | febbe34 | C-03 旁通節流（含 5 種典型錯誤與雙語）＋建立 30s YouTube Shorts 自動動畫產線 | `shorts/C-03-bypass-throttle.mp4`（英文版，1080×1920, 30s, 2.7 MB，NCUT 劉瑞弘實驗室署名、無 GitHub 網址） | vitest 91/91、build、smoke 173/173、ffprobe + 6 影格目視確認 | C-04 調速閥（壓力補償流量閥） |
| 2027-01-01 00:35 | 30a862b | C-04 調速閥：負載變了速度不變（新增 pcflow 元件／ISO 符號／5 種典型錯誤與雙語） | `shorts/C-04-flow-regulator.mp4`（英文版，1080×1920, 30s, 3.2 MB，NCUT 劉瑞弘實驗室署名、無 GitHub 網址） | bun test 101/101、i18n 422 句全通過、ffprobe + 6 影格與響應式目視確認 | C-05 差動迴路（快速前進） |
| 2027-01-01 04:47 | b0db1f5 | C-05 差動迴路：快速前進（3/2 閥／差動接線／負載失速對比／5 種典型錯誤與雙語） | `shorts/C-05-differential-circuit.mp4`（英文版，1080×1920, 30s, 2.7 MB，NCUT 劉瑞弘實驗室署名、無 GitHub 網址） | bun test 111/111、i18n 453 句全通過、ffprobe + 6 影格確認（211 mm/s 快速前進、2500 N 失速） | E-01 配衡閥（穩穩放下重物） |
| 2027-01-01 08:45 | 1fc43d7 | E-01 配衡閥：穩穩放下重物（新增 counterbalance 元件／3:1 先導／ISO 符號／5 種典型錯誤與雙語） | `shorts/E-01-counterbalance.mp4`（英文版，1080×1920, 30s, 2.9 MB，NCUT 劉瑞弘實驗室署名、無 GitHub 網址） | bun test 125/125、i18n 500 句全通過、smoke 210/210、ffprobe + 6 影格確認（83 mm/s 平穩下降、中位零漂移） | E-02 順序閥（先夾緊再加工） |
| 2027-01-01 12:42 | a7eb4bd | E-02 順序閥：先夾緊再加工（新增 sequence 元件／外洩口／雙缸 clampDrill 機台／5 種典型錯誤與雙語） | `shorts/E-02-sequence-valve.mp4`（英文版，1080×1920, 30s, 2.6 MB，NCUT 劉瑞弘實驗室署名、無 GitHub 網址） | bun test 137/137、i18n 572 句全通過、smoke 217/217、ffprobe + 6 影格確認（夾緊缸 35 bar 啟動加工缸） | E-03 減壓閥（一個泵兩種壓力） |
| 2027-01-01 16:42 | b046349 | E-03 減壓閥：一個泵兩種壓力（新增 reducing 元件／出口先導／外洩口／雙壓錶顯示／5 種典型錯誤與雙語） | `shorts/E-03-pressure-reducing.mp4`（英文版，1080×1920, 30s, 3.2 MB，NCUT 劉瑞弘實驗室署名、無 GitHub 網址） | bun test 149/149、i18n 627 句全通過、smoke 224/224、ffprobe + 6 影格確認（主系統 60 bar、夾緊支路穩壓 25 bar） | E-04 蓄壓器（保壓與緊急動力） |
| 2027-01-01 20:53 | HEAD | E-04 蓄壓器：保壓與緊急動力（新增 accumulator 充氣囊式模型／波義耳定律／手動洩壓閥／停泵逆流洩漏與單向閥隔離／2.5D 液位與壓力顯示／5 種典型錯誤與雙語） | `shorts/E-04-accumulator.mp4`（英文版，1080×1920, 30s, 3.4 MB，NCUT 劉瑞弘實驗室署名、無 GitHub 網址） | bun test 162/162、i18n 706 句全通過、smoke 240/240、ffprobe + 6 影格確認（50 bar 蓄壓充壓、停泵 1500 N 緊急行程 100 mm、洩壓 0 bar LOTO 安全） | F-01 電磁閥與極限開關（電氣油壓控制） |
| 2027-01-02 12:15 | 296baa9 | F-01 電磁閥與極限開關（新增 dcv42sol 單／雙電磁閥、relay K1 自保持梯形圖、LS1 極限開關、PB1/PB2 按鈕面板、2.5D 極限開關立柱／6 種典型錯誤與雙語） | `shorts/F-01-solenoid-limit-switch.mp4`（英文版，1080×1920, 30s, 2.9 MB，NCUT 劉瑞弘實驗室署名、無 GitHub 網址） | bun test 177/177、i18n 786 句全通過、PyAV 驗證 + 6 解碼影格確認（82 mm/s 伸出、180 mm 觸發 LS1、135 mm/s 自動復歸、旁路 0.39 kW 溢流）、Actions CI 通過（PR #5） | F-02 單一循環與連續往復（雙電磁閥自動換向） |
| 2027-01-02 16:14 | HEAD | F-02 單一循環與連續往復（雙電磁定位閥 Y1/Y2、雙極限開關 LS1 10 mm / LS2 180 mm、3 階 AUTO 梯形圖與循環計數、2.5D 雙立柱指示燈／6 種典型錯誤與雙語；疊加於 PR #5 分支） | `shorts/F-02-reciprocation-cycle.mp4`（英文版，1080×1920, 30s, 3.0 MB，NCUT 劉瑞弘實驗室署名、無 GitHub 網址） | bun test 191/191、i18n 868 句全通過、desktop/mobile 零溢出與 0 中文殘留、PyAV 驗證 + 6 影格目視確認（82 mm/s 伸出、135 mm/s 縮回、PB2 循環停止於 0 mm） | F-03 兩支缸的順序動作（A+ B+ B− A−） |
| 2027-01-03 00:13 | HEAD | F-03 兩支缸的順序動作（A+ B+ B− A−）（雙組雙電磁閥 Y1–Y4、四顆極限開關 a0/a1/b0/b1、K1 記憶繼電器消訊號重疊衝突、4 階梯形圖、2.5D 四座指示燈與步驟追蹤器／6 種典型錯誤與雙語；疊加於 PR #6 分支） | `shorts/F-03-two-cylinder-sequence.mp4`（英文版，1080×1920, 30s, 3.0 MB，NCUT 劉瑞弘實驗室署名、無 GitHub 網址） | bun test 206/206、i18n 959 句全通過、desktop/mobile 360/390 零溢出與 0 中文殘留、PyAV 驗證 + 6 影格目視確認（A+ 10.2 bar → B+ → K1 消重疊 → B−/A− 19.3 bar） | G-01 診斷實習：壓力上不去 |

