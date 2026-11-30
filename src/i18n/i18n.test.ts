import { describe, it, expect, beforeEach } from 'vitest';
import { en } from './en';
import { de } from './de';
import { resolveLanguage, setPreference, t, aspectLabel, normalizeCode, getLanguage } from './index';
import { getDangerLabel, getProblemLabel, getFrequencyLabel, PROBLEM_ICONS, DANGER_ICONS } from '../utils/icons';
import { ASPECT_DIRECTIONS, DANGER_LEVEL_VALUES } from '../config';
import { createGenerationRules } from '../utils/data-processing';
import { MODES } from '../config';
import type { CaamlData } from '../types/avalanche';

describe('translation completeness', () => {
    it('has the same keys in en and de, with no empty values', () => {
        expect(Object.keys(de).sort()).toEqual(Object.keys(en).sort());
        for (const dict of [en, de] as Record<string, string>[]) {
            Object.entries(dict).forEach(([k, v]) => expect(v.trim(), k).not.toBe(''));
        }
    });

    it('labels every logic constant (danger levels, aspects, problem types) in both languages', () => {
        const dangerCodes = Object.keys(DANGER_LEVEL_VALUES);
        const problemCodes = Object.keys(PROBLEM_ICONS).filter(k => !k.includes(' '));
        const keys = [
            ...dangerCodes.map(c => `danger.${c}`),
            ...Object.keys(DANGER_ICONS).map(c => `danger.${c}`),
            ...problemCodes.map(c => `problem.${c}`),
            ...ASPECT_DIRECTIONS.map(a => `aspect.${a}`),
        ];
        for (const key of keys) {
            expect(en, key).toHaveProperty([key]);
            expect(de, key).toHaveProperty([key]);
        }
    });
});

describe('language resolution', () => {
    it('uses an explicit preference over the browser language', () => {
        expect(resolveLanguage('de', ['en-US'])).toBe('de');
        expect(resolveLanguage('en', ['de-AT'])).toBe('en');
    });

    it('resolves "system" to the first supported browser language, defaulting to en', () => {
        expect(resolveLanguage('system', ['de-AT', 'en'])).toBe('de');
        expect(resolveLanguage('system', ['fr-FR', 'de-CH'])).toBe('de');
        expect(resolveLanguage('system', ['fr-FR'])).toBe('en');
        expect(resolveLanguage('system', [])).toBe('en');
    });
});

describe('localized labels keep data codes as keys', () => {
    beforeEach(() => setPreference('en'));

    it('shows German names for danger levels, problems and aspects when de is selected', () => {
        setPreference('de');
        expect(getLanguage()).toBe('de');
        expect(getDangerLabel('very_high')).toBe('Sehr groß');
        expect(getDangerLabel('considerable')).toBe('Erheblich');
        expect(getProblemLabel('wind_slab')).toBe('Triebschnee');
        expect(getProblemLabel('Wind Slab')).toBe('Triebschnee'); // display-form input is normalized
        expect(getFrequencyLabel('few')).toBe('Wenige');
        expect(aspectLabel('NE')).toBe('NO');
        expect(t('mode.bulletin')).toBe('Lagebericht');
    });

    it('keeps English names for en, and never shows a raw code', () => {
        expect(getDangerLabel('very_high')).toBe('Very High');
        expect(getProblemLabel('persistent_weak_layers')).toBe('Persistent Weak Layers');
        expect(getDangerLabel('very_high')).not.toContain('_');
    });

    it('falls back gracefully for unknown codes', () => {
        setPreference('de');
        expect(getProblemLabel('some_new_problem')).toBe('Some New Problem');
        expect(getFrequencyLabel('weird')).toBe('weird');
        expect(aspectLabel('XX')).toBe('XX');
    });

    it('normalizes codes', () => {
        expect(normalizeCode('Wind Slab')).toBe('wind_slab');
        expect(normalizeCode(' very-high ')).toBe('very_high');
    });
});

describe('logic does not depend on the display language', () => {
    const bulletin = (lang: string, comment: string) => ({
        bulletins: [{
            publicationTime: '2026-05-14T08:00:00Z',
            validTime: { startTime: '2026-05-14T08:00:00Z', endTime: '2026-05-15T08:00:00Z' },
            regions: [{ name: 'Test', regionID: 'REG-1' }],
            dangerRatings: [{ mainValue: 'considerable', elevation: { lowerBound: '2000' }, validTimePeriod: '24h' }],
            avalancheProblems: [{
                problemType: 'wind_slab', elevation: { lowerBound: 'treeline' }, validTimePeriod: '24h',
                snowpackStability: 'poor', frequency: 'few', avalancheSize: 2, aspects: ['N', 'NE']
            }],
            avalancheActivity: { highlights: comment, comment },
            snowpackStructure: {}, tendency: [], lang
        }]
    } as unknown as CaamlData);

    const geo = {
        type: 'FeatureCollection',
        features: [{ type: 'Feature', properties: { id: 'REG-1' },
            geometry: { type: 'Polygon', coordinates: [[[11, 47], [12, 47], [12, 48], [11, 48], [11, 47]]] } }]
    };

    it('produces identical rules for en and de bulletins except for the text', () => {
        setPreference('en');
        const enRules = createGenerationRules(bulletin('en', 'Wind slabs'), geo, MODES.RISK);
        setPreference('de');
        const deRules = createGenerationRules(bulletin('de', 'Triebschnee'), geo, MODES.RISK);

        const strip = (rules: any[]) => rules.map(r => ({ ...r, properties: { ...r.properties, bulletinText: undefined } }));
        expect(strip(deRules)).toEqual(strip(enRules));
        expect(deRules[0].properties.dangerLevel).toBe('considerable');
        expect(deRules[0].validAspects).toContain('NE'); // code, not "NO"
    });
});
