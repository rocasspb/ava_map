import { SearchController, type SearchFn, type SearchState } from './SearchController';
import type { PlaceResult } from '../services/GeocodingService';
import { t } from '../i18n';

/** Search input + predictive suggestion list. Markup lives in index.html (#place-search). */
export class SearchBox {
    private input: HTMLInputElement;
    private list: HTMLUListElement;
    private status: HTMLElement;
    private clearBtn: HTMLElement;
    private controller: SearchController;
    private results: PlaceResult[] = [];
    private active = -1;

    private onSelect: (p: PlaceResult) => void;

    constructor(root: HTMLElement, search: SearchFn, onSelect: (p: PlaceResult) => void) {
        this.onSelect = onSelect;
        this.input = root.querySelector('input')!;
        this.list = root.querySelector('.search-results')!;
        this.status = root.querySelector('.search-status')!;
        this.clearBtn = root.querySelector('.search-clear')!;
        this.controller = new SearchController(search, s => this.render(s));

        this.input.addEventListener('input', () => {
            this.clearBtn.classList.toggle('hidden', !this.input.value);
            this.controller.setQuery(this.input.value);
        });
        this.input.addEventListener('keydown', e => this.onKey(e));
        this.clearBtn.addEventListener('click', () => { this.input.value = ''; this.reset(); this.input.focus(); });
        this.list.addEventListener('mousedown', e => e.preventDefault()); // keep input focus
        this.list.addEventListener('click', e => {
            const li = (e.target as HTMLElement).closest('li[data-index]') as HTMLElement | null;
            if (li) this.pick(Number(li.dataset.index));
        });
        document.addEventListener('click', e => { if (!root.contains(e.target as Node)) this.hide(); });
        this.input.addEventListener('focus', () => { if (this.results.length) this.list.classList.remove('hidden'); });
    }

    private onKey(e: KeyboardEvent): void {
        if (e.key === 'ArrowDown' || e.key === 'ArrowUp') {
            if (!this.results.length) return;
            e.preventDefault();
            this.list.classList.remove('hidden');
            const n = this.results.length;
            this.setActive((this.active + (e.key === 'ArrowDown' ? 1 : -1) + n) % n);
        } else if (e.key === 'Enter') {
            if (this.results.length) { e.preventDefault(); this.pick(this.active >= 0 ? this.active : 0); }
        } else if (e.key === 'Escape') {
            this.hide();
        }
    }

    private setActive(i: number): void {
        this.active = i;
        this.list.querySelectorAll('li').forEach((li, idx) => {
            li.classList.toggle('active', idx === i);
            li.setAttribute('aria-selected', String(idx === i));
        });
    }

    private pick(i: number): void {
        const p = this.results[i];
        if (!p) return;
        this.input.value = p.name;
        this.hide();
        this.onSelect(p);
    }

    private hide(): void {
        this.list.classList.add('hidden');
        this.status.classList.add('hidden');
    }

    private reset(): void {
        this.controller.clear();
    }

    private render(s: SearchState): void {
        this.results = s.status === 'results' ? s.results : [];
        this.active = -1;
        this.list.replaceChildren();
        const msg = s.status === 'loading' ? t('search.loading')
            : s.status === 'empty' ? t('search.empty')
            : s.status === 'error' ? t('search.error') : '';
        this.status.textContent = msg;
        this.status.classList.toggle('hidden', !msg);
        this.list.classList.toggle('hidden', s.status !== 'results');
        if (s.status !== 'results') return;
        s.results.forEach((p, i) => {
            const li = document.createElement('li');
            li.setAttribute('role', 'option');
            li.dataset.index = String(i);
            const name = document.createElement('span');
            name.className = 'search-result-name';
            name.textContent = p.name;
            li.appendChild(name);
            if (p.subtitle) {
                const sub = document.createElement('span');
                sub.className = 'search-result-sub';
                sub.textContent = p.subtitle;
                li.appendChild(sub);
            }
            this.list.appendChild(li);
        });
    }
}
