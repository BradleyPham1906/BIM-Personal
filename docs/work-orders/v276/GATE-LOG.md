# v276 gate log

Written by `tools/gate.py ship`. Claude's audit marks each row (`/audit`).

| Date | Tasks | Checks | Local model | Audit |
|---|---|---|---|---|
| 2026-12-05 | WO-01, WO-02, WO-03, WO-04, WO-05, WO-06, WO-07, WO-08 | not gated; v276.test.mjs 8 of 8 | not run | ok 2026-12-10: five fixes (the One Euro filter did not follow the spec's formula; the capsules hung the middle, ring and pinky from the wrong joints; a lost hand pinched; a missing span gave NaN, not null; the pointer handed back the state it was given); four audit cases |
