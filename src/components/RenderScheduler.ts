export type RenderJob = (signal: AbortSignal) => Promise<void>;

/**
 * Decides when the (expensive) raster overlay is recalculated:
 * - any map movement (drag, zoom, flyTo...) cancels the render in flight and defers new ones;
 * - once the movement has ended and settled, the overlay is recalculated once, for the final view;
 * - explicit requests (mode/data changes) run immediately, replacing any render in flight,
 *   unless the map is moving, in which case the recalculation after the move covers them.
 * Jobs get an AbortSignal and must stop (and not apply their result) once it is aborted.
 */
export class RenderScheduler {
    private job: RenderJob;
    private settleMs: number;
    private abort: AbortController | null = null;
    private timer: ReturnType<typeof setTimeout> | null = null;
    private moving = false;

    constructor(job: RenderJob, settleMs = 150) {
        this.job = job;
        this.settleMs = settleMs;
    }

    get isMoving(): boolean {
        return this.moving;
    }

    moveStart(): void {
        this.moving = true;
        this.cancel();
    }

    moveEnd(): void {
        this.moving = false;
        this.clearTimer();
        this.timer = setTimeout(() => {
            this.timer = null;
            void this.run();
        }, this.settleMs);
    }

    /** Recalculate now (no-op while moving: moveEnd will do it). */
    request(): Promise<void> {
        if (this.moving) return Promise.resolve();
        this.clearTimer();
        return this.run();
    }

    cancel(): void {
        this.clearTimer();
        this.abort?.abort();
        this.abort = null;
    }

    private clearTimer(): void {
        if (this.timer) clearTimeout(this.timer);
        this.timer = null;
    }

    private async run(): Promise<void> {
        this.abort?.abort();
        const abort = new AbortController();
        this.abort = abort;
        try {
            await this.job(abort.signal);
        } catch (e) {
            if (!abort.signal.aborted) console.error('Overlay render failed:', e);
        } finally {
            if (this.abort === abort) this.abort = null;
        }
    }
}
