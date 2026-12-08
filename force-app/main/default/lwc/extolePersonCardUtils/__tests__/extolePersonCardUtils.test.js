import {
    programColors,
    computeInitials,
    formatShortDate,
    describeReward,
    decorateFriend,
    decorateMilestones,
    decorateOffers,
    groupByProgram,
    groupReferrers,
    filterReferrers,
    mergeReferrers,
    detailsArgs,
    attachRewards,
    FRIENDS_HELP_TEXT,
    OFFERS_HELP_TEXT
} from 'c/extolePersonCardUtils';

describe('helpers', () => {
    it('colors are stable per program and always defined', () => {
        for (const name of ['', null, 'a', 'refer-a-friend', 'x'.repeat(500)]) {
            expect(programColors(name)).toBeDefined();
            expect(programColors(name)).toBe(programColors(name));
        }
    });

    it('initials handle odd names', () => {
        expect(computeInitials('')).toBe('?');
        expect(computeInitials('   ')).toBe('?');
        expect(computeInitials('Maria Alvarez')).toBe('MA');
        expect(computeInitials('Cher')).toBe('CH');
    });

    it('dates are short, and bad ones are blank', () => {
        expect(formatShortDate('2026-11-18T08:00:00')).toBe('11/18/26');
        expect(formatShortDate('nope')).toBe('');
        expect(formatShortDate(null)).toBe('');
    });
});

describe('describeReward', () => {
    it('describes each state as one pill the same way everywhere', () => {
        const rewarded = describeReward({
            status: 'rewarded',
            reward: {
                state: 'EARNED',
                amountLabel: '$5',
                dateEarned: '2026-11-18T08:21:25'
            }
        });
        expect(rewarded.status).toBe('rewarded');
        expect(rewarded.text).toBe('$5 earned');
        expect(rewarded.cls).toBe('reward-pill reward-pill-earned');
        expect(rewarded.dateText).toBe('11/18/26');

        expect(describeReward({ status: 'declined' }).text).toBe(
            'Reward declined'
        );
        const declined = describeReward({ status: 'declined' }, '$5');
        expect(declined.text).toBe('$5 declined');
        expect(declined.cls).toBe('reward-pill reward-pill-declined');

        const pending = describeReward({ status: 'pending' }, '$5');
        expect(pending.text).toBe('$5 pending');
        expect(pending.cls).toBe('reward-pill reward-pill-pending');
        expect(pending.dateText).toBe('');
    });

    it('says earned, sent or redeemed to match the reward state', () => {
        const text = (state) =>
            describeReward({
                status: 'rewarded',
                reward: { state, amountLabel: '$5' }
            }).text;
        expect(text('EARNED')).toBe('$5 earned');
        expect(text('FULFILLED')).toBe('$5 sent');
        expect(text('SENT')).toBe('$5 sent');
        expect(text('REDEEMED')).toBe('$5 redeemed');
    });

    it('shows nothing for a pending reward with no known amount', () => {
        expect(describeReward({ status: 'pending' }).text).toBe('');
    });

    it('shows nothing when the status is unknown, even with an amount', () => {
        expect(describeReward({ status: null }, '$5').text).toBe('');
    });

    it('handles a percent and an amount with no label', () => {
        expect(describeReward({ status: 'declined' }, '20%').text).toBe(
            '20% declined'
        );
        expect(
            describeReward({ status: 'rewarded', reward: { state: 'EARNED' } })
                .text
        ).toBe('Reward earned');
    });
});

