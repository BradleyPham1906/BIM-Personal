# v219 gate log

Written by `tools/gate.py ship`. Claude's audit marks each row (`/audit`).

| Date | Tasks | Checks | Local model | Audit |
|---|---|---|---|---|
| 2026-11-24 | WO-01, WO-02, WO-03, WO-04 | 5 passed | pass | ok, 2026-12-10: bimGcCompare skipped a NaN difference, so a broken GPU result could match; it now returns NaN; bimGcWorkgroups takes 8 for any size that is not a positive number |
