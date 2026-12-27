# Later: a live app, sharing, and an AI assistant

2026-12-25. The owner: "we kind of wait a little bit, but we can say something we can build later, because most likely this will be a live app, and
we will need to find a server", and "they have an AI connector somewhere in our code. I thought I used it before, but it's not very
intuitive." This records what is there and the order to build in. No phase is open.

## 1. The AI connector: found

Read in `runtime/cadcraft-app/0.13.0/` (`assets/js/ai-ask.js`, `app-ai-ask.js`, `app-ai-ownkey.js`, `apps/cadcraft/0.13/agents.js`, its help page "Use with an AI
assistant") and tried in our build on 2026-12-25. BimCraft carries the same Ask box and its own tools (`bim-agent.js`, `ask-tools.js`; read, not tried).

- It is an **Ask box**: a person types a question, and an AI answers by using the app's own tools, with the person's permission for reading,
  editing, saving and exporting. The app holds no AI of its own.
- **Why it is not intuitive, in our app:** its button is on CadCraft's own bar, which our frame hides; nothing answers until a setting is
  turned on and an AI is connected; and connecting needs CadCraft's desktop Studio. Its help says a browser tab cannot open the connection. An
  add-on for a person's own key exists, from CadCraft's site and with a sign-in there; it is not in our copy.
- **What is good for us:** the hard part is done. The tools, permissions, undo and activity log are there, and the box takes an engine from
  the page around it (`ccAsk.setEngine`). That we can supply one from our side is read in the code, not tried.

## 2. The order

| | Step | Needs | Gives |
|---|---|---|---|
| 1 | **One Ask button** on our own bar, for the drawing in view, that says plainly what it needs | nothing running; a person's own key, or a model on their own computer | The assistant found and used, with no server |
| 2 | **Our app's own tools for it:** read the numbers, place a mass, set storeys, run a study, make a report | step 1 | It can work on the whole project, not only on a CAD drawing |
| 3 | **A small server:** accounts, projects kept online, a link others can open to look | the owner's choice of host; the security review in `research-notion-hub-h5-server.md` | A live app; the first thing a team asks for |
| 4 | **Commenting, then editing together** | step 3 | What Giraffe and Snaptrude have |
| 5 | **The assistant through our server** | step 3, a budget and a limit for each person | No key to bring |

The rules for who may do what are already written and tested (V217, `history/hub-access.js`), and wait for a server to enforce them.

## 3. Rules for all of it

The app still opens, edits and saves with no account and no connection. Nothing is sent without the person saying so. A key is never kept in the project
file, and a person is told before a drawing goes to an AI provider. Everything the assistant changes is one undo. **It asks before it builds:** a short list of the steps, to approve or change, as
Snaptrude's does (its videos, 2026-12-25). It says how long a job may take: theirs took about seven and a half minutes in one. Reading a site's PDF to fill in
the limits, which Giraffe shows in three videos, is a good first job for it.

## 4. To research before step 1 and step 3

- Step 1: researched 2026-12-27 in `research-ai-zoning.md`: reading limits from a city's document tested, six ways to connect compared, a person's own Claude linked to the open app by MCP in a trial. **Built 2026-12-27 as V398:** the owner chose an
  assistant panel inside the app at every step, first with their own key; the link stays as an extra. V399 brought it to the other four steps.
- Step 3: researched 2026-12-27 in `research-live-editing.md`: four hosts compared by their own prices, what a change weighs, and the five decisions for the owner. Nothing is chosen or built.
