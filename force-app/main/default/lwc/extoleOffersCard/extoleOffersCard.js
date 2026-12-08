import { LightningElement, api, wire } from 'lwc';
import { getRecord, getFieldValue } from 'lightning/uiRecordApi';
import getOffersData from '@salesforce/apex/ExtolePersonCardController.getOffersData';
import { decorateOffers, OFFERS_HELP_TEXT } from 'c/extolePersonCardUtils';

import LEAD_EMAIL from '@salesforce/schema/Lead.Email';
import CONTACT_EMAIL from '@salesforce/schema/Contact.Email';

export default class ExtoleOffersCard extends LightningElement {
    @api recordId;
    @api objectApiName;
    @api disabled = false;

    helpText = OFFERS_HELP_TEXT;
    email = null;
    data = null;
    isLoading = false;
    loadError = null;

    get isAccount() {
        return this.objectApiName === 'Account';
    }

    // PersonEmail only exists when Person Accounts is enabled, so it can't be a
    // schema import. A business Account has no PersonEmail and loads nothing.
    get requiredFields() {
        if (this.isAccount) return ['Account.Id'];
        return [this.objectApiName === 'Lead' ? LEAD_EMAIL : CONTACT_EMAIL];
    }

    get optionalFields() {
        return this.isAccount ? ['Account.PersonEmail'] : [];
    }

    @wire(getRecord, {
        recordId: '$recordId',
        fields: '$requiredFields',
        optionalFields: '$optionalFields'
    })
    wiredRecord({ data, error }) {
        if (data) {
            if (this.isAccount) {
                this.email = data.fields.PersonEmail
                    ? data.fields.PersonEmail.value
                    : null;
            } else {
                this.email = getFieldValue(
                    data,
                    this.objectApiName === 'Lead' ? LEAD_EMAIL : CONTACT_EMAIL
                );
            }
            if (this.email) this.load();
        } else if (error) {
            this.loadError = error.body
                ? error.body.message
                : 'Unable to read record.';
        }
    }

    async load() {
        this.isLoading = true;
        this.loadError = null;
        try {
            this.data = await getOffersData({ email: this.email });
        } catch (e) {
            this.loadError =
                (e && e.body && e.body.message) ||
                'Failed to load Extole offers.';
        } finally {
            this.isLoading = false;
        }
    }

    get shouldRender() {
        return (
            !this.isLoading &&
            !!this.data &&
            (this.data.hasAnyData || this.offersTruncated)
        );
    }

    get offersTruncated() {
        return !!(this.data && this.data.offersTruncated);
    }

    get truncatedText() {
        return this.data && this.data.hasAnyData
            ? 'Some offers may be missing. Try again later.'
            : "Couldn't read this person's offers. Try again later.";
    }

    get profileUrl() {
        return this.data && this.data.profileUrl ? this.data.profileUrl : null;
    }

    get offers() {
        return decorateOffers(this.data && this.data.programs);
    }
}
