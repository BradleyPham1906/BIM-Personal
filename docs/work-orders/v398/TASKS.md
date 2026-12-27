# V398 tasks

All `[Claude]`: they touch the project's changes, a person's key and what leaves the computer.

- [x] 1. The link to a separate Claude. `src/helper/bim-claude-link.mjs`, `src/js/engine/ai/claude-link.js`, `src/js/engine/ai/claude-link-run.js`; `tests/unit/claude-link.test.mjs`, `tests/unit/claude-helper.test.mjs`, `tests/e2e/bim_phase398_claude_link_check.mjs`
- [x] 2. Options, another shape, taking out. `src/js/engine/ai/claude-tools.js`; `tests/e2e/bim_phase398_assistant_check.mjs`
- [x] 3. The conversation. `src/js/engine/ai/assist-tools.js`, `src/js/engine/ai/assist-talk.js`, `src/js/engine/ai/assist-run.js`; `tests/unit/assist.test.mjs`
- [x] 4. The panel. `src/js/engine/ai/assist-panel.js`, `src/js/engine/ai/assist-ui.js`, `src/css/shell/assist.css`; `tests/e2e/bim_phase398_assistant_check.mjs`

## Checked, 2026-12-27

- 1,714 unit tests pass, eleven of them the assistant's: an answer is the same however its stream is cut, a broken one is never acted on, the tools match the link's word for word, words of an answer never become markup. `npm run check` passes.
- The assistant's browser check, 76 of 76, against a stand-in for Anthropic on this computer that refuses what the API refuses: the key, limits from a document, three options, another shape, refusals, typed answers, Stop, every kind of error,
  another project, the light look, a phone. The link's check, whose tools changed: 55 of 55.
- Seen in the pictures and put right: Properties opened over each new building; messages lay over the panel; on a phone the tools hid the drawing.
- **Not checked: a real key.** No request has gone from this panel to Anthropic. The link was run with the real Claude command line on 2026-12-27.
- Not checked: Windows, the Claude desktop app, browsers other than Chromium. No full regression.
