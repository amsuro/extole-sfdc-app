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
});
