# VOWELLE Firestore Security Specification

## Phase 0, Admin Operations & Hardening: Data Invariants & Access Policy

### Collections
- `/users/{userId}`: Private member profile containing PII (`email`, `phone`, `name`, `familySummary`, `privacy` settings, `shortlistIds`, `blockedProfileIds`) and optional staff-managed moderation/tier fields (`role`, `accountStatus`, `isVerified`, `verificationStatus`, `verificationNote`, `validUntil`, `adminUpdatedAt`, `adminUpdatedBy`).
  - Subcollections:
    - `/users/{userId}/familyMembers/{memberId}`: Owner-scoped family circle members with strict schema and bounds validation.
    - `/users/{userId}/familyIntros/{introId}`: Owner-scoped family introduction requests with strict schema and bounds validation.
    - `/users/{userId}/notifications/{notifId}`: Owner-scoped notifications.
- `/publicProfiles/{userId}`: Non-PII public discovery projection (`allow read: if true` for landing preview and discovery). Restricted strictly to `allowedPublicProfileKeys()` and MUST NEVER contain `email`, `phone`, `blockedProfileIds`, `shortlistIds`, `role`, `verificationNote`, `adminUpdatedBy`, `adminUpdatedAt`, or `validUntil`.
- `/adminAuditLogs/{logId}`: Append-only audit log for admin and moderator actions (`get`, `list`, `create` for active staff; `update` and `delete` strictly denied).
- `/interests/{interestId}`: Canonical `${senderId}_${receiverId}` member-to-member interest records with role-gated state transitions.
- `/conversations/{conversationId}` (with `/messages/{messageId}`): Canonical sorted `${uidA}__${uidB}` participant-gated 1-on-1 conversations (creation gated on an existing `'mutual'` `/interests` document) and immutable append-only messages.
- All other paths: Explicitly denied by default catch-all rule (`allow read, write: if false;`).

### Ownership, Authentication & Staff RBAC Invariants
1. **Authenticated Users Only (`isSignedIn()`)**: Requires `request.auth != null && request.auth.uid != null && request.auth.uid != ''`.
2. **Staff Role Resolution & Expression-Budget Deduplication (`checkStaffWithRoles()`, `canStaffUpdateWithDoc()`)**:
   - `isAdminStaff()` (`moderator`, `admin`, `superadmin`): Granted when the staff member's `/users/$(request.auth.uid)` document (if present) has `accountStatus in ['active', 'pending_verification']` AND either Firebase Auth custom claims contain `admin == true` or `role in ['moderator', 'admin', 'superadmin']`, OR `/users/$(request.auth.uid)` has `role in ['moderator', 'admin', 'superadmin']`.
   - Full Admin (`admin`, `superadmin`): Granted when `/users/$(request.auth.uid)` (if present) is active AND either custom claims contain `admin == true` or `role in ['admin', 'superadmin']`, OR `/users/$(request.auth.uid)` has `role in ['admin', 'superadmin']`.
   - Suspended or banned staff docs (`accountStatus in ['suspended', 'banned']`) fail staff checks even when custom claims are present, and Branch B explicitly denies self-reactivation from `suspended`/`banned` to `active`.
   - `concierge` and `member` roles are NOT granted `isAdminStaff()` or full admin privileges.
   - Rules helpers use `let` bindings (`data`, `prev`, `affected`, `staffDoc`, `staffPath`, `hasDoc`) and single-lookup staff-doc helpers so all rules evaluations remain well below Firestore's 1000-expression evaluation limit (0 limit errors in emulator tests).
