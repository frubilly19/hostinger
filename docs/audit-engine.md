# AdPilot structured audit engine

The existing eight-frame wizard and explicit campaign/ad picker remain. Each saved audit slot represents exactly one ad, or one Google Performance Max asset group. Additional ads keep the existing same-industry/same-campaign constraint. Account, campaign, ad and asset-group IDs remain separate.

## Master catalogue and provenance

`src/master-criteria.json` contains 182 criteria extracted from the user's `ad criterias(1).docx`, including its Library identity and SHA-256. It is the only allowed criterion ID catalogue. `criterion-availability.json` explains source and platform limits; it is not a claim that the platform exposes every field.

The first release supplies a conservative **draft** framework. It chooses checks by goal family, platform and campaign type. Administrator rules can narrow industry and service/product, change order, define prerequisites and conditional paths, and set a per-check evidence policy. A blank `reviewedBasis` always limits evidence. No universal observation or conversion minimum is baked in. Qualitative creative, keyword, video, reach and destination diagnoses remain insufficient until their specific evidence receives human review; aggregate clicks cannot establish these findings.

## Workflow and trust boundaries

1. `audit-ui.js` reuses the business selection and upload metadata. Step 4 contains goal selection only. The data-upload frame identifies the platform, and Step 8 shows the existing selection summary without a reporting-details form. Imported metadata is reused automatically. Missing campaign/conversion metadata limits dependent checks rather than creating duplicate manual questions. It does not repeat the removed business-context section. It adapts the selected row's original details, not the picker's aggregated preview totals. For Meta/TikTok native exports, the reviewer can explicitly map the precise click, conversion-action and value columns. A generic Results column is never silently treated as a primary conversion.
2. `audit-core.js` validates context and rows, exact selected scope, reporting level, definitions, currency, dates, export status and overlaps. Identical records are deduplicated; conflicting record IDs and overlapping periods block totals. Missing values stay null. Current configuration snapshots are excluded from historical performance.
3. Code calculates CTR, CPC, recorded cost/conversion and reported value/spend. Non-additive unique reach/frequency are not summed across periods. Monthly rows stay separate. Partial or uneven periods have an explicit comparison limitation; aggregate periods spanning months are never fabricated into monthly allocations.
4. CRM requires unique record_id, exact account/campaign/ad or asset-group ID, lead date inside the cohort window, and matching currency. Unmatched records and conflicting duplicate IDs cannot contribute outcomes. Names, email and phone columns are discarded in the browser. The report states the matching method and unmatched share. Missing CRM blocks only CRM-dependent checks.
5. The rules engine records ordered evidence, missing information, sufficiency reasons, finding, action, priority, confidence, branch and success measure. A tracking concern blocks its named dependent checks while independent delivery/traffic checks can continue. Rule drafts cannot produce sufficiently supported recommendations. Conversion lag, actual covered observation days, recent changes, metadata and tracking reliability affect sufficiency.
6. `/api/audit` requires authenticated platform identity and a same-origin POST. It recomputes everything server-side using the active rule version. It never trusts a client-calculated result.
7. Optional OpenAI interpretation uses a minimized aggregate envelope, structured JSON output, no tools and `store:false`. File contents and CRM text are never sent as instructions. The AI cannot override calculations, status, priority, rules or actions. Output identifiers and numerical/causal claims are checked; invalid output is withheld. This guard reduces unsupported output but does not replace human review. Explanations are labelled AI interpretation/hypothesis. No suitable benchmark is claimed without reviewed source, date and relevance.

## Administrator versions

The site owner's trusted platform email is matched against the server-only `ADPILOT_ADMIN_EMAIL`. Browser flags cannot confer administration. `/api/admin/rules` appends draft versions in D1. Review appends a separate reviewed snapshot; it never overwrites the draft. The latest reviewed snapshot becomes active; reports retain the version reference. No reviewed version means the bundled framework remains a visible draft. The JSON editor and table expose all requested framework columns. AI rule proposals use only catalogue IDs and remain drafts until saved and administrator-reviewed; generated benchmarks are removed.

