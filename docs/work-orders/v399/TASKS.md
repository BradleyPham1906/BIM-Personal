# V399 tasks

All `[Claude]`: they touch the project's changes and what leaves the computer.

- [x] 1. Program: a brief to the room table, the missing rooms made. `src/js/engine/ai/claude-rooms.js`, `src/js/engine/ai/claude-program.js`; `tests/unit/claude-rooms.test.mjs`, `tests/e2e/bim_phase399_assistant_steps_check.mjs`
- [x] 2. Building: storeys read, copied, added, heightened, taken away; masses made into a building. `src/js/engine/ai/claude-building.js`; `tests/e2e/bim_phase399_assistant_steps_check.mjs`
- [x] 3. Analyze: the design against its limits, the parking, the sun. `src/js/engine/ai/claude-present.js`, `src/js/engine/site-tools/parking-lot-run.js`; `tests/unit/claude-present.test.mjs`, `tests/e2e/bim_phase399_assistant_steps_check.mjs`
- [x] 4. Present: the sheets and a one-page summary. `src/js/engine/ai/claude-present.js`, `src/js/engine/sheets/board-figures.js`, `src/js/engine/sheets/design-boards.js`; `tests/unit/claude-present.test.mjs`, `tests/e2e/bim_phase399_assistant_steps_check.mjs`

## Checked, 2026-12-27

- 1,723 unit tests pass. `npm run check` passes.
- The browser check, every step, against a stand-in for Anthropic on this computer that refuses what the API refuses: Program and a phone 23 of 23, Building 22 of 22, Analyze and Present 24 of 24. The summary was printed: one page, nothing cut.
- What this touched, checked again: the assistant (V398) 76 of 76, the link 55 of 55, parking (V396) 34 of 34, storeys (V391) and rooms (V392) all, Present design (V367) desktop 14, phone 9, building 10. V367's check now sets metres itself, as the
  sheets follow the project's unit, and goes back to the model without the sheet tabs that V389 took away.
- Seen in the pictures and put right: the summary's words were too small to read and its key numbers were cut; the sheets and a message were in metres in a project in feet.
- **Not checked: a real key.** Nothing has gone from the panel to Anthropic, so how well it reads a brief or words a summary is not known.
- Not checked: Windows, browsers other than Chromium. No full regression.
