# People editing together: what it needs, where it could run, and what it costs

2026-12-27. Rank 13 of `research-giraffe-snaptrude.md`; section 4, step 3 of `plan-live-and-ai.md`. No server was made, bought or signed up for. The choice is the owner's (section 11).

## 1. Abstract

**Question:** what would it take for several people to work in one project at the same time, where could that run, and what would it cost for 10, 100 and 1,000 people? **Answer:** a small server that keeps one "room" for each open project and puts the changes in order. What has to be sent is small: moving a mass changes about 41 bytes. The four hosts compared differ by about forty times in price for the same use, mostly because of how each counts messages. **Recommendation, for the owner to accept or not:** Cloudflare's Durable Objects, one for each project. A trial with about ten people fits its free plan; after that it is $5 a month to begin with, and by our model about $18 for 100 people and $84 for 1,000. Its weak point is that it ties the server to one company.

## 2. The question and the hypotheses

| | Hypothesis | Outcome |
|---|---|---|
| H1 | A change is small enough to send as it happens, without sending the project | **Held** on one small building (section 6): a move 41 bytes, a storey 223, making the whole building 19,803 (1,850 deflated) |
| H2 | It needs a special merging library (a CRDT) | **Failed.** Figma's own account: with a server that orders the changes, the last value for each property of each object wins, and no true CRDT is needed |
| H3 | The hosts cost about the same | **Failed.** $8 to $4,801 a month for 1,000 people in our model |
| H4 | It cannot be tried without paying | **Failed**, by the published limits: ten people's use is within Cloudflare's free plan |
| H5 | V217's access rules can be used as they are | **Partly.** The roles and the check are written and tested; nothing yet proves who a person is |

## 3. Method

Read on 2026-12-27 from here, each host's own page as served that day (section 12). Two searches, used only as pointers: "Cloudflare Durable Objects outage November 2025 post mortem impact" (kept: Cloudflare's own account; its smaller incidents were seen only on a third party's page and stay U) and "Snaptrude real-time collaboration permissions workspace editors comments how it works help docs" (kept: two of its own pages; the rest was about other products). Two scripts in `experiments/live-editing/`. **Not done:** the protocol's second reader, and no host was tried.

## 4. Findings

**What the others do.** Snaptrude: a change by one person appears on the others' screens as it is made; viewers look and editors change; access can be revoked by the owner and by editors; a project can be opened to anyone with the link (P, its 2021 release post and a video page; high for that date, medium for today). Giraffe: the last save wins (`research-giraffe-snaptrude.md`, G20).

**How changes meet.** Figma's servers keep the latest value for each property of each object. Two people changing different properties do not conflict; for the same property, the last to reach the server wins. A person's own change shows at once, and an older answer from the server does not overwrite it. A deleted object's data is kept in the undo of the person who deleted it (P, high). Our objects already have an id each and plain properties, so this fits. Its limit for us: a mass's shape is one property, so two people pushing two sides of one mass at once would lose one push. The answer is to show who has an object chosen, and to say so.

**How each host counts** (P, high, on this date):

| Host | What counts | Included, then the price |
|---|---|---|
| Cloudflare Durable Objects | messages in, 20 as one request; messages out are free; the time a room is awake | Workers Paid is at least $5 a month. 1M requests, then $0.15 for 1M; 400,000 GB-s, then $12.50 for 1M; 5 GB, then $0.20 a GB |
| Supabase Realtime | each message sent, and again for each person who receives it | Pro from $25. 5M, then $2.50 for 1M; 500 connections at once, then $10 for 1,000 |
| Liveblocks | each minute a person is together with others | Pro $25 a month, billed yearly, with $30 of use; $0.002 a minute |
| Fly | a machine, by the second | 1 GB of memory $6.70 a month; disk $0.15 a GB |

