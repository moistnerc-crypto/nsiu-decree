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
