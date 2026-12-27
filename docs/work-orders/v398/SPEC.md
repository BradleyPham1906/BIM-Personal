# V398: a person's own Claude joined to the open project (on hold)

**On hold, 2026-12-27.** The owner: "claude connection is suppose to be an integral part of the full work flow. like snaptrude build their own AI assistant." The link below works from a separate Claude window. What is wanted is an
assistant panel inside the app, at every step of the path. The parts here that read the project, work a change out, show it and make it in one undo step are what that panel would use. What powers the panel is not decided.

## What is here

- `src/helper/bim-claude-link.mjs`: a small program without libraries that Claude starts (MCP, versions 2026-07-28 and the ones with a handshake). It listens on this computer only and answers only the page with its pairing code.
- `src/js/engine/ai/`: what Claude sends, checked (`claude-link.js`); the four tools (`claude-tools.js`: read the project, suggest limits, place a mass, set its storeys); the link and the cards (`claude-link-run.js`); the helper as text (`helper-text.js`, generated).
- Each change is shown first, drawn over the model, and is one undo step. The app sees no sign-in and no key.

## Checked

- `tests/unit/claude-link.test.mjs`, `tests/unit/claude-helper.test.mjs`; `tests/e2e/bim_phase398_claude_link_check.mjs` (a stand-in for Claude).
- `docs/research/experiments/ai-zoning/claude_app.mjs`: Claude's command line, end to end. `ask_leave.mjs`: with the page marked as a public address, Chromium blocks it from this computer until the permission is given, and the app says that it is looking; with it given, it connects. The question a person would see was not seen: the test browser has no window.
- Not checked: Windows, the Claude desktop app, browsers other than Chromium.

## Not done

The guide page, the engineering log and the comparison's rank 14: they wait for the decision.
