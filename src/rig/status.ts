/** 機台現在在做什麼、哪裡不對：一句話說給學生聽。 */
import { tr } from '../i18n';
import { faultText, type Exercise } from '../exercises/types';
import type { Sim } from '../sim/sim';

export type Tone = 'on' | 'off' | 'warn';
export type Verdict = [Tone, string];

const n0 = (v: number) => (Math.abs(v) < 0.5 ? '0' : v.toFixed(0));

/** 缸往外伸、往內縮，在這座機台上叫什麼 */
const WORDS: Record<string, [string, string]> = {
  lift: [tr('上升中'), tr('下降中')],
  slide: [tr('伸出中'), tr('縮回中')],
  ram: [tr('下降中'), tr('上升中')],
};

export function statusOf(ex: Exercise, sim: Sim): Verdict {
  if (sim.fault) return ['warn', faultText(sim.fault)];
  const pP = sim.bar('PU.P');
  const spill = sim.lpm('RV');
  const cy = ex.rig.cyl;
  if (!cy) {
    if (!sim.pumpOn) return ['off', pP > 2 ? tr('泵停了，管裡還留著 {0} bar 的壓力。實機拆管前一定要先洩壓。', n0(pP)) : tr('泵停著。接好油管後按「啟動」。')];
    if (spill > 0.1) return ['on', tr('溢流閥打開，{0} L/min 回油箱，系統壓力 {1} bar', spill.toFixed(1), n0(pP))];
    return ['on', tr('泵在送油，壓力 {0} bar', n0(pP))];
  }
  const x = sim.mm(cy);
  const v = sim.mmps(cy);
  const full = sim.strokeMm(cy);
  const [out, back] = WORDS[ex.rig.kind] ?? WORDS.slide;
  if (sim.cavitated(`${cy}.A`) || sim.cavitated(`${cy}.B`)) return ['warn', tr('負載拖著缸跑（{0} mm/s），油跟不上，缸裡被抽成真空', n0(Math.abs(v)))];

  if (ex.rig.variant === 'accumulator') {
    const accP = sim.bar('ACC.P');
    const accOil = sim.accOil('ACC');
    if (!sim.pumpOn) {
      if (Math.abs(v) > 2) {
        return ['on', tr('停電/停泵緊急動力：蓄壓器供油推動油壓缸（{0} mm/s，管路 {1} bar）', n0(Math.abs(v)), n0(accP))];
      }
      if (accP > 10 || accOil > 0.05) {
        return ['warn', tr('泵已停止但蓄壓器仍儲能（{0} bar，存油 {1} L）！危險殘壓，必須開洩壓閥方可檢修', n0(accP), accOil.toFixed(2))];
      }
      return ['off', tr('蓄壓器已安全洩壓（0 bar），無殘壓危險，泵已停止。')];
    }
    if (Math.abs(v) > 2) {
      return ['on', tr('{0}，速度 {1} mm/s，管路 {2} bar', v > 0 ? out : back, n0(Math.abs(v)), n0(accP))];
    }
    if (accP >= 45 && accOil > 0.5) {
      return ['on', tr('蓄壓器充壓完成：保壓 {0} bar，存油 {1} L，隨時提供備用動力', n0(accP), accOil.toFixed(2))];
    }
  }

  if (ex.rig.variant === 'electro' && sim.hasElectro()) {
    const el = sim.electro();
    if (!sim.pumpOn) return ['off', tr('泵停著。接好油管後按「啟動」，再按 PB1 啟動按鈕。')];
    if (el.seq2) {
      if (el.signalConflict) {
        return ['warn', tr('訊號重疊衝突！a1（A 伸出）與 b1（B 伸出）同時導通，Y3 與 Y4 對抗卡死（60 bar 溢流發熱）：請啟用「K1 記憶繼電器」')];
      }
      if (!el.limit4 && el.seqStep === 2 && (ex.rig.cyl2 ? sim.mm(ex.rig.cyl2) >= 115 : false)) {
        return ['warn', tr('b1 極限開關未接通！B 缸撞底並頂著溢流閥發熱（{0} kW），無法切換 B−', sim.heatKw().toFixed(2))];
      }
      if (!el.limit3 && el.seqStep === 3 && (ex.rig.cyl2 ? sim.mm(ex.rig.cyl2) <= 2 : false)) {
        return ['warn', tr('b0 極限開關未接通！B 缸已縮回，但 A 缸卡在伸出端無法執行 A−')];
      }
      if (el.seqStep === 1) return ['on', tr('步驟 1/4（A+）：Y1 通電，A 缸夾緊前進中（{0} mm/s）', n0(Math.abs(v)))];
      if (el.seqStep === 2) return ['on', tr('步驟 2/4（B+）：a1 觸發 Y3，B 缸加工前進中（{0} mm/s）', n0(Math.abs(ex.rig.cyl2 ? sim.mmps(ex.rig.cyl2) : 0)))];
      if (el.seqStep === 3) return ['on', tr('步驟 3/4（B−）：b1 切換 K1 記憶繼電器消重疊，Y4 退回 B 缸中')];
      if (el.seqStep === 4) return ['on', tr('步驟 4/4（A−）：b0 觸發 Y2，A 缸鬆開退回原點中')];
      if (el.cycles > 0) return ['on', tr('完成 A+ B+ B− A− 四步循環（共 {0} 次），雙缸停在原點待機', el.cycles)];
      return ['on', el.latch ? tr('待機中（a0、b0 就緒）：K1 記憶繼電器已啟用，按 PB1 啟動 A+ B+ B− A−') : tr('警告：記憶繼電器未啟用（直連模式），執行到 B+ 終點時會發生訊號重疊衝突')];
    }
    if (el.recip) {
      if (!el.limit && x <= 2) {
        return ['warn', tr('LS1（原點 {0} mm）未接通！按 PB1 無法確認原點啟動伸出', n0(el.lsMm))];
      }
      if (!el.limit2 && x >= full - 1) {
        return ['warn', tr('LS2（終點 {0} mm）未接通！滑台撞底並頂著溢流閥發熱（{1} kW）', n0(el.ls2Mm), sim.heatKw().toFixed(2))];
      }
      if (v > 2) {
        return [
          'on',
          el.latch
            ? tr('連續往復中（第 {0} 次）：Y1 伸出 {1} mm/s（目標 LS2：{2} mm）', el.cycles + 1, n0(Math.abs(v)), n0(el.ls2Mm))
            : tr('單次循環伸出中：Y1 保持定位 {0} mm/s（目標 LS2：{1} mm）', n0(Math.abs(v)), n0(el.ls2Mm)),
        ];
      }
      if (v < -2) {
        return [
          'on',
          el.k1
            ? tr('LS2 觸發換向！Y2 縮回中（{0} mm/s），回 LS1 後繼續下一循環', n0(Math.abs(v)))
            : tr('LS2 觸發換向！Y2 縮回中（{0} mm/s），回原點後自動停止', n0(Math.abs(v))),
        ];
      }
      if (x <= 2 && !el.k1) {
        return [
          'on',
          el.cycles > 0
            ? tr('已完成 {0} 次循環，停在原點（0 mm）。切至「連續往復」或再按 PB1 啟動', el.cycles)
            : tr('待機中（0 mm）：確認 LS1、LS2 皆已接通後按 PB1（{0}）', el.latch ? tr('連續往復') : tr('單次循環')),
        ];
      }
    }
    if (el.k1 && Math.abs(v) > 2) {
      return ['on', el.latch ? tr('K1 自保持中：線圈 Y1 通電，滑台伸出 {0} mm/s（目標觸發 LS1：{1} mm）', n0(Math.abs(v)), n0(el.lsMm)) : tr('寸動伸出中（未開自保持）：放開 PB1 就會立即退回')];
    }
    if (!el.k1 && v < -2) {
      return ['on', el.lsTripped ? tr('LS1（{0} mm）已觸發切斷 K1！彈簧復歸自動縮回中（{1} mm/s）', n0(el.lsMm), n0(Math.abs(v))) : tr('線圈 Y1 斷電，彈簧復歸縮回中（{0} mm/s）', n0(Math.abs(v)))];
    }
    if (x >= full - 1 && el.k1 && !el.limit) {
      return ['warn', tr('LS1 極限開關未接通！缸撞到底端並頂在溢流閥（{0} bar），{1} kW 變成熱', n0(pP), sim.heatKw().toFixed(2))];
    }
    if (x >= full - 1 && spill > 0.5) {
      return ['warn', tr('滑台卡在 {0} mm 溢流中（{1} bar）：檢查 K1/LS1 設定或按 PB2 停止', n0(x), n0(pP))];
    }
    if (x <= 1 && !el.k1) {
      return ['on', el.lsTripped ? tr('單次循環完成：已自動退回原點（0 mm），K1/Y1 斷電待機') : tr('待機中（0 mm）：確認 K1 自保持與 LS1 接通後按 PB1')];
    }
  }

  if (ex.rig.variant === 'reducing') {
    const p1 = sim.bar(`${cy}.A`);
    if (!sim.pumpOn) return ['off', tr('泵停著。接好油管後按「啟動」。')];
    if (Math.abs(v) > 2) {
      return ['on', v > 0 ? tr('夾緊缸前進中，速度 {0} mm/s，壓力 {1} bar', n0(Math.abs(v)), n0(p1)) : tr('夾緊缸縮回中，速度 {0} mm/s', n0(Math.abs(v)))];
    }
    if (x > 48) {
      if (p1 > 35) return ['warn', tr('夾緊壓力過高（{0} bar）！工件被夾損變形，請檢查減壓閥', n0(p1))];
      return ['on', tr('減壓閥穩壓夾緊中：主系統 {0} bar，工件夾緊力維持 {1} bar 安全值', n0(pP), n0(p1))];
    }
  }

  if (ex.rig.kind === 'clampDrill' && ex.rig.cyl2) {
    const cy2 = ex.rig.cyl2;
    const v2 = sim.mmps(cy2);
    const p1 = sim.bar(`${cy}.A`);
    const x2 = sim.mm(cy2);
    if (!sim.pumpOn) return ['off', tr('泵停著。接好油管後按「啟動」。')];
    if (Math.abs(v) > 2) {
      return ['on', v > 0 ? tr('夾緊缸前進中，速度 {0} mm/s，壓力 {1} bar', n0(Math.abs(v)), n0(p1)) : tr('雙缸縮回中，速度 {0} mm/s', n0(Math.abs(v)))];
    }
    if (Math.abs(v2) > 2) {
      return ['on', v2 > 0 ? tr('工件已夾緊，順序閥開啟，鑽孔缸進給中（{0} mm/s）', n0(Math.abs(v2))) : tr('鑽孔缸回程中，速度 {0} mm/s', n0(Math.abs(v2)))];
    }
    if (x > 48 && x2 > 140) {
      return ['on', tr('加工完成：工件穩固夾緊（{0} bar），鑽孔到底', n0(p1))];
    }
    if (x > 48 && x2 <= 2) {
      return ['on', tr('工件已夾緊（{0} bar），順序閥待命中', n0(p1))];
    }
  }

  if (Math.abs(v) > 2) {
    const text = tr('{0}，{1} mm/s，A 側 {2} bar', v > 0 ? out : back, n0(Math.abs(v)), n0(sim.bar(`${cy}.A`)));
    return ['on', sim.pumpOn ? text : tr('{0}（泵停著，是負載在推）', text)];
  }
  if (!sim.pumpOn) return ['off', tr('泵停著。接好油管後按「啟動」。')];
  const heat = sim.heatKw();
  const working = Object.keys(ex.levers).some((id) => sim.cmd(id) !== 0);
  const atEnd = x <= 0.5 || x >= full - 0.5;
  if (atEnd && spill > 0.5) return ['on', tr('到底了。油沒地方去，壓力升到溢流閥的設定 {0} bar，{1} kW 變成熱', n0(pP), heat.toFixed(2))];
  if (working && !atEnd) {
    if (spill > 0.5) return ['warn', tr('閥切過去了，缸卻不動：壓力已經頂到溢流閥的設定 {0} bar。不是負載太重，就是另一側的油回不去', n0(pP))];
    return ['warn', tr('閥切過去了，缸卻不動：油沒有送到缸。檢查泵 → 方向閥 → 缸這一路的油管')];
  }
  if (spill > 0.5) return ['on', tr('停在 {0} mm。泵的油全部從溢流閥回油箱，{1} kW 變成熱', n0(x), heat.toFixed(2))];
  return ['on', tr('停在 {0} mm，泵出口 {1} bar', n0(x), n0(pP))];
}
