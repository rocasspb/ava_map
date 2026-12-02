import { en, type TranslationKey } from './en';
import { de } from './de';

export type { TranslationKey };
export const LANGUAGES = ['en', 'de'] as const;
export type Language = typeof LANGUAGES[number];
export type LanguagePreference = 'system' | Language;

const DICTIONARIES: Record<Language, Record<TranslationKey, string>> = { en, de };
const STORAGE_KEY = 'language_preference';
const DEFAULT_LANGUAGE: Language = 'en';

export function isLanguage(value: unknown): value is Language {
    return typeof value === 'string' && (LANGUAGES as readonly string[]).includes(value);
}

export function isPreference(value: unknown): value is LanguagePreference {
    return value === 'system' || isLanguage(value);
}

/** Resolves a preference to a concrete language. "system" uses the first supported browser language. */
export function resolveLanguage(preference: LanguagePreference, browserLanguages: readonly string[]): Language {
    if (preference !== 'system') return preference;
    for (const tag of browserLanguages) {
        const primary = tag.toLowerCase().split('-')[0];
        if (isLanguage(primary)) return primary;
    }
    return DEFAULT_LANGUAGE;
}

function browserLanguages(): readonly string[] {
    if (typeof navigator === 'undefined') return [];
    return navigator.languages?.length ? navigator.languages : [navigator.language].filter(Boolean);
}

function readStoredPreference(): LanguagePreference {
    try {
        const stored = localStorage.getItem(STORAGE_KEY);
        if (isPreference(stored)) return stored;
    } catch { /* storage unavailable */ }
    return 'system';
}

let preference: LanguagePreference = readStoredPreference();
let language: Language = resolveLanguage(preference, browserLanguages());
const listeners = new Set<(lang: Language) => void>();

export function getPreference(): LanguagePreference {
    return preference;
}

export function getLanguage(): Language {
    return language;
}

export function setPreference(next: LanguagePreference): void {
    preference = next;
    try { localStorage.setItem(STORAGE_KEY, next); } catch { /* storage unavailable */ }
    const resolved = resolveLanguage(next, browserLanguages());
    if (resolved === language) return;
    language = resolved;
    if (typeof document !== 'undefined') document.documentElement.lang = language;
    listeners.forEach(cb => cb(language));
}

/** Subscribes to language changes; returns an unsubscribe function. */
export function onLanguageChange(cb: (lang: Language) => void): () => void {
    listeners.add(cb);
    return () => listeners.delete(cb);
}

/** Looks up a translation; falls back to English, then to the key itself. */
export function t(key: TranslationKey): string {
    return DICTIONARIES[language][key] ?? en[key] ?? key;
}

/** Translation for a key built from data (e.g. `danger.${code}`); returns undefined if unknown. */
export function tOptional(key: string): string | undefined {
    const dict = DICTIONARIES[language] as Record<string, string>;
    return dict[key] ?? (en as Record<string, string>)[key];
}

/** Normalizes a data code to a key fragment: "Wind Slab" / "wind slab" / "wind_slab" -> "wind_slab". */
export function normalizeCode(code: string): string {
    return code.trim().toLowerCase().replace(/[\s-]+/g, '_');
}

/** Label for an aspect code (N, NE, ...); the code itself stays the logic key. */
export function aspectLabel(code: string): string {
    return tOptional(`aspect.${code}`) ?? code;
}

/** Applies data-i18n (text) and data-i18n-attr="attr:key" (attributes) inside a root. */
export function applyStaticTranslations(root: ParentNode = document): void {
    root.querySelectorAll<HTMLElement>('[data-i18n]').forEach(el => {
        el.textContent = t(el.dataset.i18n as TranslationKey);
    });
    root.querySelectorAll<HTMLElement>('[data-i18n-attr]').forEach(el => {
        (el.dataset.i18nAttr ?? '').split(',').forEach(pair => {
            const [attr, key] = pair.trim().split(':');
            if (attr && key) el.setAttribute(attr, t(key as TranslationKey));
        });
    });
}

if (typeof document !== 'undefined') document.documentElement.lang = language;
