# Curriculum Map

| Course week/topic | Taught skill | App feature | Approved Red test | Blue control | Retest check | Student evidence | Instructor owner |
|---|---|---|---|---|---|---|---|
| Week 1 — Instructor to complete | Instructor to complete | Not selected | Not selected | Not selected | Not selected | Not selected | Instructor |
| Week 2 — Instructor to complete | Instructor to complete | Not selected | Not selected | Not selected | Not selected | Not selected | Instructor |
| Week 3 — Instructor to complete | Instructor to complete | Not selected | Not selected | Not selected | Not selected | Not selected | Instructor |
| Week 4 — Candidate: authentication/access control | Server authorization by object and role | Ticket detail | Unapproved until instructor confirms exact test | Ownership/role check on every server request | Own ticket allowed; other owner's denied | Finding and retest record | Instructor |
| Week 4 — Candidate: SQL injection | Fixed-schema parameterized search | Asset search | Unapproved until instructor confirms exact test | Prepared/bound SQL plus input and result limits | Approved negative case blocked; ordinary search works | Finding and retest record | Instructor |
| Week 4 — Candidate: safe logging/rate limiting | Detect and constrain repeated search | Event timeline and search limiter | Instructor-approved event observation | Safe metadata and 429 control | Event useful, payload absent, ordinary use recovers | Event timeline evidence | Instructor |
| Week 4 — Optional Redis counter | Namespaced counter and TTL | Optional demonstration only | Not selected | In-memory fallback or loopback Redis mode | Counter increments and expires only for named key | Optional lab note | Instructor |
| Week 4 — Confirmed implementation candidate: function-level authorization | Deny unauthenticated roles from a restricted read-only function | Operations summary | Red invokes before patch and receives a synthetic summary baseline | Add a server-side role guard that allows only Instructor | Red receives 403; Instructor receives 200; normal controls remain | Finding, Blue check, Red retest | Instructor |

No Week 1-3 objective or final Week 4 vulnerability is represented as confirmed until the instructor replaces `Instructor to complete` or approves a candidate row.
