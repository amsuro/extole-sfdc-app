import LightningModal from 'lightning/modal';
import { api } from 'lwc';
import getReferrerDetails from '@salesforce/apex/ExtolePersonCardController.getReferrerDetails';
import {
    groupReferrers,
    referrerKey,
    mergeReferrers,
    filterReferrers
} from 'c/extolePersonCardUtils';

const PAGE_SIZE = 10;

export default class ExtoleReferrersModal extends LightningModal {
    @api referrerRefs = [];
    @api loaded = [];
    @api forPersonId;

    byKey = {};
    query = '';
    page = 0;
    isLoading = false;
    error = null;

    connectedCallback() {
        const byKey = {};
        for (const r of this.loaded || []) byKey[referrerKey(r)] = r;
        this.byKey = byKey;
        this.ensureLoaded();
    }

    get refs() {
        return this.referrerRefs || [];
    }

    // Searching reads names and emails, so only the referrers already loaded
    // can match. Typing loads the rest.
    get matches() {
        const loaded = this.refs
            .map((r) => this.byKey[referrerKey(r)])
            .filter(Boolean);
        return filterReferrers(loaded, this.query);
    }

    get shown() {
        return this.query.trim() ? this.matches : this.refs;
    }

    get total() {
        return this.shown.length;
    }

    get pageItems() {
        const start = this.page * PAGE_SIZE;
        return this.shown.slice(start, start + PAGE_SIZE);
    }

    get groups() {
        return groupReferrers(
            this.pageItems
                .map((r) => this.byKey[referrerKey(r)])
                .filter(Boolean)
        );
    }

    get headerLabel() {
        return `Referred by (${this.refs.length})`;
    }

    get showEmpty() {
        return !this.isLoading && !this.error && this.total === 0;
    }

    get emptyText() {
        return this.query.trim()
            ? 'No referrer matches.'
            : 'No one referred this person.';
    }

    get rangeText() {
        if (this.total === 0) return '0 of 0';
        const start = this.page * PAGE_SIZE + 1;
        const end = Math.min(start + PAGE_SIZE - 1, this.total);
        return `${start}–${end} of ${this.total}`;
    }

    get prevDisabled() {
        return this.page === 0 || this.isLoading;
    }

    get nextDisabled() {
        return (this.page + 1) * PAGE_SIZE >= this.total || this.isLoading;
    }

    handlePrev() {
        this.page -= 1;
        this.ensureLoaded();
    }

    handleNext() {
        this.page += 1;
        this.ensureLoaded();
    }

    handleSearch(event) {
        this.query = event.target.value || '';
        this.page = 0;
        this.ensureLoaded();
    }

    // What has to be loaded: everyone while a search is typed, else the page.
    get missing() {
        const wanted = this.query.trim() ? this.refs : this.pageItems;
        return wanted.filter((r) => !this.byKey[referrerKey(r)]);
    }

    async ensureLoaded() {
        this.error = null;
        if (this.isLoading || this.missing.length === 0) return;
        this.isLoading = true;
        try {
            while (this.missing.length > 0) {
                const asked = this.missing.slice(0, PAGE_SIZE);
                // Each call finishes before the next, which keeps every one
                // under the callout limit.
                // eslint-disable-next-line no-await-in-loop
                const got = await getReferrerDetails({
                    personIds: asked.map((r) => r.personId),
                    forPersonId: this.forPersonId
                });
                if (!got || got.length === 0) {
                    this.error = 'Could not load every referrer.';
                    break;
                }
                const byKey = { ...this.byKey };
                for (const r of mergeReferrers(got, asked))
                    byKey[referrerKey(r)] = r;
                this.byKey = byKey;
            }
        } catch (e) {
            this.error =
                (e && e.body && e.body.message) || 'Could not load referrers.';
        } finally {
            this.isLoading = false;
        }
    }
}