describe('decorateFriend', () => {
    it('shows an earned reward as a pill with its date', () => {
        const d = decorateFriend({
            personId: 'p1',
            displayName: 'Maria Alvarez',
            program: 'refer-a-friend',
            status: 'rewarded',
            reward: {
                state: 'EARNED',
                amountLabel: '$50',
                dateEarned: '2026-11-18T08:00:00'
            },
            steps: [
                { name: 'a', label: 'Signed Up', dateCompleted: '2026-10-21' }
            ]
        });
        expect(d.rewardStateText).toBe('$50 earned');
        expect(d.rewardDateText).toBe('11/18/26');
        expect(d.status).toBe('rewarded');
        expect(d.avatarIsEarned).toBe(true);
        expect(d.milestones[0].rowClass).toContain('completed');
    });

    it('shows nothing for a friend with no decision and no known amount', () => {
        const d = decorateFriend({
            personId: 'p1',
            email: 'a@example.com',
            status: 'pending'
        });
        expect(d.rewardStateText).toBe('');
        expect(d.displayName).toBe('a@example.com');
        expect(d.program).toBe('unknown');
        expect(d.status).toBe('pending');
        expect(d.hasMilestones).toBe(false);
    });

    it('uses what the program pays for a friend still pending', () => {
        const d = decorateFriend(
            { personId: 'p1', program: 'rf', status: 'pending' },
            { rf: '$10' }
        );
        expect(d.rewardStateText).toBe('$10 pending');
    });

    it('marks a declined friend, using the advocate amount if known', () => {
        const d = decorateFriend(
            { personId: 'p1', program: 'rf', status: 'declined' },
            { rf: '$5' }
        );
        expect(d.rewardStateText).toBe('$5 declined');
        expect(d.avatarIsDeclined).toBe(true);
        expect(
            decorateFriend({ personId: 'p1', status: 'declined' })
                .rewardStateText
        ).toBe('Reward declined');
    });

    it('does not guess a status for a friend whose status is unknown', () => {
        const d = decorateFriend(
            { personId: 'p1', program: 'rf', status: null },
            { rf: '$5' }
        );
        expect(d.rewardStateText).toBe('');
        expect(d.status).toBeNull();
    });

    it('links to the Salesforce record when there is one', () => {
        const d = decorateFriend({
            personId: 'p1',
            sfdcRecordId: '003x',
            sfdcObjectType: 'Contact'
        });
        expect(d.sfdcUrl).toBe('/lightning/r/Contact/003x/view');
        expect(d.isLinked).toBe(true);
    });
});

describe('groupByProgram', () => {
    it('groups friends under their program in first-seen order', () => {
        const groups = groupByProgram([
            { personId: 'a', program: 'one' },
            { personId: 'b', program: 'two' },
            { personId: 'c', program: 'one' }
        ]);
        expect(groups.map((g) => g.program)).toEqual(['one', 'two']);
        expect(groups[0].friends.map((f) => f.key)).toEqual(['a', 'c']);
    });

    it('passes the amounts down to each friend', () => {
        const [g] = groupByProgram(
            [{ personId: 'a', program: 'one', status: 'pending' }],
            { one: '$7' }
        );
        expect(g.friends[0].rewardStateText).toBe('$7 pending');
    });
});

describe('detailsArgs', () => {
    it('turns references into two plain lists that line up', () => {
        expect(
            detailsArgs([
                {
                    personId: 'p1',
                    program: 'one',
                    reward: { amountLabel: '$5' }
                },
                { personId: 'p2' }
            ])
        ).toEqual({ personIds: ['p1', 'p2'], programs: ['one', ''] });
        expect(detailsArgs(undefined)).toEqual({ personIds: [], programs: [] });
    });
});

describe('attachRewards', () => {
    it('puts each reference reward back on its friend', () => {
        const refs = [
            {
                personId: 'p1',
                reward: { amountLabel: '$5' },
                status: 'rewarded'
            },
            { personId: 'p2', reward: null, status: 'declined' }
        ];
        const out = attachRewards(
            [{ personId: 'p1' }, { personId: 'p2' }, { personId: 'p3' }],
            refs
        );
        expect(out[0].reward).toEqual({ amountLabel: '$5' });
        expect(out[0].status).toBe('rewarded');
        expect(out[1].reward).toBeNull();
        expect(out[1].status).toBe('declined');
        expect(out[2].reward).toBeNull();
        expect(out[2].status).toBeNull();
    });
});

describe('groupReferrers', () => {
    it('groups referrers under their program', () => {
        const groups = groupReferrers([
            { personId: 'p1', program: 'a', displayName: 'Ann' },
            { personId: 'p2', program: 'b', email: 'bo@example.com' },
            {
                personId: 'p3',
                program: 'a',
                displayName: 'Cy',
                sfdcRecordId: '003x',
                sfdcObjectType: 'Contact'
            }
        ]);
        expect(groups.map((g) => g.program)).toEqual(['a', 'b']);
        expect(groups[0].referrers.map((r) => r.displayName)).toEqual([
            'Ann',
            'Cy'
        ]);
        expect(groups[0].referrers[1].sfdcUrl).toBe(
            '/lightning/r/Contact/003x/view'
        );
        expect(groups[0].referrers[1].isLinked).toBe(true);
        expect(groups[1].referrers[0].displayName).toBe('bo@example.com');
        expect(groups[1].referrers[0].isLinked).toBe(false);
    });

    it('lists one person once per program', () => {
        const groups = groupReferrers([
            { personId: 'p1', program: 'a', displayName: 'Ann' },
            { personId: 'p1', program: 'b', displayName: 'Ann' }
        ]);
        expect(groups.map((g) => g.referrers[0].key)).toEqual(['p1|a', 'p1|b']);
    });

    it('names a referrer with no name or email Anonymous and a blank program unknown', () => {
        const groups = groupReferrers([{ personId: 'p1' }]);
        expect(groups[0].program).toBe('unknown');
        expect(groups[0].referrers[0].displayName).toBe('Anonymous');
        expect(groupReferrers(undefined)).toEqual([]);
    });
});

