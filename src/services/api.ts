import axios from 'axios';
import type { CaamlData } from '../types/avalanche';
import { API_BASE_URL } from '../config';
import type { Language } from '../i18n';

export class ApiService {
    static async getAvalancheData(lang: Language): Promise<CaamlData> {
        try {
            const response = await axios.get<CaamlData>(`${API_BASE_URL}/avalanche-data`, { params: { lang } });
            return response.data;
        } catch (error) {
            console.error('Error fetching avalanche data:', error);
            throw error;
        }
    }

    static async getRegionsGeoJSON(): Promise<any> {
        try {
            const response = await axios.get(`${API_BASE_URL}/regions`);
            return response.data;
        } catch (error) {
            console.error('Error fetching regions GeoJSON:', error);
            throw error;
        }
    }
}
