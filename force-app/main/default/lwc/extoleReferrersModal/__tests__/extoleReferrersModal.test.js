/* eslint-disable @lwc/lwc/no-async-operation, no-await-in-loop */
import { createElement } from 'lwc';
import ExtoleReferrersModal from 'c/extoleReferrersModal';
import getReferrerDetails from '@salesforce/apex/ExtolePersonCardController.getReferrerDetails';

jest.mock(
    'lightning/modal',
    () => {
        const { LightningElement } = require('lwc');
        return { __esModule: true, default: class extends LightningElement {} };
    },
    { virtual: true }
);

jest.mock(
    '@salesforce/apex/ExtolePersonCardController.getReferrerDetails',
    () => ({ default: jest.fn() }),
    { virtual: true }
);

const ref = (i) => ({ personId: `p${i}`, program: 'refer-a-friend' });
const detail = (i) => ({
    personId: `p${i}`,
    displayName: `Referrer ${i}`,
    email: `r${i}@example.com`
});
const refs = (n) => Array.from({ length: n }, (_, i) => ref(i));

const flush = () => new Promise((resolve) => setTimeout(resolve, 0));
async function settle() {
    for (let i = 0; i < 8; i++) await flush();
}

function mount(referrerRefs, loaded = []) {
    const el = createElement('c-extole-referrers-modal', {
        is: ExtoleReferrersModal
    });
    el.referrerRefs = referrerRefs;
    el.loaded = loaded;
    el.forPersonId = 'p_me';
    document.body.appendChild(el);
    return el;
}

const names = (el) =>
    [...el.shadowRoot.querySelectorAll('.referred-by-row')].map((r) =>
        r.textContent.trim()
    );
const buttons = (el) => [...el.shadowRoot.querySelectorAll('lightning-button')];
const range = (el) => el.shadowRoot.querySelector('.pager-range').textContent;

async function search(el, text) {
    const input = el.shadowRoot.querySelector('lightning-input');
    input.value = text;
    input.dispatchEvent(new CustomEvent('change'));
    await settle();
}

beforeEach(() => {
    getReferrerDetails.mockReset();
    getReferrerDetails.mockImplementation(({ personIds }) =>
        Promise.resolve(personIds.map((id) => detail(Number(id.slice(1)))))
    );
});

afterEach(() => {
    while (document.body.firstChild) {
        document.body.removeChild(document.body.firstChild);
    }
});

describe('extoleReferrersModal', () => {
    it('shows ten to a page and loads only what it shows', async () => {
        const el = mount(refs(35));
        await settle();

        expect(names(el)).toHaveLength(10);
        expect(names(el)[0]).toBe('Referrer 0');
        expect(getReferrerDetails).toHaveBeenCalledTimes(1);
        expect(getReferrerDetails.mock.calls[0][0].personIds).toHaveLength(10);
        expect(range(el)).toBe('1–10 of 35');
    });

    it('asks for the rewards earned for this person and shows them', async () => {
        getReferrerDetails.mockImplementation(({ personIds }) =>
            Promise.resolve(
                personIds.map((id) => ({
                    ...detail(Number(id.slice(1))),
                    rewardByProgram: {
                        'refer-a-friend': { state: 'EARNED', amountLabel: '$5' }
                    }
                }))
            )
        );
        const el = mount(refs(2));
        await settle();

        expect(getReferrerDetails.mock.calls[0][0].forPersonId).toBe('p_me');
        const pills = [...el.shadowRoot.querySelectorAll('.reward-pill')];
        expect(pills.map((p) => p.textContent)).toEqual([
            '$5 earned',
            '$5 earned'
        ]);
    });

    it('does not look up referrers the card already loaded', async () => {
        const loaded = Array.from({ length: 10 }, (_, i) => ({
            ...detail(i),
            program: 'refer-a-friend'
        }));
        const el = mount(refs(20), loaded);
        await settle();

        expect(names(el)).toHaveLength(10);
        expect(getReferrerDetails).not.toHaveBeenCalled();
    });

    it('moves to the next page', async () => {
        const el = mount(refs(15));
        await settle();
        buttons(el)[1].click();
        await settle();

        expect(names(el)).toEqual([
            'Referrer 10',
            'Referrer 11',
            'Referrer 12',
            'Referrer 13',
            'Referrer 14'
        ]);
        expect(range(el)).toBe('11–15 of 15');
        expect(buttons(el)[1].disabled).toBe(true);
    });

    it('searches every referrer, loading the ones not yet loaded', async () => {
        const el = mount(refs(25));
        await settle();
        await search(el, 'referrer 23');

        expect(names(el)).toEqual(['Referrer 23']);
        expect(range(el)).toBe('1–1 of 1');
        // Page one (10), then the other fifteen in two calls.
        expect(getReferrerDetails).toHaveBeenCalledTimes(3);
    });

    it('matches on email and says so when nothing matches', async () => {
        const el = mount(refs(12));
        await settle();
        await search(el, 'r7@example');
        expect(names(el)).toEqual(['Referrer 7']);

        await search(el, 'nobody');
        expect(names(el)).toEqual([]);
        expect(el.shadowRoot.querySelector('.empty').textContent).toBe(
            'No referrer matches.'
        );
    });

    it('starts a search on the first page', async () => {
        const el = mount(refs(25));
        await settle();
        buttons(el)[1].click();
        await settle();
        await search(el, '1');

        // 1, 10 to 19 and 21 contain a 1: twelve, so ten on page one.
        expect(range(el)).toBe('1–10 of 12');
        expect(names(el)[0]).toBe('Referrer 1');
    });

    it('goes back to every referrer when the search is cleared', async () => {
        const el = mount(refs(12));
        await settle();
        await search(el, 'referrer 3');
        await search(el, '');

        expect(names(el)).toHaveLength(10);
        expect(range(el)).toBe('1–10 of 12');
    });

    it('shows an error when a call returns nothing', async () => {
        getReferrerDetails.mockImplementation(() => Promise.resolve([]));
        const el = mount(refs(3));
        await settle();

        expect(el.shadowRoot.querySelector('.error-banner').textContent).toBe(
            'Could not load every referrer.'
        );
    });
});
