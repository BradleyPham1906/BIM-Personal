# v217 gate log

Written by `tools/gate.py ship`. Claude's audit marks each row (`/audit`).

| Date | Tasks | Checks | Local model | Audit |
|---|---|---|---|---|
| 2026-11-24 | WO-01, WO-02, WO-03, WO-04 | 5 passed, 1 warning(s) | skipped | ok, 2026-12-10: bimSrvRole returned the first match, so an element grant could lower a project editor to viewer, and a project-wide deny removed access; now the highest role, only an element denial removes it (SPEC 5 WO-01); own-key checks for actions and fields; audit entries as strings |
