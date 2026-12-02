import { describe, it, expect, vi, beforeEach, afterEach } from 'vitest';
import { RenderScheduler } from './RenderScheduler';

describe('RenderScheduler', () => {
    beforeEach(() => { vi.useFakeTimers(); });
    afterEach(() => { vi.useRealTimers(); });

    it('does not render while the map is moving, and renders once after it settles', async () => {
        const job = vi.fn().mockResolvedValue(undefined);
        const s = new RenderScheduler(job, 150);

        s.moveStart();
        await s.request(); // e.g. a mode change mid-flight: deferred
        expect(job).not.toHaveBeenCalled();

        s.moveEnd();
        await vi.advanceTimersByTimeAsync(149);
        expect(job).not.toHaveBeenCalled();
        await vi.advanceTimersByTimeAsync(1);
        expect(job).toHaveBeenCalledTimes(1);
    });

    it('aborts the render in flight when a movement starts', async () => {
        let signal!: AbortSignal;
        const job = vi.fn().mockImplementation((s: AbortSignal) => { signal = s; return new Promise<void>(() => {}); });
        const s = new RenderScheduler(job, 150);

        void s.request();
        expect(signal.aborted).toBe(false);
        s.moveStart();
        expect(signal.aborted).toBe(true);
    });

    it('a movement that restarts before the settle delay triggers a single render', async () => {
        const job = vi.fn().mockResolvedValue(undefined);
        const s = new RenderScheduler(job, 150);

        s.moveStart(); s.moveEnd();
        await vi.advanceTimersByTimeAsync(100);
        s.moveStart(); s.moveEnd(); // e.g. flyTo's end followed by another move
        await vi.advanceTimersByTimeAsync(1000);

        expect(job).toHaveBeenCalledTimes(1);
    });

    it('a new request replaces (aborts) the render in flight', async () => {
        const signals: AbortSignal[] = [];
        const job = vi.fn().mockImplementation((sig: AbortSignal) => { signals.push(sig); return new Promise<void>(() => {}); });
        const s = new RenderScheduler(job, 150);

        void s.request();
        void s.request();

        expect(signals).toHaveLength(2);
        expect(signals[0].aborted).toBe(true);
        expect(signals[1].aborted).toBe(false);
    });

    it('a moveend that arrives during a render is not dropped', async () => {
        const signals: AbortSignal[] = [];
        const job = vi.fn().mockImplementation((sig: AbortSignal) => { signals.push(sig); return new Promise<void>(() => {}); });
        const s = new RenderScheduler(job, 150);

        void s.request();           // render for the old view in flight
        s.moveStart();              // user searches: flight begins -> cancelled
        s.moveEnd();                // flight ends
        await vi.advanceTimersByTimeAsync(150);

        expect(signals).toHaveLength(2);
        expect(signals[0].aborted).toBe(true);
        expect(signals[1].aborted).toBe(false);
    });

    it('swallows errors from aborted jobs but reports real ones', async () => {
        const err = vi.spyOn(console, 'error').mockImplementation(() => {});
        const s = new RenderScheduler(() => Promise.reject(new Error('boom')), 150);
        await s.request();
        expect(err).toHaveBeenCalledTimes(1);

        err.mockClear();
        const s2 = new RenderScheduler(async (sig) => {
            await Promise.resolve();
            if (sig.aborted) throw new Error('aborted');
        }, 150);
        const p = s2.request();
        s2.moveStart();
        await p;
        expect(err).not.toHaveBeenCalled();
        err.mockRestore();
    });
});