3. **Strict Owner Isolation & Staff Read Access on `/users/{userId}`**:
   - `allow get`: Allowed for `isValidId(userId) && (isOwner(userId) || isAdminStaff())`.
   - `allow list`: Allowed ONLY for `isAdminStaff()`; strictly denied (`false`) for unauthenticated users and regular members so PII cannot be enumerated.
   - `allow create`: Only when `isValidId(userId) && isOwner(userId)`, valid schema (`requiredUserKeys()` present and only `allowedUserKeys()`), `createdAt == request.time`, `updatedAt == request.time`, and privilege-escalation guards pass:
     - `membershipTier == 'essential'`
     - `role` absent or `'member'`
     - `isVerified` absent or `false`
     - `verificationStatus` absent or in `['unverified', 'pending']`
     - `accountStatus` absent or in `['active', 'pending_verification']`
     - `verifications.size() <= 1` and only `'Google Verified Account'` if non-empty
     - `validUntil`, `adminUpdatedAt`, `adminUpdatedBy`, `verificationNote` absent
   - `allow update`:
     - **Branch A (Owner self-update)**: `isValidId(userId) && isOwner(userId)`, `uid` and `createdAt` immutable, `updatedAt == request.time`, and `affectedKeys().hasOnly(mutableUserKeys())` — strictly excluding `membershipTier`, `verifications`, `role`, `accountStatus`, `isVerified`, `verificationStatus`, `verificationNote`, `validUntil`, `adminUpdatedAt`, and `adminUpdatedBy`. Regular members CANNOT self-upgrade `membershipTier` on `/users/{userId}`.
     - **Branch B (Staff moderation / admin tier update)**: Active staff (`isValidId(userId)`), valid schema, `uid` and `createdAt` immutable, `updatedAt == request.time`, `adminUpdatedBy == request.auth.uid`, `adminUpdatedAt == request.time`, cannot suspend/ban own `uid` or reactivate self when suspended/banned, and `affectedKeys().hasOnly(...)`:
       - Moderators: `['isVerified', 'verificationStatus', 'verifications', 'verificationNote', 'accountStatus', 'updatedAt', 'adminUpdatedAt', 'adminUpdatedBy']`.
       - Full admins: Moderator keys plus `['membershipTier', 'validUntil']`. `role` is never mutable from client rules.
   - `allow delete`: Only `isValidId(userId) && isOwner(userId)`.
4. **Member-Owned Family Connect Subcollections (`/users/{userId}/familyMembers/{memberId}` & `/users/{userId}/familyIntros/{introId}`)**:
   - Strictly owner-scoped (`isValidId(userId) && isOwner(userId)` for `read`, `create`, `update`, `delete`; `isValidId(memberId)` / `isValidId(introId)` on writes).
   - `familyMembers/{memberId}` `create`: requires exact keys `['id', 'name', 'relationship', 'contact', 'status', 'permissions']`, `id == memberId`, `name` (1..120), `relationship in ['Mother', 'Father', 'Sister', 'Brother', 'Guardian']`, `contact` (1..180), `status in ['Active', 'Invitation Sent']`, and exact 4-bool `permissions` map (`viewShortlist`, `viewFullProfiles`, `suggestMatches`, `joinIntroductions`). `update` restricts `affectedKeys()` to `['name', 'relationship', 'contact', 'status', 'permissions']` with the same field bounds.
   - `familyIntros/{introId}` `create`: requires exact keys `['id', 'profileId', 'requestedBy', 'proposedDate', 'proposedTime', 'format', 'status', 'sharedFields', 'note']`, `id == introId`, `isValidId(profileId)`, `requestedBy` (1..120), `proposedDate` (1..80), `proposedTime` (1..40), `format in ['Private Video Tea', 'Concierge Facilitated Call', 'In-Person Family Dinner']`, `status in ['Pending', 'Confirmed', 'Declined']`, `sharedFields` list (`<= 10`), and `note` (`<= 500`). `update` restricts `affectedKeys()` to mutable fields with the same bounds.
5. **Non-PII & Anti-Forgery Rules on `/publicProfiles/{userId}`**:
   - `allow read: if true;`
   - `allow create`: Requires `isSignedIn()`, `isValidId(userId)`, `hasAll(['uid', 'name', 'updatedAt'])`, `hasOnly(allowedPublicProfileKeys())`, `incoming().uid == userId`, bounded `name` (1..120), `updatedAt == request.time`, and field bounds on any present optional key (including `photoUrl == '' || photoUrl.matches('^(/|https?://).*')` with `size() <= 500`, rejecting `javascript:` and `data:` URIs).
     - Owners must have `membershipTier` absent, `'essential'`, or matching `/users/$(userId).membershipTier` if `/users/$(userId)` exists (preventing self-escalation while permitting recreation after an admin upgrade), and cannot forge `isVerified == true`, `verificationStatus` outside `['unverified', 'pending']`, `accountStatus` outside `['active', 'pending_verification']`, or `verifications` beyond `['Google Verified Account']`.
     - Moderators (`!isFull`) creating a missing `/publicProfiles/{userId}` document must keep `membershipTier` absent, `'essential'`, or matching `/users/{userId}.membershipTier`.
   - `allow update`: Requires `isSignedIn()`, `isValidId(userId)`, `uid == userId` (immutable if present), `updatedAt == request.time`, `affectedKeys().hasOnly(allowedPublicProfileKeys())`, and validates bounds ONLY on `affectedKeys()` so legacy documents remain updatable.
     - Owners CANNOT mutate `membershipTier`, `verifications`, `isVerified`, `verificationStatus`, or `accountStatus`.
     - Moderators CANNOT mutate `membershipTier`. Only full admins may mutate `membershipTier` on `/publicProfiles/{userId}`.