`drizzle/0000_rules.sql` is schema-only and applied by hosting migrations. The Worker never creates or alters tables. The original engine did not persist customer uploads. The later customer-account requirements below supersede that policy: rule versions and customer metadata are in D1; uploads and completed reports are in private R2. Browser session preservation for the wizard remains. Requests have 4 MB and 10,000-row limits. No advertising-account mutation code exists.

## Customer accounts and retention update

The account workspace uses existing hosted sign-in and creates a D1 customer profile for that trusted site user. Registration and sign-in entry points use the platform's secure identity flow; no passwords are collected or stored by AdPilot. The app copy does not describe the product as a trial or as built with ChatGPT. Provider-owned authentication pages retain their own branding.

The user's later instruction explicitly replaces the original no-persistence policy: uploaded CSV/XLSX files now live in private R2 folders keyed by authenticated user ID, with D1 file metadata. Browser IndexedDB preserves uploads before sign-in and removes them after successful transfer. A queue belonging to a known signed-in account is not transferred into another account. Downloads and deletion require matching ownership; object-storage keys are never public links. Completed audit reports are saved separately and remain available after deleting an uploaded file.

A rolling 24-hour limit is enforced with an atomic conditional D1 update per user. One multiple-ad submission counts as one audit, with up to 20 distinct entries sharing industry, platform, account and campaign. All inputs are validated before claiming the quota. Saved report reads and file management never consume quota. Storage failures release the reservation. The single-ad endpoint uses the same quota, preventing alternate-route bypasses. The new schema is appended in migration 0001; migration 0000 is unchanged.

The Audit report entry opens actual uploaded-data audits/account history. Seeded demonstration report data has been removed. Missing campaign/ad names are shown as missing and can be supplied during context review, rather than fabricated.

## Runtime configuration

- `DB`: hosting D1 binding for rule versions, customer profiles, file metadata and audit history.
- `BUCKET`: private R2 binding for customer uploads and reports.
- `ADPILOT_ADMIN_EMAIL`: secret, set to the current site owner's trusted login email.
- `OPENAI_API_KEY`: server secret, provision through the authorized OpenAI connection; never put it in source, the browser or chat.
- `OPENAI_MODEL`: optional, defaults to `gpt-6-luna`. Luna uses `reasoning.effort: none` for the focused interpretation/draft requests, preserving the existing non-reasoning request behavior and output budgets.

Without a configured OpenAI key, the engine still validates, calculates and reports evidence but clearly labels live AI interpretation **not configured**. AI rule drafting is unavailable rather than simulated. Provider failures or invalid model output leave deterministic findings intact. `store:false` disables response storage; it is not a claim of zero provider-side retention.

## Verification

`npm run build && npm test` runs the existing selection/workbook regression suite, deterministic evidence cases, real SQLite rule-version tests, API authentication/CSRF tests, fixture-only AI request/output tests, and integrated wizard/report tests. Coverage includes missing CRM, zero and missing activity, partial months, lag, failed exports, exact/conflicting duplicates, overlapping totals, mixed campaigns/reporting grains/currencies/timezones, PMax asset groups, platform applicability, draft enforcement, dependencies, benchmark provenance, and minimized AI payloads. AI service tests use an explicit fixture response, not a live provider call. Real API credentials remain necessary for live-provider verification.

## Independent Supabase authentication and administrator documents

The owner explicitly requested replacing ChatGPT customer sign-in. Email/password forms now use server-side Supabase Auth REST calls. Project `kmmlkmfufhlbxqdcszan` (AdPilot, Frankfurt) was created in the owner's selected organization. Only its publishable key is configured; no service-role key is used. Supabase owns password hashing and email verification. AdPilot never stores passwords or writes its own password cryptography.

