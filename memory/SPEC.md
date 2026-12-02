# NSIU.org — Spec
Satirical "New Society of Illuminati United" site. Single page `/` (Hero, Philosophy tenets, Royal Hierarchy ladder + classified IT box, Court Ledger table, Join form) and `/admin` (Chancery).

## Data
- `members` collection: id, name, rank (emperor|king|prince|disciple|geeker|jester|it), title, duties, loyalty_status, loyalty_score, pledge, decree_no, protected, joined_at, email (registrations only, not returned).
- `court_state` {id:"court", emperor_resigned: bool}.
- Seeded on backend startup if collection empty: Hunter Gunn (emperor, protected), Braylynn (king), Ayden Young (prince), Brody May (disciple), Hunter Michael + Colin Ryan (geeker), Caleb Moistner (it, outside ladder).

## API (/api)
GET /members · GET /court/state · POST /members/register {name,email,pledge} → jester (409 dup email) · GET /members/{id}/decree.pdf (reportlab PDF)
POST /admin/verify {password} · POST /admin/resignation {password,resigned} · POST /admin/members/{id}/promote|demote {password}
Ladder: jester < geeker < disciple < prince < king < emperor. Emperor protected → 403 unless resignation on. Only one emperor (409). IT → 400. Crowning a new emperor re-arms the lock.

## Auth
Admin password: `ADMIN` (exact, all-caps). Stored in sessionStorage on the client and sent in each admin request body. Footer link "Chancery" → /admin.

## Dynamic ranks (v2)
- `ranks` collection: id, key (stable slug, unique), label, plural (tier heading), abbr (rank code), title (member title), duties, order (higher = top). Seeded from the 6 defaults on startup if empty. GET /api/ranks → top-first. "it" is not a rank (off-ladder special).
- New registrations enter at the lowest rank. Rank code display = `RNK-<roman index> · <abbr>`.

## High Council Chancellery (access code `122310`)
- Footer gold button "HIGH COUNCIL CHANCELLERY" → modal access code → /council page (code kept in sessionStorage).
- POST /api/council/verify {code} · POST /api/council/members/{id}/promote|demote {code} (bypasses Emperor lock + single-emperor rule)
- POST /api/council/ranks {code,label,plural?,abbr?,title?,duties?,position} (position = index in top-first list)
- PATCH /api/council/ranks/{key} {code, fields…} — renames; members still carrying old title/duties follow
- POST /api/council/ranks/{key}/delete {code} — holders move one rung down (up if it was lowest); last rank cannot be deleted.
- Member `protected` = currently in the `emperor` rank key.
- PATCH /api/council/members/{id} {code, name?, joined_at? (YYYY-MM-DD, stored 12:00 UTC)} — Council edits member name / join date.
- Council rank registry has an "Establish New Rank" button with a position picker (plus inline "Insert rank here" slots).

## v3 — Member accounts, loyalty, clearance, Gazette
- Auth: Emergent-managed Clerk, **Google sign-in only** (/sign-in, /sign-up). Backend `clerk_auth.require_user`; frontend api.ts attaches `window.Clerk.session.getToken()` as Bearer.
- members gain: user_id (private), email (private), claim_code (private), last_pledge_at/last_pardon_at (private), motto, claimed (public bool).
- Join flow: signed out → "Create Your Court Login" (Google) → POST /api/members/register {name (Court Name), pledge} (auth) → lowest rank, 50% loyalty. One member per account.
- Leaders claim: Council issues one-time code (POST /api/council/members/{id}/claim-code) → member signs in → POST /api/me/claim {claim_code}. Unbind via /council/members/{id}/unlink. Council list with codes: POST /api/council/members/list.
- /api/me (GET) → {member, next_pledge_at, next_pardon_at, directives, voted_polls}; POST /me/pledge (+2, 24h, 429), PUT /me/motto (≥25%, 403), POST /me/directives {note, dispatch_id?} (pending → Council approve +10 / reject; max 5 pending), POST /me/pardon {target_id} (≥75%, target <40% → 40%, 1/day, auto Gazette dispatch), POST /me/polls/{id}/vote {option_id} (≥50%, once).
- Clearance tiers 0–24 Uninitiated, 25–49 Sworn (motto), 50–74 Trusted (vote), 75–89 Confidant (pardon), 90–100 Inner Circle (co-author Gazette — display only).
- Loyalty bar: gold ≥75, platinum 40–74, crimson <40 + "Under Scrutiny".
- Gazette: dispatches {id, number DISPATCH-NNNN, date, headline, summary}; GET /api/gazette; Council POST /council/gazette, /council/gazette/{id}/delete. Seeded 3 entries.
- Polls: GET /api/polls; Council POST /council/polls {question, options[]}, /toggle, /delete. Seeded 1 poll.
- Council loyalty: PATCH /council/members/{id} {loyalty_score 0–100}. Directives queue: POST /council/directives/list, /{id}/approve|reject.
