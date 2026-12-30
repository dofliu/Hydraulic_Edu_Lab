/** 只看油管怎麼接：哪些油口被油管連在一起。 */
import type { Hose, PortRef } from './types';

/** 回傳一個函式，回答兩個油口是不是被油管（可以隔著好幾條）接在一起 */
export function joiner(hoses: Hose[], tanks: PortRef[] = []): (a: PortRef, b: PortRef) => boolean {
  const parent = new Map<PortRef, PortRef>();
  const find = (r: PortRef): PortRef => {
    const up = parent.get(r);
    if (up === undefined || up === r) return r;
    const root = find(up);
    parent.set(r, root);
    return root;
  };
  for (const h of hoses) parent.set(find(h.a), find(h.b));
  // 油箱符號畫再多個，指的都是同一個油箱
  for (const t of tanks.slice(1)) parent.set(find(t), find(tanks[0]));
  return (a, b) => find(a) === find(b);
}

/** 這個油口上有沒有油管 */
export const plugged = (hoses: Hose[], r: PortRef) => hoses.some((h) => h.a === r || h.b === r);
