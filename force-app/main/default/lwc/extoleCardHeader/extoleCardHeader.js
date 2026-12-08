import { LightningElement, api } from 'lwc';
import EXTOLE_MARK from '@salesforce/resourceUrl/extole_mark';

// The title row shared by the Extole record page cards: the Extole mark
// beside the card's name.
export default class ExtoleCardHeader extends LightningElement {
    @api label;

    markUrl = EXTOLE_MARK;
}
