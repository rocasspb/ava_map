import axios from 'axios';
import {
    AVALANCHE_DATA_SOURCES, REGION_GEOJSON_URLS, REFRESH_INTERVAL_MS,
    SUPPORTED_LANGUAGES, DEFAULT_LANGUAGE, isSupportedLanguage, type Language
} from './config';
import type { CaamlData } from '../src/types/avalanche';

interface Cache<T> {
    data: T | null;
    lastFetchTime: number;
}

export class DataService {
    private avalancheCaches = new Map<Language, Cache<CaamlData>>();
    private regionsCache: Cache<any> = { data: null, lastFetchTime: 0 };

    /** Unsupported or missing languages fall back to the default language. */
    resolveLanguage(lang?: unknown): Language {
        return isSupportedLanguage(lang) ? lang : DEFAULT_LANGUAGE;
    }

    async getAvalancheData(lang?: unknown): Promise<CaamlData> {
        const language = this.resolveLanguage(lang);
        if (this.shouldRefresh(this.avalancheCaches.get(language))) {
            console.log(`Refreshing avalanche data (${language})...`);
            await this.refreshAvalancheData(language);
        }
        const data = this.avalancheCaches.get(language)?.data;
        if (!data) {
            throw new Error('No avalanche data available');
        }
        return data;
    }

    async getRegions(): Promise<any> {
        if (this.shouldRefresh(this.regionsCache)) {
            console.log('Refreshing regions data...');
            await this.refreshRegions();
        }
        if (!this.regionsCache.data) {
            throw new Error('No regions data available');
        }
        return this.regionsCache.data;
    }

    private shouldRefresh(cache: Cache<any> | undefined): boolean {
        return !cache || !cache.data || (Date.now() - cache.lastFetchTime > REFRESH_INTERVAL_MS);
    }

    private async fetchFrenchBulletin() {
        const now = new Date();
        const tomorrow = new Date(now);
        tomorrow.setDate(tomorrow.getDate() + 1);

        const dates = [tomorrow, now];
        
        for (const date of dates) {
            const dateStr = date.toISOString().split('T')[0];
            const url = `https://static.avalanche.report/eaws_bulletins/${dateStr}/${dateStr}-FR.json`;
            try {
                const response = await axios.get<CaamlData>(url);
                console.log(`Fetched French bulletin from ${url}`);
                return response;
            } catch (error) {
                // Continue to next date
            }
        }
        throw new Error('French bulletin not available');
    }

    /** Fetches one source in the requested language, falling back to English if that fails. */
    private async fetchSource(buildUrl: (lang: Language) => string, lang: Language) {
        try {
            return await axios.get<CaamlData>(buildUrl(lang));
        } catch (error) {
            if (lang === DEFAULT_LANGUAGE) throw error;
            console.warn(`Source unavailable in "${lang}", falling back to "${DEFAULT_LANGUAGE}": ${buildUrl(lang)}`);
            return await axios.get<CaamlData>(buildUrl(DEFAULT_LANGUAGE));
        }
    }

    async refreshAvalancheData(lang: Language = DEFAULT_LANGUAGE) {
        try {
            const requests = [
                ...AVALANCHE_DATA_SOURCES.map(build => this.fetchSource(build, lang)),
                this.fetchFrenchBulletin()
            ];
            const results = await Promise.allSettled(requests);

            const successfulResponses = results
                .filter((result): result is PromiseFulfilledResult<any> => result.status === 'fulfilled')
                .map(result => result.value);

            if (successfulResponses.length === 0) {
                throw new Error('All bulletin sources failed to load.');
            }

            const mergedData: CaamlData = successfulResponses[0].data;
            for (let i = 1; i < successfulResponses.length; i++) {
                if (successfulResponses[i].data.bulletins) {
                    mergedData.bulletins.push(...successfulResponses[i].data.bulletins);
                }
            }

            this.avalancheCaches.set(lang, { data: mergedData, lastFetchTime: Date.now() });
            console.log(`Avalanche data refreshed (${lang}).`);
        } catch (error) {
            console.error(`Error refreshing avalanche data (${lang}):`, error);
            throw error;
        }
    }

    private async refreshRegions() {
        try {
            const requests = REGION_GEOJSON_URLS.map(url => axios.get(url));
            const responses = await Promise.all(requests);

            const features = responses.flatMap(res => res.data.features);
            const mergedGeoJSON = {
                type: 'FeatureCollection',
                features: features
            };

            this.regionsCache = {
                data: mergedGeoJSON,
                lastFetchTime: Date.now()
            };
            console.log('Regions data refreshed.');
        } catch (error) {
            console.error('Error refreshing regions data:', error);
            throw error;
        }
    }

    async initialize() {
        console.log('Initializing data service...');
        await Promise.all([
            ...SUPPORTED_LANGUAGES.map(lang => this.refreshAvalancheData(lang)),
            this.refreshRegions()
        ]).catch(err => console.error('Initialization failed (will retry on request):', err));
    }
}

export const dataService = new DataService();
