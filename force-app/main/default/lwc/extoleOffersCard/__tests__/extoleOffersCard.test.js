/* eslint-disable @lwc/lwc/no-async-operation, no-await-in-loop */
import { createElement } from 'lwc';
import ExtoleOffersCard from 'c/extoleOffersCard';
import { getRecord } from 'lightning/uiRecordApi';
import getOffersData from '@salesforce/apex/ExtolePersonCardController.getOffersData';

jest.mock(
    '@salesforce/apex/ExtolePersonCardController.getOffersData',
    () => ({ default: jest.fn() }),
    { virtual: true }
);

const flush = () => new Promise((resolve) => setTimeout(resolve, 0));
async function settle() {
    for (let i = 0; i < 5; i++) await flush();
}

function mount(objectApiName, props = {}) {
    const el = createElement('c-extole-offers-card', { is: ExtoleOffersCard });
    el.recordId = '001000000000001';
    el.objectApiName = objectApiName;
    Object.assign(el, props);
    document.body.appendChild(el);
    return el;
}

const offers = {
    hasAnyData: true,
    profileUrl: 'https://my.extole.com/profiles/view/p1?client_id=1',
    programs: [
        {
            program: 'simple-offer-test',
            status: 'rewarded',
            reward: {
                state: 'FULFILLED',
                amountLabel: '$5',
                dateEarned: '2026-11-18T08:21:25'
            },
            steps: [
                {
                    name: 'opportunity_closedwon',
                    label: 'Closed Won',
                    dateCompleted: '2026-11-18T08:00:00'
                }
            ]
        },
        { program: 'second-offer', status: 'declined', reward: null, steps: [] }
    ]
};

afterEach(() => {
    while (document.body.firstChild) {
        document.body.removeChild(document.body.firstChild);
    }
    jest.clearAllMocks();
});

describe('extoleOffersCard', () => {
    it('loads the offers for the email on a Lead and shows each program with its reward and steps', async () => {
        getOffersData.mockResolvedValue(offers);
        const el = mount('Lead');
        getRecord.emit({ fields: { Email: { value: 'maple@example.com' } } });
        await settle();

        expect(getOffersData).toHaveBeenCalledWith({
            email: 'maple@example.com'
        });
        expect(el.shadowRoot.querySelector('c-extole-card-header').label).toBe(
            'Extole Offers'
        );
        expect(
            el.shadowRoot.querySelector('c-extole-card-header').profileUrl
        ).toBe('https://my.extole.com/profiles/view/p1?client_id=1');
        expect(
            el.shadowRoot.querySelector('c-extole-card-header').helpText
        ).toContain('red failed');
        const pills = [...el.shadowRoot.querySelectorAll('.program-pill')];
        expect(pills.map((p) => p.textContent)).toEqual([
            'simple-offer-test',
            'second-offer'
        ]);
        const rewards = [...el.shadowRoot.querySelectorAll('.reward-pill')];
        expect(rewards[0].textContent).toContain('$5 sent');
        expect(rewards[0].textContent).toContain('11/18/26');
        expect(rewards[1].textContent).toBe('Reward declined');
        const lists = el.shadowRoot.querySelectorAll('c-extole-milestones');
        expect(lists).toHaveLength(1);
        expect(lists[0].milestones[0].label).toBe('Closed Won');
    });

    it('shows nothing when the person is in no offers', async () => {
        getOffersData.mockResolvedValue({ hasAnyData: false, programs: [] });
        const el = mount('Contact');
        getRecord.emit({ fields: { Email: { value: 'nobody@example.com' } } });
        await settle();

        expect(getOffersData).toHaveBeenCalled();
        expect(el.shadowRoot.querySelector('.offers-card')).toBeNull();
        expect(el.shadowRoot.querySelector('.error-banner')).toBeNull();
    });

    it('says the offers could not be read when there is nothing to show', async () => {
        getOffersData.mockResolvedValue({
            hasAnyData: false,
            offersTruncated: true,
            programs: []
        });
        const el = mount('Contact');
        getRecord.emit({ fields: { Email: { value: 'own@example.com' } } });
        await settle();

        expect(el.shadowRoot.querySelector('.offers-card')).not.toBeNull();
        expect(el.shadowRoot.querySelectorAll('.offer').length).toBe(0);
        expect(el.shadowRoot.querySelector('.truncated-note').textContent).toBe(
            "Couldn't read this person's offers. Try again later."
        );
    });

    it('says some offers may be missing when only part could be read', async () => {
        getOffersData.mockResolvedValue({ ...offers, offersTruncated: true });
        const el = mount('Lead');
        getRecord.emit({ fields: { Email: { value: 'own@example.com' } } });
        await settle();

        expect(el.shadowRoot.querySelectorAll('.offer').length).toBe(2);
        expect(el.shadowRoot.querySelector('.truncated-note').textContent).toBe(
            'Some offers may be missing. Try again later.'
        );
    });

    it('reads the email of a Person Account', async () => {
        getOffersData.mockResolvedValue(offers);
        const el = mount('Account');
        getRecord.emit({
            fields: { PersonEmail: { value: 'person@example.com' } }
        });
        await settle();

        expect(getOffersData).toHaveBeenCalledWith({
            email: 'person@example.com'
        });
        expect(el.shadowRoot.querySelector('.offers-card')).not.toBeNull();
    });

    it('does nothing on a business Account, which has no person email', async () => {
        const el = mount('Account');
        getRecord.emit({ fields: { PersonEmail: { value: null } } });
        await settle();

        expect(getOffersData).not.toHaveBeenCalled();
        expect(el.shadowRoot.querySelector('.offers-card')).toBeNull();
    });

    it('shows the error when the offers cannot be loaded', async () => {
        getOffersData.mockRejectedValue({
            body: { message: 'Callout failed' }
        });
        const el = mount('Lead');
        getRecord.emit({ fields: { Email: { value: 'maple@example.com' } } });
        await settle();

        expect(el.shadowRoot.querySelector('.error-banner').textContent).toBe(
            'Callout failed'
        );
        expect(el.shadowRoot.querySelector('.offers-card')).toBeNull();
    });

    it('renders nothing when disabled', async () => {
        getOffersData.mockResolvedValue(offers);
        const el = mount('Lead', { disabled: true });
        getRecord.emit({ fields: { Email: { value: 'maple@example.com' } } });
        await settle();

        expect(el.shadowRoot.querySelector('.offers-card')).toBeNull();
    });
});
