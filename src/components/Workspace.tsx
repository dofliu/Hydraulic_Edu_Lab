/** 工作台：左邊是題目與引導，中間是實習台，右邊是機台與儀表。 */
import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { Bench, portName } from '../bench/Bench';
import { EXERCISES } from '../exercises';
import { check, circuitFor, guideAt, guideCtx, settingOf, type Work } from '../exercises/run';
import type { Exercise } from '../exercises/types';
import { otherLang, switchLang, tr } from '../i18n';
import { RigView } from '../rig/RigView';
import { RIG_NAME, RIG_THEME, drawRig, type RigState } from '../rig/rigs';
import { statusOf } from '../rig/status';
import { passed, type StepResult } from '../sim/check';
import { Sim } from '../sim/sim';
import type { Comp, PortRef } from '../sim/types';
import { loadDone, loadWork, markDone, saveWork } from '../store';
import { LadderPanel } from './LadderPanel';
import { Trend, type Sample } from './Trend';

type Tab = 'task' | 'bench' | 'rig';

const n0 = (v: number) => (Math.abs(v) < 0.5 ? '0' : v.toFixed(0));

export const Workspace: React.FC<{ ex: Exercise }> = ({ ex }) => {
  const [work, setWork] = useState<Work>(() => loadWork(ex.id));
  const [pump, setPump] = useState(false);
  const [, setFrame] = useState(0);
  const [results, setResults] = useState<StepResult[] | null>(null);
  const [stale, setStale] = useState(false);
  const [checking, setChecking] = useState(false);
  const [done, setDone] = useState(() => Boolean(loadDone()[ex.id]));
  const [cheer, setCheer] = useState(false);
  const [toast, setToast] = useState('');
  const [tab, setTab] = useState<Tab>('bench');
  const [confirm, setConfirm] = useState<'' | 'solution' | 'clear'>('');
  const frameNo = useRef(0);
  const trend = useRef<Sample[]>([]);

  // 油管一改，迴路就重新組一次；缸的位置和手把留在原處
  const before = useRef<Sim | null>(null);
  const sim = useMemo(() => {
    const next = new Sim(circuitFor(ex, work), before.current ?? undefined);
    before.current = next;
    return next;
    // 設定值另外用 sim.set 更新，不用重組
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [ex, work.hoses]);
  const simRef = useRef(sim);
  simRef.current = sim;

  useEffect(() => {
    for (const id of ex.knobs) sim.set(id, settingOf(ex, work, id));
    if (ex.electro) {
      sim.set(ex.electro.latchKey, work.settings[ex.electro.latchKey] ?? 0);
      sim.set(ex.electro.limitKey, work.settings[ex.electro.limitKey] ?? 0);
    }
  }, [sim, ex, work]);
  useEffect(() => {
    sim.setPump(pump);
  }, [sim, pump]);
  useEffect(() => saveWork(ex.id, work), [ex.id, work]);
  useEffect(() => {
    if (!toast) return;
    const id = window.setTimeout(() => setToast(''), 4200);
    return () => window.clearTimeout(id);
  }, [toast]);

  // 模擬跟著真實時間走
  useEffect(() => {
    let last = performance.now();
    let shown = 0;
    let raf = requestAnimationFrame(function loop(now) {
      raf = requestAnimationFrame(loop);
      const dt = Math.min(0.05, (now - last) / 1000);
      last = now;
      const s = simRef.current;
      s.step(dt);
      if (s.fault) setPump(false);
      if (now - shown < 40) return;
      shown = now;
      const list = trend.current;
      list.push({ t: s.t, p: s.bar('PU.P'), x: ex.rig.cyl ? s.mm(ex.rig.cyl) : 0 });
      if (list.length > 500) list.splice(0, list.length - 500);
      frameNo.current += 1;
      setFrame(frameNo.current);
    });
    return () => cancelAnimationFrame(raf);
  }, [ex]);

  const change = useCallback(
    (next: Work, hosesChanged: boolean) => {
      setWork(next);
      setStale(true);
      setConfirm('');
      if (hosesChanged && simRef.current.pumpOn) {
        setPump(false);
        setToast(tr('換油管前要先停泵：已經幫你停下來了。'));
      }
    },
    []
  );

  const live = results !== null && !stale && passed(results);
  const ctx = guideCtx(ex, work, pump, live);
  const at = guideAt(ex, ctx);
  const focus: PortRef[] = at < ex.guide.length ? (ex.guide[at].focus ?? []) : [];
  const [tone, status] = statusOf(ex, sim);
  const cy = ex.rig.cyl;
  const cy2 = ex.rig.cyl2;
  const index = EXERCISES.findIndex((e) => e.id === ex.id);
  const next = EXERCISES[index + 1];

  const runCheck = () => {
    setChecking(true);
    // 先讓「檢查中」畫出來，再開始算
    window.setTimeout(() => {
      const out = check(ex, work);
      setResults(out);
      setStale(false);
      setChecking(false);
      setTab('task');
      if (passed(out)) {
        markDone(ex.id);
        setDone(true);
        setCheer(true);
      }
    }, 40);
  };

  const rigState = (): RigState => {
    const s = simRef.current;
    return {
      kind: ex.rig.kind,
      variant: ex.rig.variant,
      t: performance.now() / 1000,
      pump: s.pumpOn,
      frac: cy ? s.mm(cy) / Math.max(1, s.strokeMm(cy)) : 0,
      mm: cy ? s.mm(cy) : 0,
      mmps: cy ? s.mmps(cy) : 0,
      frac2: cy2 ? s.mm(cy2) / Math.max(1, s.strokeMm(cy2)) : 0,
      mm2: cy2 ? s.mm(cy2) : 0,
      mmps2: cy2 ? s.mmps(cy2) : 0,
      bar2A: cy2 ? s.bar(`${cy2}.A`) : 0,
      bar2B: cy2 && s.has(`${cy2}.B`) ? s.bar(`${cy2}.B`) : 0,
      bar: s.bar('PU.P'),
      barA: cy ? s.bar(`${cy}.A`) : 0,
      barB: cy && s.has(`${cy}.B`) ? s.bar(`${cy}.B`) : 0,
      accOil: s.has('ACC.P') ? s.accOil('ACC') : undefined,
      accBar: s.has('ACC.P') ? s.accBar('ACC') : undefined,
      solenoidOn: ex.electro ? s.relay(ex.electro.solenoid) : undefined,
      limitOn: ex.electro && ex.electro.limits.length > 0 ? s.limitOn(ex.electro.limits[0].id) : undefined,
      relief: s.lpm('RV'),
      load: cy ? Math.abs(ex.loads[cy]?.force ?? 0) : 0,
      fault: Boolean(s.fault),
      cav: cy ? s.cavitated(`${cy}.A`) || s.cavitated(`${cy}.B`) : false,
      zoom: ex.rig.kind === 'slide' ? 1.12 : ex.rig.kind === 'clampDrill' ? 1.15 : 1.3,
    };
  };

  const comp = (id: string): Comp => ex.comps.find((c) => c.id === id)!;
  const setKnob = (id: string, value: number) => {
    const [lo, hi] = comp(id).range ?? [0, 100];
    change({ ...work, settings: { ...work.settings, [id]: Math.max(lo, Math.min(hi, Math.round(value))) } }, false);
  };
  const lever = (id: string, pos: number) => {
    sim.setCmd(id, pos);
    setFrame((frameNo.current += 1));
  };
  const lang = otherLang();
  const theme = RIG_THEME[ex.rig.kind];

  return (
    <div className="ws" data-tab={tab}>
      <header className="ws-top">
        <a className="ws-back" href="#home" aria-label={tr('回題庫')}>
          <span aria-hidden="true">←</span> {tr('題庫')}
        </a>
        <h1>
          <span className="ws-id">{ex.id}</span>
          {ex.title}
          {done && <span className="ws-done">{tr('已通過')}</span>}
        </h1>
        <button type="button" className="ws-lang" lang={lang.lang} title={lang.hint} onClick={() => switchLang(lang.lang)}>
          {lang.label}
        </button>
        <button type="button" className="ws-check" onClick={runCheck} disabled={checking}>
          {checking ? tr('檢查中…') : tr('檢查')}
        </button>
      </header>

      <nav className="ws-tabs" aria-label={tr('切換畫面')}>
        {(
          [
            ['task', tr('題目')],
            ['bench', tr('實習台')],
            ['rig', tr('機台')],
          ] as [Tab, string][]
        ).map(([id, label]) => (
          <button key={id} type="button" aria-pressed={tab === id} onClick={() => setTab(id)}>
            {label}
          </button>
        ))}
      </nav>

      <section className="ws-task" aria-label={tr('題目')}>
        <p className="ws-story">{ex.story}</p>
        <h2>{tr('要做到')}</h2>
        <ul className="ws-goals">
          {ex.goals.map((g) => (
            <li key={g}>{g}</li>
          ))}
        </ul>

        <h2>{tr('一步一步來')}</h2>
        <ol className="ws-guide">
          {ex.guide.map((g, i) => (
            <li key={g.text} className={i < at ? 'done' : i === at ? 'now' : ''} aria-current={i === at ? 'step' : undefined}>
              <span className="mark" aria-hidden="true">
                {i < at ? '✓' : i + 1}
              </span>
              <div>
                <p>{g.text}</p>
                {i === at && g.why && <p className="why">{g.why}</p>}
              </div>
            </li>
          ))}
        </ol>

        {results && (
          <div className={`ws-results${stale ? ' stale' : ''}`} aria-live="polite">
            <h2>
              {tr('檢查結果')}
              {stale ? <small>{tr('接法或設定改過了，要再檢查一次')}</small> : <small className={passed(results) ? 'ok' : 'no'}>{passed(results) ? tr('全部通過') : tr('還沒通過')}</small>}
            </h2>
            {results.map((r) => (
              <div key={r.name} className="ws-result">
                <h3 className={r.ok ? 'ok' : 'no'}>
                  <span aria-hidden="true">{r.ok ? '✓' : '✗'}</span> {r.name}
                </h3>
                {r.findings.map((f) => (
                  <p key={f.text} className={f.ok ? 'ok' : 'no'}>
                    {f.text}
                  </p>
                ))}
              </div>
            ))}
          </div>
        )}

        <h2>{tr('這一題的觀念')}</h2>
        <ul className="ws-notes">
          {ex.notes.map((g) => (
            <li key={g}>{g}</li>
          ))}
        </ul>

        <div className="ws-tools">
          {confirm === 'solution' ? (
            <>
              <span>{tr('會蓋掉你現在的接法。')}</span>
              <button type="button" onClick={() => change({ hoses: ex.solution.hoses.map((x) => ({ ...x })), settings: { ...ex.solution.settings } }, true)}>
                {tr('確定載入')}
              </button>
              <button type="button" onClick={() => setConfirm('')}>
                {tr('取消')}
              </button>
            </>
          ) : confirm === 'clear' ? (
            <>
              <span>{tr('你接的油管會全部拆掉，設定也回到一開始。')}</span>
              <button type="button" onClick={() => change({ hoses: [], settings: {} }, true)}>
                {tr('確定重來')}
              </button>
              <button type="button" onClick={() => setConfirm('')}>
                {tr('取消')}
              </button>
            </>
          ) : (
            <>
              <button type="button" onClick={() => setConfirm('clear')}>
                {tr('全部重來')}
              </button>
              <button type="button" onClick={() => setConfirm('solution')}>
                {tr('看參考接法')}
              </button>
            </>
          )}
        </div>
      </section>

      <section className="ws-bench" aria-label={tr('實習台')}>
        <p className="ws-hint">
          {at < ex.guide.length ? (
            <>
              <b>{tr('第 {0} 步', at + 1)}</b> {ex.guide[at].text}
            </>
          ) : (
            <b>{tr('這一題完成了。')}</b>
          )}
        </p>
        <div className="ws-bench-scroll">
          <Bench
            size={ex.size}
            comps={ex.comps}
            loads={ex.loads}
            fixed={ex.fixed}
            hoses={work.hoses}
            sim={sim}
            frame={frameNo.current}
            settingOf={(id) => settingOf(ex, work, id)}
            focus={focus}
            onConnect={(a, b) => {
              change({ ...work, hoses: [...work.hoses, { a, b }] }, true);
              setToast(tr('接上了：{0} ↔ {1}', portName(ex.comps, a), portName(ex.comps, b)));
            }}
            onRemove={(i) => change({ ...work, hoses: work.hoses.filter((_, k) => k !== i) }, true)}
          />
        </div>
        <p className="ws-swipe">{tr('實習台比螢幕寬，左右滑動可以看到另一半。')}</p>
        <p className="ws-how">{tr('點一個油口，再點另一個油口，就接上一條油管。點油管可以拆掉。同一個油口可以接好幾條。')}</p>
        {ex.electro && (
          <LadderPanel
            latchOn={(work.settings[ex.electro.latchKey] ?? 0) === 1}
            lsMode={work.settings[ex.electro.limitKey] ?? 0}
            startPressed={sim.btn('START')}
            stopPressed={sim.btn('STOP')}
            lsHit={ex.electro.limits.length > 0 && sim.limitOn(ex.electro.limits[0].id)}
            k1On={sim.relay('K1')}
            y1On={sim.relay(ex.electro.solenoid)}
            onToggleLatch={() =>
              change(
                {
                  ...work,
                  settings: {
                    ...work.settings,
                    [ex.electro!.latchKey]: (work.settings[ex.electro!.latchKey] ?? 0) === 1 ? 0 : 1,
                  },
                },
                false
              )
            }
            onCycleLs={() =>
              change(
                {
                  ...work,
                  settings: {
                    ...work.settings,
                    [ex.electro!.limitKey]: ((work.settings[ex.electro!.limitKey] ?? 0) + 1) % 3,
                  },
                },
                false
              )
            }
          />
        )}
      </section>

      <section className="ws-ctl" aria-label={tr('操作面板')}>
        <div className="ctl-group">
          <button
            type="button"
            className={`ctl-pump${pump ? ' on' : ''}`}
            aria-pressed={pump}
            onClick={() => {
              if (sim.fault) {
                // 復歸：重組迴路，壓力歸零
                before.current = null;
                setWork({ ...work, hoses: [...work.hoses] });
                return;
              }
              setPump(!pump);
            }}
          >
            {sim.fault ? tr('復歸') : pump ? tr('停止') : tr('啟動')}
          </button>
        </div>
        {ex.electro && (
          <>
            <div className="ctl-group" role="group" aria-label={tr('電氣按鈕')}>
              <span className="ctl-name">{tr('控制按鈕')}</span>
              <div className="ctl-btn-row">
                <button
                  type="button"
                  className="ctl-start"
                  aria-pressed={sim.btn('START')}
                  onPointerDown={(e) => {
                    e.currentTarget.setPointerCapture?.(e.pointerId);
                    sim.setBtn('START', true);
                    setFrame((frameNo.current += 1));
                  }}
                  onPointerUp={() => {
                    sim.setBtn('START', false);
                    setFrame((frameNo.current += 1));
                  }}
                  onPointerCancel={() => {
                    sim.setBtn('START', false);
                    setFrame((frameNo.current += 1));
                  }}
                  onKeyDown={(e) => {
                    if (e.key === ' ' || e.key === 'Enter') {
                      sim.setBtn('START', true);
                      setFrame((frameNo.current += 1));
                    }
                  }}
                  onKeyUp={() => {
                    sim.setBtn('START', false);
                    setFrame((frameNo.current += 1));
                  }}
                >
                  START
                </button>
                <button
                  type="button"
                  className="ctl-stop"
                  aria-pressed={sim.btn('STOP')}
                  onPointerDown={(e) => {
                    e.currentTarget.setPointerCapture?.(e.pointerId);
                    sim.setBtn('STOP', true);
                    setFrame((frameNo.current += 1));
                  }}
                  onPointerUp={() => {
                    sim.setBtn('STOP', false);
                    setFrame((frameNo.current += 1));
                  }}
                  onPointerCancel={() => {
                    sim.setBtn('STOP', false);
                    setFrame((frameNo.current += 1));
                  }}
                  onKeyDown={(e) => {
                    if (e.key === ' ' || e.key === 'Enter') {
                      sim.setBtn('STOP', true);
                      setFrame((frameNo.current += 1));
                    }
                  }}
                  onKeyUp={() => {
                    sim.setBtn('STOP', false);
                    setFrame((frameNo.current += 1));
                  }}
                >
                  STOP
                </button>
              </div>
            </div>
            <div className="ctl-group" role="group" aria-label={tr('K1 自保持接點')}>
              <span className="ctl-name">{tr('K1 自保持')}</span>
              <div className="ctl-seg">
                <button
                  type="button"
                  aria-pressed={(work.settings[ex.electro.latchKey] ?? 0) === 0}
                  onClick={() => change({ ...work, settings: { ...work.settings, [ex.electro!.latchKey]: 0 } }, false)}
                >
                  {tr('未接')}
                </button>
                <button
                  type="button"
                  aria-pressed={(work.settings[ex.electro.latchKey] ?? 0) === 1}
                  onClick={() => change({ ...work, settings: { ...work.settings, [ex.electro!.latchKey]: 1 } }, false)}
                >
                  {tr('已接')}
                </button>
              </div>
            </div>
            <div className="ctl-group" role="group" aria-label={tr('LS2 極限開關接法')}>
              <span className="ctl-name">{tr('LS2 接法')}</span>
              <div className="ctl-seg">
                {(
                  [
                    [0, tr('未接')],
                    [1, tr('NC 常閉')],
                    [2, tr('NO 常開')],
                  ] as [number, string][]
                ).map(([val, lbl]) => (
                  <button
                    key={val}
                    type="button"
                    aria-pressed={(work.settings[ex.electro!.limitKey] ?? 0) === val}
                    onClick={() => change({ ...work, settings: { ...work.settings, [ex.electro!.limitKey]: val } }, false)}
                  >
                    {lbl}
                  </button>
                ))}
              </div>
            </div>
          </>
        )}
        {Object.entries(ex.levers).map(([id, lv]) => {
          const pos = sim.cmd(id);
          const three = comp(id).kind === 'dcv43';
          return (
            <div className="ctl-group" key={id} role="group" aria-label={comp(id).name}>
              <span className="ctl-name">{comp(id).name}</span>
              {three ? (
                <div className="ctl-seg">
                  <button type="button" aria-pressed={pos === 1} onClick={() => lever(id, 1)}>
                    {lv.plus}
                  </button>
                  <button type="button" aria-pressed={pos === 0} onClick={() => lever(id, 0)}>
                    {tr('中位')}
                  </button>
                  <button type="button" aria-pressed={pos === -1} onClick={() => lever(id, -1)}>
                    {lv.minus}
                  </button>
                </div>
              ) : (
                <button type="button" className="ctl-hold" aria-pressed={pos === 1} onClick={() => lever(id, pos === 1 ? 0 : 1)}>
                  {lv.plus}
                  <small>{pos === 1 ? tr('扳住中，再按一次放開') : tr('放開中')}</small>
                </button>
              )}
            </div>
          );
        })}
        {ex.knobs.map((id) => {
          const c = comp(id);
          const [lo, hi] = c.range ?? [0, 100];
          const v = settingOf(ex, work, id);
          const isPressure = c.kind === 'relief' || c.kind === 'counterbalance' || c.kind === 'sequence' || c.kind === 'reducing';
          const unit = isPressure ? 'bar' : '%';
          return (
            <div className="ctl-group ctl-knob" key={id}>
              <label htmlFor={`knob-${id}`} className="ctl-name">
                {isPressure ? tr('{0}設定', c.name) : tr('{0}開度', c.name)}
              </label>
              <div className="ctl-row">
                <button type="button" aria-label={tr('調小')} onClick={() => setKnob(id, v - 1)}>
                  −
                </button>
                <input id={`knob-${id}`} type="range" min={lo} max={hi} step={1} value={v} onChange={(e) => setKnob(id, Number(e.target.value))} />
                <button type="button" aria-label={tr('調大')} onClick={() => setKnob(id, v + 1)}>
                  +
                </button>
                <output htmlFor={`knob-${id}`}>
                  {v} {unit}
                </output>
              </div>
            </div>
          );
        })}
      </section>

      <section className="ws-rig" aria-label={tr('機台')}>
        <div className="rig-stage">
          <RigView draw={() => drawRig(rigState())} bg={theme.bg} leader={theme.leader} label={RIG_NAME[ex.rig.kind]} />
        </div>
        <p className={`rig-status ${tone}`} role="status">
          {status}
        </p>
        <dl className="rig-meter">
          <div>
            <dt>{tr('系統壓力')}</dt>
            <dd>
              {sim.bar('PU.P').toFixed(1)} <small>bar</small>
            </dd>
          </div>
          <div>
            <dt>{tr('泵送出')}</dt>
            <dd>
              {sim.lpm('PU').toFixed(1)} <small>L/min</small>
            </dd>
          </div>
          <div>
            <dt>{tr('溢流回油箱')}</dt>
            <dd>
              {sim.lpm('RV').toFixed(1)} <small>L/min</small>
            </dd>
          </div>
          <div>
            <dt>{tr('變成熱')}</dt>
            <dd>
              {sim.heatKw().toFixed(2)} <small>kW</small>
            </dd>
          </div>
          {cy && (
            <>
              <div>
                <dt>{tr('缸的位置')}</dt>
                <dd>
                  {n0(sim.mm(cy))} <small>mm</small>
                </dd>
              </div>
              <div>
                <dt>{tr('缸的速度')}</dt>
                <dd>
                  {n0(sim.mmps(cy))} <small>mm/s</small>
                </dd>
              </div>
              <div>
                <dt>{tr('A 側壓力')}</dt>
                <dd>
                  {sim.bar(`${cy}.A`).toFixed(1)} <small>bar</small>
                </dd>
              </div>
              {sim.has(`${cy}.B`) && (
                <div>
                  <dt>{tr('B 側壓力')}</dt>
                  <dd>
                    {sim.bar(`${cy}.B`).toFixed(1)} <small>bar</small>
                  </dd>
                </div>
              )}
            </>
          )}
          {sim.has('ACC.P') && (
            <>
              <div>
                <dt>{tr('蓄壓器壓力')}</dt>
                <dd>
                  {sim.accBar('ACC').toFixed(1)} <small>bar</small>
                </dd>
              </div>
              <div>
                <dt>{tr('蓄壓器存油')}</dt>
                <dd>
                  {sim.accOil('ACC').toFixed(2)} <small>L</small>
                </dd>
              </div>
            </>
          )}
        </dl>
        <Trend samples={trend.current} frame={frameNo.current} stroke={cy ? sim.strokeMm(cy) : 0} />
      </section>

      {toast && (
        <div className="ws-toast" role="status">
          {toast}
        </div>
      )}

      {cheer && (
        <div className="ws-cheer" role="dialog" aria-modal="true" aria-labelledby="cheer-title">
          <div className="cheer-card">
            <div className="cheer-burst" aria-hidden="true">
              {Array.from({ length: 14 }, (_, i) => (
                <i key={i} style={{ '--i': i } as React.CSSProperties} />
              ))}
            </div>
            <p className="cheer-id">{ex.id}</p>
            <h2 id="cheer-title">{tr('過關！')}</h2>
            <p>{ex.title}</p>
            <ul>
              {ex.notes.slice(0, 2).map((g) => (
                <li key={g}>{g}</li>
              ))}
            </ul>
            <div className="cheer-actions">
              <button type="button" onClick={() => setCheer(false)}>
                {tr('留在這一題')}
              </button>
              {next ? (
                <a className="primary" href={`#${next.id}`}>
                  {tr('下一題：{0}', next.title)}
                </a>
              ) : (
                <a className="primary" href="#home">
                  {tr('回題庫')}
                </a>
              )}
            </div>
          </div>
        </div>
      )}

      <footer className="ws-safety">{tr('教學模擬，數值經過簡化，不能當作實機設計或安全依據。真實油壓有高壓噴射與夾壓的危險，實作請照實習工場的規定。')}</footer>
    </div>
  );
};
