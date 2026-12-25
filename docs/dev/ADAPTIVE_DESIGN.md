# Adaptive design in World BIM

Run `python -m http.server 8000 --bind 127.0.0.1` at the repository root and open [the app](http://127.0.0.1:8000/canvas_v10.html) in Chromium. Keep the server running for Civil and BIM. The served app needs the pinned runtime directories alongside the HTML.

## Build and compare plans

1. Open `BUBBLES` and import a programme. For example, save these rows as a CSV.

   ```csv
   Use,Area,Count,Window
   Lobby,22,1,0
   Office,18,2,1
   Meeting,16,1,1
   WC,8,1,0
   Kitchen,14,1,1
   ```

2. In the adjacency matrix choose a scale and set the Lobby–Office relation to A. The reverse entry and total closeness ratings update with it. A relation between two uses applies to the first instance of each in the layout.
3. Open `LAYOUTS`. Select CORELAP or ALDEP for the initial order. The REL scale controls scoring independently. Choose **Alternatives** for up to 40 seeded candidates. The table groups identical adjacency signatures. Pareto marks plans that no other displayed plan beats across score, required links, forbidden contacts and worst area error.
4. **Use** applies the selected plan. Drag its lower-right handle to resize. Release to commit one undo step. If it cannot fit, the previous plan remains. **Fresh bands** offers a rectangular replacement.
5. For a courtyard or irregular site, choose a closed boundary or floor. The grid uses cell centres, holes, column footprints and bounding boxes for stairs, shafts and named cores. Choose **Preview**, review spare area and window warnings, then **Use**. A room can occupy several keyed rectangles.
6. For a stack, create floor plates on at least two levels and choose **Stack by floor plates**. The largest plate on each level supplies its capacity. Check the existing building inputs before placing. Switch floors to inspect the assignment. Save the project to keep the applied plan.

Live rectangular resizing supports 40 rooms. Grid previews support 100,000 cells per plate. Grid clipping is approximate. Check clearances against the actual geometry. Recheck the boundary after editing the building.

## Site studies

Open `SITEDESIGN` from the command palette or use the Site tools.

- **Parking** reads a loaded Civil lot or rows of positions. Proposed islands are drawn as a study. The calculation leaves the Civil model intact.
- **Paths** samples a terrain surface. Pick at least two points and route them. Inspect the maximum slope and distances above 1:20. A disconnected result means no route was found on that grid under the selected limit.
- **Stormwater** uses the property and a sampled estimate of impervious cover when available. Verify the drainage area, impervious percentage, rainfall and manual edition. The calculator is available alongside Rain flow because V247 was retired.

The screening, landscape and stormwater results are for design review. Confirm inputs, local applicability and dimensions independently.

## Run a tool or definition

Open `DESIGNTOOLS` and choose a registered tool. For example, the adjacency tool returns the REL matrix and total closeness. CRAFT and QAP accept explicit flow inputs. Open a JSON definition to generate a form. A graph input overrides the matching value node.

```json
{
  "format": "design-definition",
  "id": "example::width",
  "version": "1.0.0",
  "inputs": {"w": {"type": "number", "minimum": 1, "default": 4}},
  "outputs": {},
  "body": {"kind": "graph", "nodes": {
    "w": {"op": "value"},
    "answer": {"op": "double", "in": ["w"]}
  }}
}
```

Python files can supply the same form through header lines. Open a trusted .py file, review the inputs and press **Run**. Editing is off by default. The worker runs inside the BIM frame and requires a served page and browser support for WebAssembly JSPI.

```python
# input n: integer(1..20) = 7 | Copies
import cadcraft
print(cadcraft.inputs["n"] * 6)
print(len(cadcraft.programme()["items"]))
```

## Model graph and design exploration

Run `MODELGRAPH` or open Model graph in Programme. The starting example links two dimensions to floor area and perimeter. Select a card to edit it. Drag a card to snap it to the 20-unit grid. Drag an output port to an input to replace a connection. Pan on empty space and zoom with the wheel or a pinch. Right-click or hold a card for its menu. **Pop out** opens a second view. Reopen a stale view after changing the graph elsewhere.

- Add a value, formula or read-only design tool. Select the receiving node, choose a source, enter an optional output path such as `score.maxAreaError` and name the receiving argument. **Connect** refuses cycles. Click a wire label to disconnect it. Tool constants use a JSON object. Wired inputs override constants.
- For a study of the current building, import a programme first and choose **Programme study**. This replaces the current graph in one undo step. It varies room depth and corridor width, maximizes fill and minimizes worst area error. **Explore** compares up to 500 distinct stepped samples. The parallel coordinates chart highlights Pareto candidates in green. Pattern search polls neighbours using the first objective in node order.
- **Use** sets the graph inputs. Select the plan node and click **Place rooms** to apply that study to the active building. Model edits never run during sampling. For an edit node, inspect the pending arguments and press **Run edit**.
- **Export** creates a definition for the Design tools form. Opening a BimCraft visual script preserves its node identifiers, links and positions. On HTTP, **Preview script** runs the bundled geometry and calculation nodes. Use **Convert to nodes** for number, text, toggle, expression, series, range and watch nodes. Other types are omitted on conversion. Export the original script before conversion for commands requiring BIM model access.

## Reproduce the checks

Run `npm test` and `npm run check`. With Python Playwright and Chromium installed, run `python tests/e2e/bim_phase353_361_design_check.py`. The separate `python docs/research/experiments/adaptive-layout/verify-python-host.py` compares top-level module loading from file and HTTP. Chromium rejected the local file import and returned 42 over HTTP.
