/** 存在這台裝置上的東西：每一題的接法、哪些題通過了。 */
import type { Work } from './exercises/run';

const WORK = 'hydedu.work.';
const DONE = 'hydedu.done';

const read = <T,>(key: string, fallback: T): T => {
  try {
    const raw = window.localStorage.getItem(key);
    return raw ? (JSON.parse(raw) as T) : fallback;
  } catch {
    return fallback;
  }
};
const write = (key: string, value: unknown) => {
  try {
    window.localStorage.setItem(key, JSON.stringify(value));
  } catch {
    /* 無痕模式存不進去：這次的進度只留在記憶體裡 */
  }
};

export function loadWork(id: string): Work {
  const w = read<Partial<Work>>(WORK + id, {});
  const hoses = Array.isArray(w.hoses) ? w.hoses.filter((x) => x && typeof x.a === 'string' && typeof x.b === 'string') : [];
  const settings = w.settings && typeof w.settings === 'object' ? (w.settings as Record<string, number>) : {};
  return { hoses, settings };
}
export const saveWork = (id: string, work: Work) => write(WORK + id, work);

/** 通過的題目 → 通過的時間 */
export const loadDone = (): Record<string, number> => read<Record<string, number>>(DONE, {});
export function markDone(id: string): Record<string, number> {
  const done = loadDone();
  if (!done[id]) {
    done[id] = Date.now();
    write(DONE, done);
  }
  return done;
}
