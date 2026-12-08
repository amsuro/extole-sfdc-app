import { LightningElement, api } from 'lwc';
import EXTOLE_MARK from '@salesforce/resourceUrl/extole_mark';

export default class ExtoleCardHeader extends LightningElement {
    @api label;

    markUrl = EXTOLE_MARK;
}
