/**
 * 各題 YouTube Shorts（30 秒直式 1080×1920）的分鏡腳本與物理模擬劇本。
 * 每新增一個互動案例，在這裡補上對應的 ShortSpec 即可一鍵產出 30 秒動畫影片與上傳文案。
 */

export interface SimCue {
  /** 從模擬起算的秒數（0..16） */
  at: number;
  pump?: boolean;
  cmd?: Record<string, number>;
  set?: Record<string, number>;
  /** 畫面上顯示的階段標籤 */
  badge?: string;
}

export interface CompareRow {
  label: string;
  valueText: string;
  /** 0..100 的長條長度百分比 */
  pct: number;
  tone: 'bad' | 'good' | 'warn';
}

export interface ShortSpec {
  id: string;
  slug: string;
  /** 頂部標籤與影片標題 */
  unitLabel: string;
  title: string;
  /** 0.0–4.5s 開場鉤子 */
  hookTitle: string;
  hookSub: string;
  /** 4.5–11.5s 迴路接法重點 */
  wiringBadge: string;
  wiringCaption: string;
  highlightPorts: string[];
  /** 11.5–20.5s 即時物理模擬字幕與操作劇本 */
  simIntroCaption: string;
  simMidCaption: string;
  simMidAt: number; // 在影片的哪一秒切換第二句模擬字幕（例如 16.0s）
  cues: SimCue[];
  /** 20.5–26.5s 核心原理與數據對比 */
  compareTitle: string;
  compareRows: CompareRow[];
  takeaway: string;
  compareCaption?: string;
  /** 26.5–30.0s 結尾 CTA 與下集預告 */
  nextTeaser: string;
  /** YouTube Shorts 上傳文案 */
  ytTitle: string;
  ytDescription: string;
  ytTags: string[];
}

export const SHORT_SPECS: Record<string, ShortSpec> = {
  'C-03': {
    id: 'C-03',
    slug: 'C-03-bypass-throttle',
    unitLabel: '單元 C · 速度控制',
    title: '旁通節流：不靠溢流閥降速',
    hookTitle: '節流降速，\n一定要讓泵白白發熱嗎？',
    hookSub: '30 秒看懂「旁通節流」如何省電又降溫！',
    wiringBadge: '關鍵接法：節流閥並聯回油箱',
    wiringCaption: '方向閥直通油壓缸，另從泵出口 P 拉旁路經節流閥回油箱',
    highlightPorts: ['PU.P', 'TH.A', 'TH.B', 'TK2.T'],
    simIntroCaption: '輕載進給：多餘油在 17 bar 旁通洩走，溢流閥完全沒開！',
    simMidCaption: '撞到工件負載加重 → 壓力升到 32 bar，速度掉到 10 mm/s！',
    simMidAt: 16.2,
    cues: [
      { at: 0.0, pump: true, cmd: { V1: 1 }, set: { TH: 46 }, badge: '輕載進給（0–110 mm）' },
      { at: 3.6, badge: '碰到工件！負載加重（>110 mm）' },
      { at: 7.4, cmd: { V1: -1 }, badge: '手把切回「縮回」快速退刀' },
    ],
    compareTitle: '入口節流 vs 旁通節流（4 L/min 進給）',
    compareRows: [
      { label: '入口節流 泵出口壓力', valueText: '60 bar（頂開溢流閥）', pct: 92, tone: 'bad' },
      { label: '旁通節流 泵出口壓力', valueText: '17 bar（溢流閥關閉）', pct: 28, tone: 'good' },
      { label: '旁通節流 重載時速度', valueText: '31 → 10 mm/s（受負載影響）', pct: 54, tone: 'warn' },
    ],
    takeaway: '省電、不靠溢流閥發熱；但負載一變重，速度會跟著掉！',
    compareCaption: '想讓重載速度也紋絲不動？下一題就用「調速閥」解決！',
    nextTeaser: '下集預告：C-04 調速閥 — 負載變了速度不變！',
    ytTitle: '油壓節流降速一定要發熱嗎？30秒看懂「旁通節流迴路」 #油壓 #HydraulicEduLab #Shorts',
    ytDescription: [
      '用傳統入口節流降速時，泵壓一直頂在 60 bar，多餘的油全從溢流閥變成熱。',
      '改用「旁通節流（Bleed-off）」把節流閥並聯在主油路與油箱之間：',
      '✅ 多餘的油在負載壓力（約 20 bar）直接回油箱，溢流閥保持關閉、省電少發熱',
      '⚠️ 但代價是速度受負載影響大：碰到工件壓力一升高，旁通洩掉的油變多，進給速度跟著下降！',
      '',
      '🔧 打開瀏覽器免費自己接油管實作（免安裝）：',
      'https://dofliu.github.io/Hydraulic_Edu_Lab/#C-03',
      '',
      '#油壓 #液壓系統 #旁通節流 #機械工程 #工業自動化 #HydraulicEduLab #Shorts',
    ].join('\n'),
    ytTags: ['油壓', '液壓系統', '旁通節流', 'Bleed-off', 'ISO油壓符號', '機械教學', 'Hydraulic Edu Lab', 'Shorts'],
  },
};