**Free plans.** Cloudflare: 100,000 requests and 13,000 GB-s a day, 5 GB; past a limit, operations fail until 00:00 UTC. Supabase: a free project is paused after one week without activity. Liveblocks: 3,000 minutes a month, 10 people in a room, its mark shown. Fly: $5 of use a month with a card, up to 3 machines (all P).

**Where the work is kept.** A Durable Object can be held to the European Union or the United States; its data is encrypted when stored; it holds up to 10 GB on the paid plan; and it can be put back to any moment of the past 30 days (P). That last is not a second copy: it restores the same object in place. A nightly copy elsewhere is still needed. R2, Cloudflare's file store, has 10 GB free and no charge for downloads; from 2027 a GB is $0.0185 a month (P).

**A bill that cannot run away.** Durable Objects has a spending limit for requests, time and storage operations; stored data is not covered by it (P).

**When it fails.** On 18 November 2025 a fault inside Cloudflare stopped much of its network from 11:20 UTC, with the cause found and fixed from 14:30 (P, its own account). So the app must go on working alone when the room is gone, and send its changes when it returns. That is already our rule.

**Leaving.** Cloudflare's runtime, workerd, is open source, and its page now offers to host Durable Objects oneself, with a cluster still experimental (P for the claim, low for how well it works). It is a way out, not a plan.

**Signing in.** `research-notion-hub-h5-server.md` section 6 has the rules. GitHub's sign-in strongly recommends PKCE (P). A code sent by email needs mail: Cloudflare's free plan sends only to addresses already verified; the paid one includes 3,000 a month, then $0.35 for 1,000 (P). The browser sends its origin with each live connection, and the server must check it against a list (OWASP, P).

## 5. The alternatives compared

Criteria, set before the prices: it must hold live connections; a project's changes need one place that orders them; little for the owner to look after; a cost that starts near nothing; a way to leave.

| | Cloudflare | Supabase | Liveblocks | Fly, own machine | Browser to browser |
|---|---|---|---|---|---|
| One place that orders changes | yes, by its design | we would write it | yes, theirs | yes, ours | no |
| To look after | little | little | least | updates, copies, restarts | a meeting server still |
| 10 / 100 / 1,000 people | $5 / $18 / $84 | $48 / $343 / $3,290 | $43 / $476 / $4,801 | $8 / $8 / $8, see section 9 | near nothing |
| A project opens when nobody else is there | yes | yes | yes | yes | **no** |
| Leaving | hard, workerd | easy, it is Postgres | hard | easiest | easy |

**Cloudflare** is recommended. Supabase's sign-in and database are the most complete, but live pointers are dear there: it could keep the accounts, and not the live part. Liveblocks would be quickest and dearest. Browser to browser (y-webrtc) fails the first thing a team needs. What would change this: a firm that needs the work on its own computers (then the machine of its own), or a live part without pointers, which brings Supabase down.

## 6. The experiments

`e01_sizes.mjs`: one run, Chromium, the mixed-use template and the 24 objects made from it.

| | JSON, bytes | Deflated |
|---|---|---|
| One mass | 305 | 180 |
| A mass moved, only what changed | 41 | 43 |
| A mass made a storey higher | 223 | 118 |
| Made into a building, everything changed | 19,803 | 1,850 |
| All 24 objects | 21,876 | 2,013 |
| A pointer: who, where, what is chosen | 52 | 54 |

`e02_costs.mjs`: a model, not a bill. Each person is in a shared project 40 hours a month, three together, with 3 pointer places a second on average, 120 edits an hour, and five projects of 2 MB each. All five figures are ours. Changing them, a month for 1,000 people:

| | Cloudflare | Supabase | Liveblocks |
|---|---|---|---|
| As above | $84 | $3,290 | $4,801 |
| Pointers 10 a second | $92 | $10,850 | $4,801 |
| Pointers 1 a second | $82 | $1,130 | $4,801 |
| Alone in their projects | $247 | $1,105 | $4,801 |
| 160 hours a month | $332 | $13,118 | $19,216 |

