import type { PlaceResult } from '../services/GeocodingService';
import { MIN_QUERY_LENGTH } from '../services/GeocodingService';

export type SearchState =
    | { status: 'idle' }
    | { status: 'loading' }
    | { status: 'results'; results: PlaceResult[] }
    | { status: 'empty' }
    | { status: 'error' };

export type SearchFn = (query: string, signal: AbortSignal) => Promise<PlaceResult[]>;

/**
 * DOM-free search logic: debounces input, drops stale responses, tracks state.
 * The view subscribes through `onState`.
 */
export class SearchController {
    private timer: ReturnType<typeof setTimeout> | null = null;
    private abort: AbortController | null = null;
    private seq = 0;

    private search: SearchFn;
    private onState: (s: SearchState) => void;
    private debounceMs: number;

    constructor(search: SearchFn, onState: (s: SearchState) => void, debounceMs = 250) {
        this.search = search;
        this.onState = onState;
        this.debounceMs = debounceMs;
    }

    setQuery(query: string): void {
        this.cancelPending();
        const q = query.trim();
        if (q.length < MIN_QUERY_LENGTH) {
            this.onState({ status: 'idle' });
            return;
        }
        const id = ++this.seq;
        this.timer = setTimeout(() => this.run(q, id), this.debounceMs);
    }

    clear(): void {
        this.cancelPending();
        this.onState({ status: 'idle' });
    }

    private cancelPending(): void {
        if (this.timer) clearTimeout(this.timer);
        this.timer = null;
        this.abort?.abort();
        this.abort = null;
        this.seq++;
    }

    private async run(q: string, id: number): Promise<void> {
        this.timer = null;
        this.onState({ status: 'loading' });
        const abort = new AbortController();
        this.abort = abort;
        try {
            const results = await this.search(q, abort.signal);
            if (id !== this.seq) return; // superseded
            this.onState(results.length ? { status: 'results', results } : { status: 'empty' });
        } catch {
            if (id !== this.seq || abort.signal.aborted) return;
            this.onState({ status: 'error' });
        }
    }
}
