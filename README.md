# PARINAY — Luxury Global Matrimony Platform

**Live Application:** https://matrimony-ac10b.web.app  
**Admin Console:** https://matrimony-ac10b.web.app/app/admin

PARINAY is a production-ready, multilingual matrimony and concierge matchmaking platform built with **React + TypeScript + Vite**, **Firebase (Auth, Cloud Firestore, Hosting, Security Rules)**, and **Cloudinary**.

---

## System & Feature Flowchart

```mermaid
flowchart TD
    A["Visitor Opens PARINAY"] --> B["Landing Page\nLive Profiles · Master Data · Region Pricing"]
    B --> C{"Auth / Onboarding"}
    C -->|New Member| D["5-Step Onboarding Flow\nProfile · Preferences · Photo Upload"]
    C -->|Existing Member| E["Firebase Sign In\nEmail / Google"]
    D --> F["Member App"]
    E --> F

    F --> G["Discover Feed\nDaily · New · Featured · Active"]
    F --> H["Search & 11-Point Filters\nAge · Height · Religion · Mother Tongue · City"]
    F --> I["Matches & Interests\nSent · Received · Mutual · Shortlist"]
    F --> J["Real-Time Chats\nUnlocked on Mutual Match + Concierge Intros"]
    F --> K["AI Match Assistant\nCompatibility Score · Breakdown · Starters"]
    F --> L["Family Connect Suite\nInvite Family · Granular Permissions · Intro Scheduling"]
    F --> M["My Profile & Privacy\nPhoto Moderation · Verification · Blocked List"]
    F --> N["Membership & Pricing\nIndia INR ₹ · UK GBP £ · EU EUR € · Global USD $"]

    N --> N1["Essential (Free)\n5 Daily · 3 Interests · 1 Family Member"]
    N --> N2["Premium\nUnlimited · 11 Filters · AI Breakdown · 5 Family"]
    N --> N3["Elite Atelier\nConcierge · Invisible Mode · Unlimited Family"]
    N --> N4["Checkout Preview\nUPI · Card · NetBanking (Razorpay Ready)"]

    F -->|Staff Role: Moderator / Admin / Superadmin| O["Admin Console (/app/admin)"]
    O --> O1["1. Members\nVerify · Suspend · Tier · Superadmin Role"]
    O --> O2["2. Analytics\nLive Metrics · Tier & Match Insights"]
    O --> O3["3. Photo Moderation\nApprove / Reject Member Photos"]
    O --> O4["4. Master Data\nDynamic Religions · Cities · Professions"]
    O --> O5["5. Concierge Matchmaking\nFacilitated Introductions"]
    O --> O6["6. Audit Logs\nImmutable Admin Action Trail"]
```

---

## Key Features

### 1. Member Experience
- **Dynamic Landing Page & Discovery**: Live `/publicProfiles` and `/masterData` integration with curated tabs (`Daily Recommendations`, `New Profiles`, `Featured Matches`, `Recently Active`).
- **11-Point International Search**: Filter by Age, Height, Country, City, Religion, Mother Tongue, Education, Profession, Marital Status, Diet, and Lifestyle.
- **Mutual Interest & Real-Time Chat**: Send, accept, decline, or withdraw interests. Private real-time messaging unlocks upon mutual interest, plus concierge-facilitated introductions.
- **AI Match Assistant**: Compatibility scoring, dimension-by-dimension breakdowns, shared values, and conversation starters.
- **Family Connect Suite**: Invite family members with granular permissions (`viewShortlist`, `viewFullProfiles`, `suggestMatches`, `joinIntroductions`) and schedule family introductions.
- **Privacy & Photo Protection**: Private gallery locking until mutual interest, profile visibility controls, and photo moderation status tracking.

### 2. Membership Plans & Country-Based Pricing
Pricing automatically adapts to the member's country/region (**India -> `INR ₹`**, **UK -> `GBP £`**, **Eurozone -> `EUR €`**, **Global -> `USD $`**), with a temporary Razorpay-style Checkout Preview (`UPI`, `Card`, `NetBanking`) ready for live Razorpay + backend wiring:

| Feature | Essential (Free) | Premium | Elite Atelier |
| :--- | :--- | :--- | :--- |
| **Daily Curated Recommendations** | Up to 5 / day | Unlimited | Hand-Curated Unlimited |
| **Active Interests** | Up to 3 | Unlimited | Unlimited |
| **Search Filters** | Standard (Query, Age) | All 11 Criteria | All 11 Criteria + Concierge |
| **AI Compatibility Insights** | Summary Score | Full Breakdown | AI + Human Review |
| **Family Connect Members** | 1 Member | Up to 5 Members | Unlimited + Facilitated Intros |
| **Discretion & Privacy** | Standard Privacy | Photo Protection | Full Invisible Mode |

### 3. Admin & Moderation Console (`/app/admin`)
Role-based access control (`superadmin`, `admin`, `moderator`) backed by `firestore.rules`:
1. **Members**: Verify profiles, manage account status, update membership tiers, and assign staff roles.
2. **Analytics**: Live member counts, moderation queue, tier distribution, match rate, and 24h conversation metrics.
3. **Photo Moderation**: Approve or reject member photos with moderation notes.
4. **Master Data**: Full CRUD for dynamic dropdown taxonomies (`religion`, `motherTongue`, `diet`, `profession`, `education`, `country`, `city`, `lifestyle`).
5. **Concierge Matchmaking**: Create and track concierge-facilitated introductions.
6. **Audit Logs**: Chronological trail of administrative and moderation actions.

### 4. Multilingual Support (15 Built-In Languages)
Complete **511-key** instant translations with RTL/LTR support across:
- **Indian Languages**: English (`en`), Hindi (`hi`), Tamil (`ta`), Telugu (`te`), Bengali (`bn`), Kannada (`kn`), Urdu (`ur`)
- **International Languages**: Spanish (`es`), French (`fr`), German (`de`), Portuguese (`pt`), Arabic (`ar`), Russian (`ru`), Simplified Chinese (`zh-CN`), Japanese (`ja`)

---

## Tech Stack
- **Frontend**: React 19, TypeScript, Vite, Tailwind CSS, Lucide Icons
- **Backend / Database**: Firebase Authentication, Cloud Firestore, Firestore Security Rules, Firebase Hosting
- **Media**: Cloudinary unsigned image uploads
- **Testing**: `node:test` + `tsx` (Unit & Acceptance Tests), Firebase Firestore Emulator (Security Rules Tests)

---

## Local Development & Verification

```bash
# Install dependencies
npm install

# Run local dev server
npm run dev

# TypeScript check
npm run lint

# Run unit & acceptance tests (47 tests across 8 suites)
npm test

# Run Firestore security rules tests (requires Firebase Emulator)
npm run test:rules

# Production build
npm run build

# Deploy to Firebase Hosting & Firestore Rules
npx -y firebase-tools deploy --only firestore:rules,hosting --project matrimony-ac10b
```
