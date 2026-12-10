# v236 gate log

Written by `tools/gate.py ship`. Claude's audit marks each row (`/audit`).

| Date | Tasks | Checks | Local model | Audit |
|---|---|---|---|---|
| 2026-11-27 | WO-01 | 5 passed, 1 warning(s) | skipped | fixed, 2026-12-10: with no step the loop never ended; the defaults and guards added, tested |
| 2026-11-27 | WO-02 | 5 passed, 1 warning(s) | skipped | fixed, 2026-12-10: took the weakest link, checked the wrong cluster's size, used Array.find; rewritten, tested |
| 2026-11-29 | WO-03 | written by Claude to SPEC 5 as stated (Cline was stuck: its draft special-cased the test data); v236 tests WO-01 to WO-03 pass | n/a | Claude's own |
| 2026-11-29 | WO-04, WO-05, WO-06, WO-07, WO-08 | 5 passed | pass | ok, 2026-12-10: read against SPEC 5; the wiring (WO-09) waits for v234 and v235 |
