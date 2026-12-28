# V411 spec: what is drawn stays still when the right panel opens

The owner, 2026-12-28: "fix the buildings jumping when the right panel opens", with a picture of the split view.

## 1. What it does for the user

The panel at the right opens, shuts or is sized, and no building moves on the screen, near or far. In the split view, the model and the other app go on sharing all the room beside the panel.

## 2. What was wrong

- **The jump (V407).** The camera was moved sideways by what the middle of the drawing went. That holds the picture still at one distance from the eye only. Measured at 1440 px with five buildings, the farthest-moved point
  went 37 px when the panel opened and 48 px when its edge was dragged.
- **The empty strip (V349e).** The split measured the room again when what the drawing stands in changed size. The panel takes from the drawing and leaves that as it was, so a panel opened after Split left a strip as wide as itself.

## 3. How

- `A3D.cam.sh`: how far aside of the drawing's middle the camera looks, in heights of the drawing. `camMid(W,H)` (`core/mesh-primitives.js`) gives the pixel. It is an off-centre projection: the camera does not move, so near and far are both still.
- Every reader of the projection asks `camMid`: `toScreen`, `frProj`, `groundPoint`, `bimScreenRay` and `bimGlProjMatrix`, which serves WebGL, WebGPU, the map, picking and the rendered view.
- What puts the camera somewhere sets `sh` to 0: Zoom to Fit, a saved view, a section shut, a walk, an address, a lot, a field pin's view, a project opened.
- `bimRpStill` changes `sh` by what the middle went, and has the split measured first. Properties made small at the right does the same.
- The split watches the drawing itself too.

Weighed against it: the drawing left as wide as before, under the panel. Less to change, but Zoom to Fit and the labels would again have to keep clear of what covers them, which V407 did away with.

## 4. Not in this phase

- A half narrower than about 700 px gets Building's own small-screen layout, without its ribbon. In the owner's picture the Properties tab is empty beside it, with a window selected. Not found here with an empty building.
