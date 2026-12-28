# V413 tasks

- [x] 1. `[Claude]` The ten faults, each at its cause (the files are in `SPEC.md` and the pull request); `tests/unit/ten-bugs.test.mjs`
- [x] 2. `[Claude]` A name declared in two engine files fails `npm run check`. `tools/engine_modules.cjs`
- [x] 3. `[Claude]` One browser check: `tests/e2e/bim_phase413_ten_bugs_check.mjs`

## Checked, 2026-12-28

- 1,812 unit tests pass, and `npm run check`. The guard named `bimRoofPlane` when given the old file.
- The browser check: 39 of 39. On the build before this phase each of its parts failed, so it finds the faults it is for.
- V376's knob and typed parts 21 of 21 (the knob failed twice before), V386's 34 of 34, V405's 79 of 79, V407's 65 of 65, V411's 24 of 24.
