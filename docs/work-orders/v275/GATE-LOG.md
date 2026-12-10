# v275 gate log

Written by `tools/gate.py ship`. Claude's audit marks each row (`/audit`).

| Date | Tasks | Checks | Local model | Audit |
|---|---|---|---|---|
| 2026-12-01 | WO-01, WO-02, WO-03, WO-04, WO-05, WO-06 | 5 passed | pass | ok 2026-12-10: three fixes (the gap took the first height not the largest; the offsets ignored the level rules of `bimXvLevelOf`; `bimXvNext` took a bad amount and a null action) |
