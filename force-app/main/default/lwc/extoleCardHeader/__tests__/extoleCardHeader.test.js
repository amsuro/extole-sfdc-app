import { createElement } from 'lwc';
import ExtoleCardHeader from 'c/extoleCardHeader';

describe('c-extole-card-header', () => {
    afterEach(() => {
        while (document.body.firstChild) {
            document.body.removeChild(document.body.firstChild);
        }
    });

    it('shows the Extole mark beside the label', () => {
        const element = createElement('c-extole-card-header', {
            is: ExtoleCardHeader
        });
        element.label = 'Extole Referrals';
        document.body.appendChild(element);

        expect(element.shadowRoot.querySelector('.label').textContent).toBe(
            'Extole Referrals'
        );
        const mark = element.shadowRoot.querySelector('img.mark');
        expect(mark).not.toBeNull();
        expect(mark.getAttribute('src')).toContain('extole_mark');
    });

    it('links to the profile in My Extole when it has one', async () => {
        const element = createElement('c-extole-card-header', {
            is: ExtoleCardHeader
        });
        element.label = 'Extole Referrals';
        element.profileUrl =
            'https://my.extole.com/profiles/view/p1?client_id=1';
        element.personName = 'Maple Wood';
        document.body.appendChild(element);
        await Promise.resolve();

        const link = element.shadowRoot.querySelector('a.profile-link');
        expect(link.getAttribute('href')).toBe(
            'https://my.extole.com/profiles/view/p1?client_id=1'
        );
        expect(link.getAttribute('target')).toBe('_blank');
        expect(link.getAttribute('rel')).toBe('noopener noreferrer');
        expect(link.getAttribute('title')).toBe('Open Maple Wood in My Extole');
        expect(link.textContent).toContain('View profile in Extole');
    });

    it('names no one in the link when it has no name', async () => {
        const element = createElement('c-extole-card-header', {
            is: ExtoleCardHeader
        });
        element.label = 'Extole Offers';
        element.profileUrl = 'https://my.extole.com/profiles/view/p1';
        document.body.appendChild(element);
        await Promise.resolve();

        expect(
            element.shadowRoot
                .querySelector('a.profile-link')
                .getAttribute('title')
        ).toBe('Open this person in My Extole');
    });

    it('shows no link without a profile URL', () => {
        const element = createElement('c-extole-card-header', {
            is: ExtoleCardHeader
        });
        element.label = 'Extole Offers';
        document.body.appendChild(element);

        expect(element.shadowRoot.querySelector('a.profile-link')).toBeNull();
    });

    it('shows a help icon with the text it is given, and none without', async () => {
        const element = createElement('c-extole-card-header', {
            is: ExtoleCardHeader
        });
        element.label = 'Extole Offers';
        document.body.appendChild(element);
        expect(
            element.shadowRoot.querySelector('lightning-helptext')
        ).toBeNull();

        element.helpText = 'What this card shows';
        await Promise.resolve();
        expect(
            element.shadowRoot.querySelector('lightning-helptext').content
        ).toBe('What this card shows');
    });
});
