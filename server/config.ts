export const SUPPORTED_LANGUAGES = ['en', 'de'] as const;
export type Language = typeof SUPPORTED_LANGUAGES[number];
export const DEFAULT_LANGUAGE: Language = 'en';

export function isSupportedLanguage(value: unknown): value is Language {
    return typeof value === 'string' && (SUPPORTED_LANGUAGES as readonly string[]).includes(value);
}

/** Bulletin sources, one URL builder per source. Only the text language differs; CAAML codes stay English. */
export const AVALANCHE_DATA_SOURCES: ReadonlyArray<(lang: Language) => string> = [
    lang => `https://static.avalanche.report/bulletins/latest/EUREGIO_${lang}_CAAMLv6.json`,
    lang => `https://static.lawinen-warnung.eu/bulletins/latest/AT-05_${lang}_CAAMLv6.json`,
    lang => `https://static.lawinen-warnung.eu/bulletins/latest/AT-08_${lang}_CAAMLv6.json`,
    lang => `https://static.lawinen-warnung.eu/bulletins/latest/DE-BY_${lang}_CAAMLv6.json`,
    lang => `https://aws.slf.ch/api/bulletin/caaml/${lang}/json`,
    lang => `https://bollettini.aineva.it/albina_files/latest/IT-21_${lang}_CAAMLv6.json`,
    lang => `https://bollettini.aineva.it/albina_files/latest/IT-23_${lang}_CAAMLv6.json`,
    lang => `https://bollettini.aineva.it/albina_files/latest/IT-25_${lang}_CAAMLv6.json`,
    lang => `https://bollettini.aineva.it/albina_files/latest/IT-34_${lang}_CAAMLv6.json`,
    lang => `https://bollettini.aineva.it/albina_files/latest/IT-57_${lang}_CAAMLv6.json`,
];

export const REGION_GEOJSON_URLS = [
    'https://regions.avalanches.org/micro-regions/AT-02_micro-regions.geojson.json',
    'https://regions.avalanches.org/micro-regions/AT-03_micro-regions.geojson.json',
    'https://regions.avalanches.org/micro-regions/AT-04_micro-regions.geojson.json',
    'https://regions.avalanches.org/micro-regions/AT-05_micro-regions.geojson.json',
    'https://regions.avalanches.org/micro-regions/AT-06_micro-regions.geojson.json',
    'https://regions.avalanches.org/micro-regions/AT-07_micro-regions.geojson.json',
    'https://regions.avalanches.org/micro-regions/AT-08_micro-regions.geojson.json',
    'https://regions.avalanches.org/micro-regions/DE-BY_micro-regions.geojson.json',
    'https://regions.avalanches.org/micro-regions/CH_micro-regions.geojson.json',
    'https://regions.avalanches.org/micro-regions/FR_micro-regions.geojson.json',
    'https://regions.avalanches.org/micro-regions/IT-21_micro-regions.geojson.json',
    'https://regions.avalanches.org/micro-regions/IT-23_micro-regions.geojson.json',
    'https://regions.avalanches.org/micro-regions/IT-25_micro-regions.geojson.json',
    'https://regions.avalanches.org/micro-regions/IT-32-BZ_micro-regions.geojson.json',
    'https://regions.avalanches.org/micro-regions/IT-32-TN_micro-regions.geojson.json',
    'https://regions.avalanches.org/micro-regions/IT-34_micro-regions.geojson.json',
    'https://regions.avalanches.org/micro-regions/IT-57_micro-regions.geojson.json',
];

export const REFRESH_INTERVAL_MS = 30 * 60 * 1000; // 30 minutes
