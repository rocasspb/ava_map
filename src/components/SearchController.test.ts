import { describe, it, expect, vi, beforeEach, afterEach } from 'vitest';
import { SearchController, type SearchState } from './SearchController';
import type { PlaceResult } from '../services/GeocodingService';

const place = (name: string): PlaceResult => ({ id: name, name, subtitle: '', lng: 1, lat: 2 });

describe('SearchController', () => {
    beforeEach(() => { vi.useFakeTimers(); });
    afterEach(() => { vi.useRealTimers(); });

    const setup = (search: (q: string, s: AbortSignal) => Promise<PlaceResult[]>) => {
        const states: SearchState[] = [];
        const c = new SearchController(search, s => states.push(s), 250);
        return { c, states };
    };

    it('debounces: only the last query within the window is searched', async () => {
        const search = vi.fn().mockResolvedValue([place('Innsbruck')]);
        const { c, states } = setup(search);
        c.setQuery('In'); c.setQuery('Inn'); c.setQuery('Innsb');
        await vi.advanceTimersByTimeAsync(250);
        expect(search).toHaveBeenCalledTimes(1);
        expect(search.mock.calls[0][0]).toBe('Innsb');
        expect(states.at(-1)).toEqual({ status: 'results', results: [place('Innsbruck')] });
    });

    it('goes idle without searching for short queries', async () => {
        const search = vi.fn();
        const { c, states } = setup(search);
        c.setQuery('a');
        await vi.advanceTimersByTimeAsync(500);
        expect(search).not.toHaveBeenCalled();
        expect(states.at(-1)).toEqual({ status: 'idle' });
    });

    it('reports empty and error states', async () => {
        const empty = setup(vi.fn().mockResolvedValue([]));
        empty.c.setQuery('zzzz');
        await vi.advanceTimersByTimeAsync(250);
        expect(empty.states.at(-1)).toEqual({ status: 'empty' });

        const err = setup(vi.fn().mockRejectedValue(new Error('x')));
        err.c.setQuery('abcd');
        await vi.advanceTimersByTimeAsync(250);
        expect(err.states.at(-1)).toEqual({ status: 'error' });
    });

    it('ignores a stale response that arrives after a newer query', async () => {
        let resolveFirst!: (r: PlaceResult[]) => void;
        const search = vi.fn()
            .mockImplementationOnce(() => new Promise<PlaceResult[]>(r => { resolveFirst = r; }))
            .mockResolvedValueOnce([place('Second')]);
        const { c, states } = setup(search);
        c.setQuery('first');
        await vi.advanceTimersByTimeAsync(250);
        c.setQuery('second');
        await vi.advanceTimersByTimeAsync(250);
        resolveFirst([place('First')]);
        await vi.advanceTimersByTimeAsync(0);
        expect(states.at(-1)).toEqual({ status: 'results', results: [place('Second')] });
    });

    it('aborts the in-flight request when the query changes', async () => {
        let signal!: AbortSignal;
        const search = vi.fn().mockImplementation((_q: string, s: AbortSignal) => {
            signal = s; return new Promise<PlaceResult[]>(() => {});
        });
        const { c } = setup(search);
        c.setQuery('first');
        await vi.advanceTimersByTimeAsync(250);
        c.setQuery('x');
        expect(signal.aborted).toBe(true);
    });
});