6. **Audit Trail (`/adminAuditLogs/{logId}`)**:
   - `allow get, create: if isAdminStaff() && isValidId(logId);`
   - `allow list: if isAdminStaff();`
   - `allow update, delete: if false;`
7. **Interests (`/interests/{interestId}`)**:
   - `allow get`: Requires `isSignedIn() && isValidId(interestId)` and either existing document participation (`senderId == uid || receiverId == uid`), OR when `resource == null`, `interestId` matches `^${uid}_[a-zA-Z0-9_-]+$` or `^[a-zA-Z0-9_-]+_${uid}$` so pre-create `getDoc(reverseRef)` checks succeed cleanly without exposing third-party IDs.
   - `allow list`: `isSignedIn() && (existing().senderId == request.auth.uid || existing().receiverId == request.auth.uid)`.
   - `allow create`: `isSignedIn()`, `isValidId(interestId)`, exact keys `['senderId', 'receiverId', 'status', 'createdAt', 'updatedAt']`, `senderId == request.auth.uid`, `isValidId(receiverId)`, `senderId != receiverId`, `interestId == senderId + '_' + receiverId`, `status == 'sent'` ONLY, `createdAt == request.time`, `updatedAt == request.time`.
   - `allow update`: `isSignedIn()`, `isValidId(interestId)`, `affectedKeys().hasOnly(['status', 'updatedAt'])`, `createdAt == existing().createdAt`, `updatedAt == request.time`, and strict role-gated state transitions:
     - Sender (`existing().senderId == request.auth.uid`): `sent -> withdrawn` or `withdrawn -> sent` only.
     - Receiver (`existing().receiverId == request.auth.uid`): `sent -> mutual` or `sent -> declined` only.
   - `allow delete: if false;`
8. **Conversations & Messages (`/conversations/{conversationId}` & `/messages/{messageId}`)**:
   - `/conversations/{conversationId}`:
     - `allow get`: Requires `isSignedIn() && isValidId(conversationId)` and either existing participation (`request.auth.uid in existing().participants`), OR when `resource == null`, `conversationId` matches `^${uid}__[a-zA-Z0-9_-]+$` or `^[a-zA-Z0-9_-]+__${uid}$`.
     - `allow list`: `isSignedIn() && request.auth.uid in existing().participants`.
     - `allow create`: `isSignedIn()`, `isValidId(conversationId)`, exact keys `['participants', 'createdAt', 'updatedAt']`, `participants` is a 2-element list of valid sorted distinct IDs (`participants[0] < participants[1]`), `conversationId == participants[0] + '__' + participants[1]`, `request.auth.uid in participants`, `createdAt == request.time && updatedAt == request.time`, AND requires an existing `'mutual'` `/interests` document for `${p0}_${p1}` or `${p1}_${p0}`.
     - `allow update`: Participant only (`isSignedIn() && isValidId(conversationId) && request.auth.uid in existing().participants`), `affectedKeys().hasOnly(['updatedAt'])`, and `updatedAt == request.time` (blocks participant injection and `createdAt` tampering).
     - `allow delete: if false;`
   - `/conversations/{conversationId}/messages/{messageId}`:
     - `allow read`: `isSignedIn() && isValidId(conversationId)` and conversation exists with `request.auth.uid in get(...).data.participants`.
     - `allow create`: Participant of existing conversation, `isValidId(messageId)`, `keys().hasAll(['senderId', 'text', 'type', 'createdAt'])`, `keys().hasOnly(['senderId', 'text', 'type', 'attachmentName', 'voiceDuration', 'createdAt'])`, `senderId == request.auth.uid`, `text` (1..2000), `type in ['text', 'voice', 'attachment', 'intro']`, optional `attachmentName` (`null` or `<= 200`), optional `voiceDuration` (`null` or `<= 32`), `createdAt == request.time`.
     - `allow update, delete: if false;`

