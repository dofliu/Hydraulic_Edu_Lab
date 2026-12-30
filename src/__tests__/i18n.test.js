/**
 * 中英文雙語的把關：介面上每一句中文都要包在 tr() 裡、都要有英文，
 * 英文裡不能殘留中文或全形標點，{0} 這類參數要原樣保留。
 */
import { describe, expect, it } from 'vitest';
import { collectKeys } from '../../scripts/i18n-keys.mjs';
import en from '../i18n/en.json';

const CJK = /[\u3000-\u303f\u3400-\u9fff\uff00-\uffef]/;
const slots = (s) => [...s.matchAll(/\{\d+\}/g)].map((m) => m[0]).sort();
const { keys, problems } = collectKeys();

describe('介面文字', () => {
  it('每一句中文都包在 tr() 裡，參數數量也對', () => {
    expect(problems).toEqual([]);
  });

  it('每一句都有英文', () => {
    expect([...keys.keys()].filter((k) => !(k in en))).toEqual([]);
  });

  it('字典裡沒有用不到的句子', () => {
    expect(Object.keys(en).filter((k) => !keys.has(k))).toEqual([]);
  });

  it('英文裡沒有中文字和全形標點，{0} 都保留', () => {
    const bad = [];
    for (const [zh, text] of Object.entries(en)) {
      if (typeof text !== 'string' || !text.trim()) bad.push(`空的：${zh}`);
      else if (CJK.test(text)) bad.push(`還有中文：${text}`);
      else if (slots(zh).join() !== slots(text).join()) bad.push(`參數對不上：${zh} → ${text}`);
    }
    expect(bad).toEqual([]);
  });
});
