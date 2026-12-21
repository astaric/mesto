import { en } from './en';
import { sl } from './sl';
import { LANG_KEY, readItem, writeItem } from '../core/storage';
import type { TextKeys } from '../core/names';

/** A shared key (`en.ts` here) or one of a game's (its folder's `en.ts`, declared in `core/names.ts`). */
export type Key = keyof typeof en | keyof TextKeys;
export type Lang = 'sl' | 'en';

/** The shared text, and every game's once `addText` has been called for it. */
export const tables: Record<Lang, Record<string, string>> = { en: { ...en }, sl: { ...sl } };

/** Add a game's text (`addGame` does). */
export function addText(text: Record<Lang, Record<string, string>>): void {
  for (const lang of Object.keys(tables) as Lang[]) {
    for (const [key, value] of Object.entries(text[lang])) {
      if (key in tables[lang]) throw new Error(`two ${lang} texts for ${key}`);
      tables[lang][key] = value;
    }
  }
}
export const LANGS: Lang[] = ['sl', 'en'];
const DEFAULT_LANG: Lang = 'sl';

function isLang(v: unknown): v is Lang { return v === 'sl' || v === 'en'; }

/** `?lang=` in the URL wins (and is remembered), then the saved choice, then the default. */
function detect(): Lang {
  const fromUrl = new URLSearchParams(location.search).get('lang');
  if (isLang(fromUrl)) { writeItem(LANG_KEY, fromUrl); return fromUrl; }
  const saved = readItem(LANG_KEY);
  return isLang(saved) ? saved : DEFAULT_LANG;
}

let lang: Lang = detect();

/** Keep the DOM chrome (html lang, reload button label) in sync with the current language. */
function applyToDom(): void {
  document.documentElement.lang = lang;
  document.getElementById('reload')?.setAttribute('aria-label', t('ui.reload'));
}

export function getLang(): Lang { return lang; }

export function setLang(next: Lang): void {
  lang = next;
  writeItem(LANG_KEY, next);
  applyToDom();
}

/** Translate `key`, replacing `{name}` placeholders with `params.name`. */
export function t(key: Key, params?: Record<string, string | number>): string {
  const s = tables[lang][key] ?? tables.en[key];
  return params ? s.replace(/\{(\w+)\}/g, (m, k: string) => (k in params ? String(params[k]) : m)) : s;
}

applyToDom();
