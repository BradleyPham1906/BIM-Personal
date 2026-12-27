# V398: an assistant beside the drawing

The owner, 2026-12-27: "claude connection is suppose to be an integral part of the full work flow. like snaptrude build their own AI assistant." Then: "yes, build the assistant panel, starting with my own key". Rank 14 of
`docs/research/research-giraffe-snaptrude.md`; the test of reading zoning documents is `docs/research/research-ai-zoning.md`.

## What a person gets

- **Assistant** in the row at the top, at every step, opens a chat at the right of the drawing, which makes room for it (over the drawing on a tablet, the lower part on a phone).
- It works with the person's own Anthropic key, pasted once. No server of ours. The app does everything else without it.
- It asks first, lists its steps for a larger job, and shows every change on the drawing before it is made. Each change is one Undo.
- The Site and Mass steps are built. In the others it can read and answer, not change. They follow one at a time: Program, Building, Analyze, Present.

## Rules

1. **Nothing is changed without a press.** A reading is answered at once. A question, a list of steps and every change wait. Words typed while a change waits are a no with a reason.
2. **A change is worked out by the app, not by Claude.** Claude gives sizes and numbers; the app fits them in the lot, checks them, draws them and does the sums again when the project has changed meanwhile.
3. **A limit has its page and its words.** One without them is not shown. Each can be left out.
4. **What comes back is text.** No link, picture or markup of an answer becomes part of the page, so a document that tries to give orders cannot send anything out. The tools offered can only change the open project, with a press.
5. **The key** stays in this browser (or this tab), under its own name; it is never in the project, its file, an error or a test hook. A person can forget it. The panel says who charges, asks for a spending limit, and says before
   anything goes to Anthropic what goes.
6. **One conversation for each open project,** in memory only. Another project on screen stops what was under way.
7. **The history is only added to.** An answer goes back exactly as it came; what was refused is cut off the end.
8. The newest model of each kind is read with the key (`GET /v1/models`), so no list in the app goes out of date.

## The files

- `src/js/engine/ai/assist-tools.js`: what Claude is told and may ask for. `assist-talk.js`: the request, the stream put together, errors in plain words, files. `assist-panel.js`: the panel's pages. These three are pure.
- `assist-run.js`: the key, the conversation, the tools carried out. `assist-ui.js`: the panel on the page. `claude-draw.js`: the outline of what is suggested. `src/css/shell/assist.css`.
- `claude-tools.js` works out and makes the changes, for the panel and for the link below. Tools: read the project, compare options, suggest limits, place a mass (or another shape for one), set storeys, take a mass out, a new option,
  open an option; in the panel also ask a question and list the steps.
- **The link to a separate Claude** (Menu, Connect Claude), for someone who has Claude on their computer: `src/helper/bim-claude-link.mjs`, a small program without libraries that Claude starts (MCP), which listens on that computer only and
  answers only the page with its pairing code; `claude-link.js`, `claude-link-run.js`, `helper-text.js` (generated). The same tools and cards.

## Not done

- A server of ours, so that nobody needs a key: it comes with sharing (`docs/research/plan-live-and-ai.md`).
- Changes in the Program, Building, Analyze and Present steps.
- A setting for how hard it thinks; the conversation is not kept when the page is closed.

## Sources (read 2026-12-27, all primary)

platform.claude.com/docs: Messages API, streaming, tool use, PDF support, vision, models list, errors, versions, prompt caching; Anthropic's JavaScript library 1.25.0, read for the header a browser must send. Anthropic's rule that an app may not offer
Claude.ai sign-in is in `research-ai-zoning.md`, section 4.
