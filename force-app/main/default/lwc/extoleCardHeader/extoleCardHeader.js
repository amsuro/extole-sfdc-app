import { LightningElement, api } from 'lwc';
import EXTOLE_MARK from '@salesforce/resourceUrl/extole_mark';

export default class ExtoleCardHeader extends LightningElement {
    @api label;
    @api helpText;
    @api profileUrl;
    @api personName;

    markUrl = EXTOLE_MARK;

    get linkTitle() {
        return this.personName
            ? `Open ${this.personName} in My Extole`
            : 'Open this person in My Extole';
    }
}
