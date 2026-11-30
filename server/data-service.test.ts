import { describe, it, expect, vi, beforeEach } from 'vitest';
import axios from 'axios';

vi.mock('axios');
const mockedGet = vi.mocked(axios.get);

import { DataService } from './data-service';
import { AVALANCHE_DATA_SOURCES, isSupportedLanguage } from './config';

const bulletin = (lang: string) => ({ data: { bulletins: [{ lang }] } });

/** Every source answers with a bulletin tagged by the language in its URL; French has no language. */
function answerPerUrlLanguage(failFor: (url: string) => boolean = () => false) {
    mockedGet.mockImplementation(async (url: string) => {
        if (url.includes('eaws_bulletins')) return bulletin('fr');
        if (failFor(url)) throw new Error('404');
        const lang = url.includes('_de_') || url.includes('/de/') ? 'de' : 'en';
        return bulletin(lang);
    });
}

const langsOf = (data: any) => data.bulletins.map((b: any) => b.lang);

describe('DataService language handling', () => {
    beforeEach(() => {
        mockedGet.mockReset();
    });

    it('builds language-specific URLs for every source', () => {
        const de = AVALANCHE_DATA_SOURCES.map(build => build('de'));
        const en = AVALANCHE_DATA_SOURCES.map(build => build('en'));
        expect(de.every(u => u.includes('_de_') || u.includes('/de/'))).toBe(true);
        expect(en.every(u => u.includes('_en_') || u.includes('/en/'))).toBe(true);
    });

    it('validates languages against an allowlist', () => {
        expect(isSupportedLanguage('de')).toBe(true);
        expect(isSupportedLanguage('xx')).toBe(false);
        expect(isSupportedLanguage(['de'])).toBe(false);
        expect(isSupportedLanguage(undefined)).toBe(false);
    });

    it('falls back to en for missing or unsupported languages', () => {
        const svc = new DataService();
        expect(svc.resolveLanguage(undefined)).toBe('en');
        expect(svc.resolveLanguage('klingon')).toBe('en');
        expect(svc.resolveLanguage('de')).toBe('de');
    });

    it('returns German text for lang=de and English for lang=en, cached separately', async () => {
        answerPerUrlLanguage();
        const svc = new DataService();

        const de = await svc.getAvalancheData('de');
        const en = await svc.getAvalancheData('en');

        expect(langsOf(de)).toContain('de');
        expect(langsOf(de)).not.toContain('en');
        expect(langsOf(en)).toContain('en');
        expect(langsOf(en)).not.toContain('de');

        // Second round hits the caches: no extra requests.
        const calls = mockedGet.mock.calls.length;
        await svc.getAvalancheData('de');
        await svc.getAvalancheData('en');
        expect(mockedGet.mock.calls.length).toBe(calls);
    });

    it('serves the default language for an unsupported lang', async () => {
        answerPerUrlLanguage();
        const svc = new DataService();
        const data = await svc.getAvalancheData('xx');
        expect(langsOf(data)).toContain('en');
    });

    it('falls back to the English URL for a source that has no German bulletin', async () => {
        answerPerUrlLanguage(url => url.includes('slf.ch') && url.includes('/de/'));
        const svc = new DataService();

        const de = await svc.getAvalancheData('de');

        expect(mockedGet).toHaveBeenCalledWith(expect.stringContaining('slf.ch/api/bulletin/caaml/en/json'));
        // SLF is still present (as English), the other sources are German.
        expect(langsOf(de)).toContain('en');
        expect(langsOf(de)).toContain('de');
        expect(de.bulletins.length).toBe(AVALANCHE_DATA_SOURCES.length + 1);
    });
});
