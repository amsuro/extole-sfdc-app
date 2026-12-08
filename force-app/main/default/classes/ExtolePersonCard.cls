public with sharing class ExtolePersonCard {
    public class ShareLink {
        @AuraEnabled
        public String program;
        @AuraEnabled
        public String code;
        @AuraEnabled
        public String link;
    }

    public class Reward {
        @AuraEnabled
        public String state;
        @AuraEnabled
        public String amountLabel;
        @AuraEnabled
        public String dateEarned;
    }

    public class JourneyStep {
        @AuraEnabled
        public String name;
        @AuraEnabled
        public String label;
        @AuraEnabled
        public String dateCompleted;
        // True when the event happened but failed Extole's quality checks.
        @AuraEnabled
        public Boolean failed = false;
    }

    public class Friend {
        @AuraEnabled
        public String personId;
        @AuraEnabled
        public String email;
        @AuraEnabled
        public String displayName;
        @AuraEnabled
        public String program;
        @AuraEnabled
        public Reward reward;
        @AuraEnabled
        public String status;
        @AuraEnabled
        public String sfdcRecordId;
        @AuraEnabled
        public String sfdcObjectType;
        @AuraEnabled
        public List<JourneyStep> steps = new List<JourneyStep>();
    }

    public class FriendRef {
        @AuraEnabled
        public String personId;
        @AuraEnabled
        public String program;
        @AuraEnabled
        public Reward reward;
        // 'rewarded', 'declined' or 'pending'; null when it can't be known
        @AuraEnabled
        public String status;
    }

    public class ReferredBy {
        @AuraEnabled
        public String personId;
        @AuraEnabled
        public String email;
        @AuraEnabled
        public String displayName;
        @AuraEnabled
        public String program;
        @AuraEnabled
        public String sfdcRecordId;
        @AuraEnabled
        public String sfdcObjectType;
        // What this referrer earned for referring the person, by program.
        @AuraEnabled
        public Map<String, Reward> rewardByProgram;
    }

    public class CardData {
        @AuraEnabled
        public String email;
        // The person's Extole id, for reads about them the popups make later.
        @AuraEnabled
        public String personId;
        // Opens this person's profile in My Extole. Null when unknown.
        @AuraEnabled
        public String profileUrl;
        @AuraEnabled
        public String firstName;
        @AuraEnabled
        public String lastName;
        @AuraEnabled
        public List<ShareLink> shareLinks = new List<ShareLink>();
        @AuraEnabled
        public List<Friend> friends = new List<Friend>();
        @AuraEnabled
        public List<FriendRef> friendRefs = new List<FriendRef>();
        @AuraEnabled
        public Integer totalFriends = 0;
        @AuraEnabled
        public Boolean friendsTruncated = false;
        @AuraEnabled
        public Map<String, String> advocateAmounts = new Map<String, String>();
        @AuraEnabled
        public List<ReferredBy> referrers = new List<ReferredBy>();
        @AuraEnabled
        public List<ReferredBy> referrerRefs = new List<ReferredBy>();
        @AuraEnabled
        public Integer totalReferrers = 0;
        @AuraEnabled
        public Boolean hasAnyData = false;
    }

    public class OwnProgram {
        @AuraEnabled
        public String program;
        @AuraEnabled
        public Reward reward;
        @AuraEnabled
        public String status;
        // What the program pays when this person has no reward of their own yet.
        @AuraEnabled
        public String amountLabel;
        @AuraEnabled
        public List<JourneyStep> steps = new List<JourneyStep>();
    }

    public class OffersData {
        @AuraEnabled
        public String email;
        @AuraEnabled
        public String profileUrl;
        @AuraEnabled
        public List<OwnProgram> programs = new List<OwnProgram>();
        @AuraEnabled
        public Boolean hasAnyData = false;
    }

    public class SfdcLink {
        @AuraEnabled
        public String email;
        @AuraEnabled
        public String recordId;
        @AuraEnabled
        public String objectType;
    }
}
