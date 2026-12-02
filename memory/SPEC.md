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