When `SUPABASE_URL` and `SUPABASE_PUBLISHABLE_KEY` are configured, trusted hosted identity headers are no longer sufficient: the server validates the Supabase session using `/auth/v1/user`. Unverified/anonymous accounts are rejected. Secure, HttpOnly, SameSite cookies contain provider tokens; frontend code does not persist them in localStorage. Refresh is performed server-side and origin checks protect all authentication writes. Email callback fragments are cleared from browser history and exchanged for cookies only after provider verification; refresh/access identities must agree. Password reset and sign-out use provider endpoints.

New customer IDs are namespaced `supabase:<uuid>`. Existing hosted-login records are preserved under their original IDs. There is no automatic account linking by a user-supplied email or user_metadata. The verified administrator can access legacy and new uploaded documents through the administrator portal. Customer uploads and reports remain in existing private R2/D1 storage; Supabase is the identity provider, not a second copy of the customer document store.

Administrator access uses the server-configured owner email, compared against the provider-verified user returned by Supabase. `/api/admin/files` supports search and pagination over all account uploads; `/api/admin/files/:id` provides attachment-only downloads. Both require administrator authorization; ordinary users retain owner-only file access. No public object-storage links or service keys are exposed.

Before using email confirmations and recovery in production, Supabase's Site URL and allowed redirect URLs must point to the deployed origin, including `/?auth=confirm` and `/?auth=recovery`. Production email sending also needs a sender configuration that supports actual customer recipients. These settings are outside the currently exposed Supabase connector tools and require the Dashboard. Do not disable email confirmation to avoid setting up delivery, and do not claim registration is fully verified until the email round trip has been tested.

`check-auth.mjs` verifies authentication decisions with explicit provider fixtures (not a live sign-up), cookie attributes, CSRF, confirmation gating, host-header rejection, refresh, reset, callbacks and logout. Administrator file ownership is exercised by the SQLite API suite. No user passwords, mail contents or tokens should be added to test logs.

## Guest audit carry-over

Completing the setup saves its selected ad snapshots, business/goal context and upload references in the browser's IndexedDB before the sign-in/sign-up choice. IndexedDB is shared by tabs on the same origin; the former sessionStorage-only handoff could not survive an email link opening a new tab. Drafts are linked to the requested email only after a successful login or accepted signup response, and are attached only after the server verifies that account. A draft bound to one email cannot be silently resumed by another account.

Sign-in, account entry and email-confirmation callbacks restore a matching pending draft, transfer its queued files and create the report automatically. Success replaces the local raw snapshot with a small completion record; the saved report and files are available in the user's account. Drafts expire after seven days. This is same-browser continuity, not a promise of recovery on a different device or after browser storage is cleared.

Migration 0002 adds nullable, per-user unique audit draft IDs and upload IDs. Retrying or receiving two confirmation callbacks returns the existing owned report rather than consuming another daily audit allowance. An in-progress duplicate receives a pending response and is checked through an authenticated, owner-scoped endpoint. File transfer uses the original queued upload ID to prevent duplicate objects after a lost response. New audit attempts still follow the existing 24-hour limit; a failed transfer or validation does not discard the saved selections. Account identity, quotas and audit validation remain enforced server-side.

`check-resume.mjs` tests separate tab contexts with shared browser storage and separate sessionStorage: email confirmation, automatic restoration, selected data and file linking, lost-response retry, original-tab reuse, account isolation and expiry. The SQLite/API suite exercises real migration SQL, concurrent same-draft requests, quota-safe replay, private report lookup and duplicate-free file transfer. These are integration fixtures; no real user email or credentials are required by the tests.

## Supported OpenAI model (December 20, 2026)

The default was migrated from deprecated GPT-4.1 mini to OpenAI’s recommended replacement, GPT-6 Luna. References: https://developers.openai.com/api/docs/deprecations and https://developers.openai.com/api/docs/models/gpt-6-luna. Luna supports Responses, strict Structured Outputs and `reasoning.effort: none`. The existing schemas, minimized input, `store:false`, output validation and output-token limits are retained for audit interpretation and rule drafts. `OPENAI_MODEL` remains an explicit server-side override. A live provider smoke test and representative audit evaluation still require a configured API key; fixture tests verify the request contract without claiming measured model quality. Updating the model does not activate AI by itself.
