import { LightningElement, api } from 'lwc';
import EXTOLE_MARK from '@salesforce/resourceUrl/extole_mark';

// The title row shared by the Extole record page cards: the Extole mark
// beside the card's name, and a link to the person's profile in My Extole
// when there is one.
export default class ExtoleCardHeader extends LightningElement {
    @api label;
    @api helpText;
    @api profileUrl;
    @api personName;

    markUrl = EXTOLE_MARK;

    // The hover text names whose profile the link opens.
    get linkTitle() {
        return this.personName
            ? `Open ${this.personName} in My Extole`
            : 'Open this person in My Extole';
    }
}
