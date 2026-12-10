# v226 gate log

Written by `tools/gate.py ship`. Claude's audit marks each row (`/audit`).

| Date | Tasks | Checks | Local model | Audit |
|---|---|---|---|---|
| 2026-11-26 | WO-01 | 5 passed, 1 warning(s) | skipped | fixed, 2026-12-10: the tables were invented (wrong names, missing codes); rewritten from the research, tests added |
| 2026-12-05 | WO-02, WO-03 | not gated; v226.test.mjs 3 of 3 | not run | fixed, 2026-12-10: the order check used a made-up order and named one late code; it now uses the manual's 57 and names each |