describe('mergeReferrers', () => {
    it('puts each loaded name on its reference, and a person in two programs on both', () => {
        const out = mergeReferrers(
            [{ personId: 'p1', displayName: 'Ann', sfdcRecordId: '003x' }],
            [
                { personId: 'p1', program: 'a' },
                { personId: 'p1', program: 'b' },
                { personId: 'p2', program: 'a' }
            ]
        );
        expect(out.map((r) => r.displayName)).toEqual([
            'Ann',
            'Ann',
            undefined
        ]);
        expect(out.map((r) => r.program)).toEqual(['a', 'b', 'a']);
        expect(out[0].sfdcRecordId).toBe('003x');
    });
});

describe('decorateMilestones', () => {
    it('marks a completed step with its date and a not-yet step as pending', () => {
        const rows = decorateMilestones([
            {
                name: 'opportunity_closedwon',
                label: 'Closed Won',
                dateCompleted: '2026-11-18T08:00:00'
            },
            { name: 'payout', label: 'Payout', dateCompleted: null }
        ]);
        expect(rows).toEqual([
            {
                key: 'opportunity_closedwon',
                label: 'Closed Won',
                date: '11/18/26',
                rowClass: 'milestone-row milestone-row-completed'
            },
            {
                key: 'payout',
                label: 'Payout',
                date: null,
                rowClass: 'milestone-row milestone-row-pending'
            }
        ]);
    });

    it('marks a step that failed quality as failed and still shows its date', () => {
        const rows = decorateMilestones([
            {
                name: 'a',
                label: 'A',
                dateCompleted: '2026-10-21T08:00:00',
                failed: true
            },
            {
                name: 'b',
                label: 'B',
                dateCompleted: '2026-10-22T08:00:00',
                failed: false
            },
            { name: 'c', label: 'C', dateCompleted: null, failed: false }
        ]);
        expect(rows.map((r) => r.rowClass)).toEqual([
            'milestone-row milestone-row-failed',
            'milestone-row milestone-row-completed',
            'milestone-row milestone-row-pending'
        ]);
        expect(rows[0].date).toBe('10/21/26');
    });

    it('returns no rows when there are no steps', () => {
        expect(decorateMilestones(null)).toEqual([]);
        expect(decorateMilestones([])).toEqual([]);
    });
});

describe('decorateOffers', () => {
    const closedWon = {
        name: 'opportunity_closedwon',
        label: 'Closed Won',
        dateCompleted: '2026-11-18T08:00:00'
    };

    it('shows a rewarded offer with its amount, date and steps', () => {
        const [offer] = decorateOffers([
            {
                program: 'simple-offer-test',
                status: 'rewarded',
                reward: {
                    state: 'FULFILLED',
                    amountLabel: '$5',
                    dateEarned: '2026-11-18T08:21:25'
                },
                steps: [closedWon]
            }
        ]);
        expect(offer.key).toBe('simple-offer-test');
        expect(offer.program).toBe('simple-offer-test');
        expect(offer.programStyle).toMatch(/^background:.*;color:.*;$/);
        expect(offer.rewardText).toBe('$5 sent');
        expect(offer.rewardClass).toBe('reward-pill reward-pill-earned');
        expect(offer.rewardDateText).toBe('11/18/26');
        expect(offer.hasMilestones).toBe(true);
        expect(offer.milestones[0].date).toBe('11/18/26');
    });

    it('shows a declined offer', () => {
        const [offer] = decorateOffers([
            { program: 'p', status: 'declined', reward: null, steps: [] }
        ]);
        expect(offer.rewardText).toBe('Reward declined');
        expect(offer.rewardClass).toBe('reward-pill reward-pill-declined');
        expect(offer.hasMilestones).toBe(false);
    });

    it('shows no pill for an offer with no decision, and for one whose status is unknown', () => {
        const offers = decorateOffers([
            {
                program: 'a',
                status: 'pending',
                reward: null,
                steps: [closedWon]
            },
            { program: 'b', status: null, reward: null, steps: [closedWon] }
        ]);
        expect(offers.map((o) => o.rewardText)).toEqual(['', '']);
        expect(offers.map((o) => o.hasMilestones)).toEqual([true, true]);
    });

    it('shows what a pending or declined offer pays, and no amount when status is unknown', () => {
        const offers = decorateOffers([
            { program: 'a', status: 'pending', amountLabel: '$5', steps: [] },
            { program: 'b', status: 'declined', amountLabel: '$5', steps: [] },
            { program: 'c', status: null, amountLabel: '$5', steps: [] },
            { program: 'd', status: 'pending', steps: [] }
        ]);
        expect(offers.map((o) => o.rewardText)).toEqual([
            '$5 pending',
            '$5 declined',
            '',
            ''
        ]);
    });

    it('shows the reward given, not the program amount, once rewarded', () => {
        const [offer] = decorateOffers([
            {
                program: 'a',
                status: 'rewarded',
                amountLabel: '$5',
                reward: { state: 'EARNED', amountLabel: '$10' },
                steps: []
            }
        ]);
        expect(offer.rewardText).toBe('$10 earned');
    });

    it('keeps programs apart and returns nothing for no offers', () => {
        const offers = decorateOffers([
            { program: 'a', status: 'pending', steps: [] },
            { program: 'b', status: 'pending', steps: [] }
        ]);
        expect(offers.map((o) => o.key)).toEqual(['a', 'b']);
        expect(decorateOffers(null)).toEqual([]);
    });
});

