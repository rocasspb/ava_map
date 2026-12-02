import { describe, it, expect, vi } from 'vitest';
import { searchPlaces, toPlaceResult } from './GeocodingService';

const feature = {
    id: 'place.1',
    text: 'Innsbruck',
    place_name: 'Innsbruck, Tyrol, Austria',
    center: [11.39, 47.27],
    bbox: [11.3, 47.2, 11.5, 47.3],
};

describe('GeocodingService', () => {
    it('maps a feature to a PlaceResult with name and subtitle', () => {
        expect(toPlaceResult(feature, 0)).toEqual({
            id: 'place.1', name: 'Innsbruck', subtitle: 'Tyrol, Austria',
            lng: 11.39, lat: 47.27, bbox: [11.3, 47.2, 11.5, 47.3],
        });
    });

    it('drops features without valid coordinates', () => {
        expect(toPlaceResult({ text: 'X', center: [] }, 0)).toBeNull();
        expect(toPlaceResult({ text: 'X', center: [NaN, 1] }, 0)).toBeNull();
    });

    it('queries with autocomplete and limit, returns mapped results', async () => {
        const forward = vi.fn().mockResolvedValue({ features: [feature, { text: 'bad' }] });
        const res = await searchPlaces('  Innsb ', { proximity: [11, 47], language: 'de' }, forward);
        expect(forward).toHaveBeenCalledWith('Innsb', expect.objectContaining({
            autocomplete: true, limit: 8, proximity: [11, 47], language: 'de',
        }));
        expect(res.map(r => r.name)).toEqual(['Innsbruck']);
    });

    it('does not call the API for queries shorter than 2 characters', async () => {
        const forward = vi.fn();
        expect(await searchPlaces(' a ', {}, forward)).toEqual([]);
        expect(forward).not.toHaveBeenCalled();
    });

    it('propagates API errors', async () => {
        const forward = vi.fn().mockRejectedValue(new Error('boom'));
        await expect(searchPlaces('abc', {}, forward)).rejects.toThrow('boom');
    });
});