### Anti-Abuse & Payload Bounds
- String fields capped strictly (`name <= 120`, `email <= 180`, `about <= 1200`, `familySummary <= 800`, `photoUrl <= 500`, `verificationNote <= 500`, `text` in messages `1..2000`, `attachmentName <= 200`, `voiceDuration <= 32`, `familyIntros.note <= 500`).
- `photoUrl` on `/publicProfiles` restricted to `''` or `^(/|https?://).*` (`<= 500`), blocking `javascript:` and `data:` payloads.
- Numeric fields bounded (`age >= 18 && age <= 90`, `heightCm >= 120 && heightCm <= 230`).
- Enum fields validated (`lookingFor in ['Bride', 'Groom']`, `managedBy in ['Myself', 'Parent', 'Sibling', 'Guardian']`, `membershipTier in ['essential', 'premium', 'elite']`, `role in ['member', 'moderator', 'concierge', 'admin', 'superadmin']`, `accountStatus in ['active', 'pending_verification', 'suspended', 'banned']`, `verificationStatus in ['unverified', 'pending', 'verified', 'rejected']`, `privacy.profileVisibility in ['Verified Members Only', 'Mutual Matches Only', 'All Members']`, message `type in ['text', 'voice', 'attachment', 'intro']`).
- Optional `validUntil` must be `null` or `timestamp`; `adminUpdatedAt` must be `timestamp`; `adminUpdatedBy` must pass `isValidId`.
- Lists capped (`lifestyle.size() <= 15`, `verifications.size() <= 10`, `blockedProfileIds.size() <= 50`, `shortlistIds.size() <= 50`, `familyIntros.sharedFields.size() <= 10`).

### Dirty Dozen & Security Audit Payloads Checked
1. Unauthenticated read/write to `/users/{uid}` or `/adminAuditLogs/{id}` -> DENIED.
2. Regular member A reading/listing `/users/{userB}` or `/adminAuditLogs` -> DENIED.
3. Creating `/users/{uid}` with `uid: "otherUser"`, `membershipTier: "elite"`, `role: "admin"`, `isVerified: true`, or `verifications: ["Government ID Verified"]` -> DENIED.
4. Owner updating `/users/{uid}` or `/publicProfiles/{uid}` to self-upgrade `membershipTier`, or mutate `uid`, `createdAt`, `role`, `isVerified`, `verificationStatus`, `accountStatus`, `verifications`, `verificationNote`, `validUntil`, `adminUpdatedAt`, or `adminUpdatedBy` -> DENIED.
5. Injecting extra undeclared field (`isAdmin: true`, `superFlag: true`, `extra: 1`) on `/users`, `/publicProfiles`, `/interests`, `/conversations`, `/messages`, `/familyMembers`, or `/familyIntros` -> DENIED via `hasOnly` and `affectedKeys().hasOnly(...)`.
6. Backdating/future-dating `createdAt`, `updatedAt`, or `adminUpdatedAt` -> DENIED (`== request.time`).
7. Oversized `about` (> 1200 chars), `verificationNote` (> 500 chars), `shortlistIds` (> 50 items), or `javascript:`/`data:` `photoUrl` on `/publicProfiles` -> DENIED.
8. Invalid `age` (< 18 or > 90 or string) or malformed `privacy` map -> DENIED.
9. Writing PII (`email`, `phone`, `blockedProfileIds`, `shortlistIds`) or forging `isVerified`/`verifications` on `/publicProfiles/{uid}` as owner -> DENIED.
10. Moderator mutating `membershipTier`/`validUntil`, staff mutating `role` or suspending/banning themselves, or anyone updating/deleting `/adminAuditLogs/{logId}` -> DENIED.
11. Interest forgery: sender creating interest with `status: 'mutual'`, non-canonical ID, or updating `sent -> mutual` without receiver's consent -> DENIED; `getDoc` on non-existent `/interests/{uidA}_{uidB}` by participant -> ALLOWED; by 3rd party -> DENIED.
12. Conversation/message abuse: creating `/conversations/{pairId}` without an existing `'mutual'` `/interests` doc, with unsorted IDs, or injecting a 3rd participant via `update`; spoofing `senderId`, backdating `createdAt`, or updating/deleting `/messages/{messageId}` -> DENIED; 3rd-party reads/writes -> DENIED.