describe('help text', () => {
    it('explains the step colours on both cards', () => {
        for (const text of [FRIENDS_HELP_TEXT, OFFERS_HELP_TEXT]) {
            expect(text).toContain('Green steps counted');
            expect(text).toContain("red failed Extole's checks");
            expect(text).toContain("hollow haven't happened yet");
        }
        expect(FRIENDS_HELP_TEXT).toContain('People this person referred');
        expect(OFFERS_HELP_TEXT).toContain('not through a referral');
    });
});

describe('groupReferrers rewards', () => {
    const referrer = (extra) => ({
        personId: 'p1',
        program: 'a',
        displayName: 'Ann',
        ...extra
    });

    it('shows what the referrer earned for the referral, in that program', () => {
        const [g] = groupReferrers([
            referrer({
                rewardByProgram: {
                    a: { state: 'FULFILLED', amountLabel: '$5' },
                    b: { state: 'EARNED', amountLabel: '$99' }
                }
            })
        ]);
        const [r] = g.referrers;
        expect(r.rewardText).toBe('$5 sent');
        expect(r.rewardClass).toBe('reward-pill reward-pill-earned');
        expect(r.rewardTitle).toBe('Ann earned this for the referral');
    });

    it('shows nothing when there is no reward in the row program', () => {
        const groups = groupReferrers([
            referrer({}),
            referrer({
                personId: 'p2',
                rewardByProgram: { other: { state: 'EARNED' } }
            })
        ]);
        expect(groups[0].referrers.map((r) => r.rewardText)).toEqual(['', '']);
        expect(groups[0].referrers[0].rewardTitle).toBe('');
    });
});

describe('filterReferrers', () => {
    const list = [
        { displayName: 'Ana Lopez', email: 'ana@x.com', program: 'refer-a' },
        { displayName: 'Bo Chen', email: 'bo@y.com', program: 'vip-club' },
        { displayName: null, email: 'cy@x.com', program: 'refer-a' }
    ];

    it('matches name, email and program, ignoring case', () => {
        expect(filterReferrers(list, 'LOPEZ')).toEqual([list[0]]);
        expect(filterReferrers(list, 'bo@y')).toEqual([list[1]]);
        expect(filterReferrers(list, 'vip')).toEqual([list[1]]);
        expect(filterReferrers(list, 'cy')).toEqual([list[2]]);
    });

    it('needs every word to match', () => {
        expect(filterReferrers(list, 'refer-a x.com')).toEqual([
            list[0],
            list[2]
        ]);
        expect(filterReferrers(list, 'ana vip')).toEqual([]);
    });

    it('returns everyone for a blank search and nothing for no list', () => {
        expect(filterReferrers(list, '  ')).toEqual(list);
        expect(filterReferrers(list, null)).toEqual(list);
        expect(filterReferrers(null, 'a')).toEqual([]);
        expect(filterReferrers(null, '')).toEqual([]);
    });
});