Cloudflare's cost is mostly the time rooms are awake, so a person alone should not keep a room awake: the app should save, and join a room only when a second person comes. The model charges Liveblocks for people alone too; its page did not say whether it does.

## 7. Edges

- Two people push the same mass at once: the last wins, and both must see it.
- One deletes what another is changing: the change is dropped, and undo by the one who deleted brings it back.
- Undo must take back one's own change only, not the last change in the project. Our undo keeps whole states today, so this is the hardest part of the work.
- A person works a day without a connection, then returns: `history/branches-merge.js` and the design options are the place for that, not the room.
- The sister apps' own drawings are separate files inside a project; they would be saved whole, last save wins, in a first version.

## 8. What the app already has

`history/hub-access.js`: roles and the check for each action, tested. `history/hub-sync.js`, `hub-share.js`, `hub-files.js`: sharing through a person's own GitHub. `history/element-history.js` and `branches-merge.js`: what changed in each element, and merging. `io/look-link.js` (V401): a design sent to look at, with no server. The app opens, edits and saves alone, and that stays.

## 9. Risks and threats to validity

- Prices change; these are one day's pages. Cloudflare's file store changes its price five days from now.
- The model's figures are guesses about people, not measurements.
- Fly's $8 is one machine at every size. Whether 1 GB carries 1,000 people was **not** tested, and when it stops, everybody stops.
- One small building was measured. A large one has more objects, not larger changes, but this was not checked.
- Keeping other people's work brings duties: privacy terms, deleting an account, answering when something is lost. No host's price includes that.

## 10. What is still open (U)

Hetzner's prices (its page fills them in by script); what Liveblocks counts as a minute; Cloudflare's smaller incidents; whether one machine carries 1,000 people; how undo should work with others; the law on keeping clients' drawings, for which this is not advice.

## 11. The owner's decisions

| | Question | Recommended |
|---|---|---|
| L1 | Now, or later? | Later is fine: V401 already lets others look. When a second person really needs to edit, begin |
| L2 | Where? | Cloudflare, on the free plan for a trial with a few people |
| L3 | What first? | Accounts, projects kept online and comments; editing together after that |
| L4 | Who may join a trial? | People the owner invites by name |
| L5 | A limit each month | $5 to begin with, and a spending limit set before anyone is invited |

**The owner, 2026-12-27:** "editing together can wait" (L1: later). The others stay open until then. Nothing is built.

## 12. References

All read 2026-12-27, all P, unless said.

- Cloudflare: Durable Objects pricing, limits, data location, data security, lifecycle, SQLite storage (point in time recovery), spending limits; Workers pricing; R2 pricing; Email Service pricing. `developers.cloudflare.com/durable-objects/`, `/workers/platform/pricing/`, `/r2/pricing/`, `/email-service/platform/pricing/`
- Cloudflare, "Cloudflare outage on November 18, 2025", `blog.cloudflare.com/18-november-2025-outage/`
- Supabase: pricing; Realtime pricing; Manage Realtime Messages usage. `supabase.com/pricing`, `supabase.com/docs/guides/realtime/pricing`, `supabase.com/docs/guides/platform/manage-your-usage/realtime-messages`
- Liveblocks: pricing and plans. `liveblocks.io/pricing`, `liveblocks.io/docs/platform/plans`
- Fly: pricing; free plan. `fly.io/docs/about/pricing/`, `fly.io/docs/about/free-plan`
- Figma, "How Figma's multiplayer technology works", `figma.com/blog/how-figmas-multiplayer-technology-works/`
- workerd's README, `github.com/cloudflare/workerd`; y-webrtc's README, `github.com/yjs/y-webrtc`
- Snaptrude: release 0.4.0; "Invite collaborators". `snaptrude.com/blog/snaptrude-release-v0-4-0-collaborative-architectural-design`, `snaptrude.com/videos/invite-collaborators`
- OWASP, WebSocket Security Cheat Sheet; GitHub Docs, Authorizing OAuth apps
