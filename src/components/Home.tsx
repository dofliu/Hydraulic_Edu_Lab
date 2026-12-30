/** 題庫首頁。 */
import React, { useMemo } from 'react';
import { EXERCISES, PLANNED, UNITS } from '../exercises';
import { otherLang, switchLang, tr } from '../i18n';
import { RigView } from '../rig/RigView';
import { RIG_THEME, drawRig, type RigState } from '../rig/rigs';
import { loadDone } from '../store';

/** 首頁的示範：壓床慢慢下壓、快速回升 */
const demo = (): RigState => {
  const t = performance.now() / 1000;
  const k = t % 9;
  const frac = k < 5.5 ? Math.min(1, k / 5) : Math.max(0, 1 - (k - 5.5) / 1.6);
  const down = k < 5;
  const up = k >= 5.5 && k < 7.1;
  return {
    kind: 'ram',
    t,
    pump: true,
    frac,
    mm: frac * 200,
    mmps: down ? 40 : up ? -125 : 0,
    bar: down ? 60 : up ? 32 : 60,
    barA: down ? 60 : 1,
    barB: down ? 129 : up ? 31 : 30,
    relief: down ? 2 : 0,
    load: 1500,
    fault: false,
    cav: false,
  };
};

export const Home: React.FC = () => {
  const done = useMemo(() => loadDone(), []);
  const lang = otherLang();
  const count = EXERCISES.filter((e) => done[e.id]).length;
  const first = EXERCISES.find((e) => !done[e.id]) ?? EXERCISES[0];
  const theme = RIG_THEME.ram;

  return (
    <div className="home">
      <header className="hm-hero">
        <div className="hm-top">
          <a className="hm-brand" href="#home">
            <svg viewBox="0 0 32 32" width="28" height="28" aria-hidden="true">
              <rect width="32" height="32" rx="7" fill="#E2694A" />
              <path d="M7 20h11M18 14v12M18 20h7M7 11h18" stroke="#fff" strokeWidth="3" strokeLinecap="round" fill="none" />
            </svg>
            Hydraulic Edu Lab
          </a>
          <button type="button" className="hm-lang" lang={lang.lang} title={lang.hint} onClick={() => switchLang(lang.lang)}>
            {lang.label}
          </button>
        </div>
        <div className="hm-lead">
          <div className="hm-words">
            <p className="hm-kicker">{tr('油壓實習，打開瀏覽器就能做')}</p>
            <h1>{tr('自己接油管，看機台怎麼動')}</h1>
            <p className="hm-sub">
              {tr('在虛擬實習台上把泵、閥與油壓缸接起來，調壓力、扳手把。迴路照你接的方式計算壓力與流量，機台跟著動；接錯了，它會告訴你錯在哪裡。')}
            </p>
            <div className="hm-cta">
              <a className="primary" href={`#${first.id}`}>
                {count ? tr('接著做 {0}', first.id) : tr('從第一題開始')}
              </a>
              <span>{tr('已通過 {0} / {1} 題', count, EXERCISES.length)}</span>
            </div>
          </div>
          <div className="hm-stage">
            <RigView draw={() => drawRig(demo())} bg={theme.bg} leader={theme.leader} label={tr('示範：壓床慢慢下壓、快速回升')} />
          </div>
        </div>
      </header>

      <main className="hm-main">
        <section className="hm-how" aria-label={tr('怎麼練')}>
          <div>
            <h2>{tr('接')}</h2>
            <p>{tr('元件已經鎖在實習台上。點兩個油口就接上一條油管，符號用的是工程圖上的 ISO 畫法。')}</p>
          </div>
          <div>
            <h2>{tr('試')}</h2>
            <p>{tr('啟動泵、扳手把、調溢流閥與節流閥。油管顏色跟著壓力變，壓力錶、速度、發熱都看得到。')}</p>
          </div>
          <div>
            <h2>{tr('查')}</h2>
            <p>{tr('按「檢查」，系統照步驟操作一遍，量出壓力、速度與位置，逐項告訴你哪裡過了、哪裡沒過、為什麼。')}</p>
          </div>
        </section>

        {UNITS.map((u) => (
          <section className="hm-unit" key={u.id} aria-labelledby={`unit-${u.id}`}>
            <div className="hm-unit-head">
              <h2 id={`unit-${u.id}`}>
                <span>{u.id}</span>
                {u.title}
              </h2>
              <p>{u.text}</p>
            </div>
            <ul className="hm-cards">
              {EXERCISES.filter((e) => e.unit === u.id).map((e) => (
                <li key={e.id}>
                  <a href={`#${e.id}`} className={done[e.id] ? 'done' : ''}>
                    <span className="hm-card-id">
                      {e.id}
                      {done[e.id] && <em>{tr('已通過')}</em>}
                    </span>
                    <strong>{e.title}</strong>
                    <span className="hm-card-text">{e.brief}</span>
                  </a>
                </li>
              ))}
            </ul>
          </section>
        ))}

        <section className="hm-plan" aria-labelledby="plan-title">
          <h2 id="plan-title">{tr('接下來要做的單元')}</h2>
          <p>{tr('下面這些還沒有做出來，先列出來讓你知道整套課程的樣子。')}</p>
          <div className="hm-plan-grid">
            {PLANNED.map((p) => (
              <div key={p.title}>
                <h3>{p.title}</h3>
                <ul>
                  {p.items.map((i) => (
                    <li key={i}>{i}</li>
                  ))}
                </ul>
              </div>
            ))}
          </div>
        </section>
      </main>

      <footer className="hm-foot">
        <p>{tr('教學模擬，數值經過簡化，不能當作實機設計或安全依據。真實油壓有高壓噴射與夾壓的危險，實作請照實習工場的規定。')}</p>
        <p>{tr('進度只存在這台裝置的瀏覽器裡。')}</p>
      </footer>
    </div>
  );
};
