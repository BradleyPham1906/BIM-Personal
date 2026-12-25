# The question, written before the evidence

Date: 2026-12-25, main at 9887dc67. The owner: "Lets evaluate to see how our app compare to giraffe, snaptrude. Whats our gap? Can we
improve our UI to be like them since they are very smooth on their app in term of user experience", then, told the first answer was
brief, "yes start the in-depth comparison now".

A first look came before this file (the same day): our first screen, one mass drawn and dragged in 3D, Giraffe's 6.0 to 6.5 release
notes and Snaptrude's front pages. So the hypotheses below are not blind. They are written to be able to fail.

## What a good answer must decide

1. Which features Giraffe and Snaptrude have that this app does not, has in part, or has better, each line with a source.
2. What makes them feel smooth, and which of it is missing here: speed, number of controls, number of steps, defaults, or feedback.
3. What to change in this app first, and what to leave.

## Hypotheses

| | Hypothesis | What would prove it wrong |
|---|---|---|
| H1 | The app is not slow: drag and orbit stay under 33 ms a frame (30 a second) at the median with 100 masses | a median over 33 ms, or tasks over 200 ms while dragging |
| H2 | The first screen shows at least three times as many controls as Snaptrude's or Giraffe's own published screens | a count under three times |
| H3 | A plain drag on a selected mass can do something other than move it on a large share (over 10 %) of the places a person would press | under 10 % of sampled points |
| H4 | The path from an address to a report can be finished in our app without a dead end | any step that refuses, hides, or needs a tool the step does not name |
| H5 | Most of the gap is in the interface and not in missing features: of the feature lines that matter to early design, we have or partly have at least 70 % | under 70 % |
| H6 | People who use Giraffe and Snaptrude praise ease of use more than any one feature | reviews that praise something else more, or complain of the same |
| H7 | Both changed their own interface toward fewer things on screen in the last two years | release notes showing the opposite |

## What cannot be tested here

Neither app has been used signed in: both need an account, which Claude does not open for the owner. How they feel is taken from their
own documents and pictures and from users' reviews, and is marked so. The browser here draws without a graphics card, so frame times
are an upper bound for a real computer, not a measure of one.
