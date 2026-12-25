# Third-party notices

## Lots from an address (V370)

Asked for when the user searches, never shipped with the app; credited on the card and kept with the lot. PWD parcels and zoning base
districts: City of Philadelphia, through OpenDataPhilly, as is, with no warranty. MapPLUTO: NYC Department of City Planning; it names no
licence and is published for information only, with no warranty. Kadastrale Kaart: Kadaster, through PDOK, CC BY 4.0.

## GeoLibre

`canvas_v10.html` (V135, find open data) contains the US open-data portal list and the ArcGIS Hub
and Socrata search logic from GeoLibre, ported to ES5. The sources are
`packages/plugins/src/plugins/us-{federal,state,local}-gis-catalogs.ts`, `arcgis-hub-api.ts` and
`socrata-api.ts` at commit 4ec853f of https://github.com/opengeos/GeoLibre.

    MIT License

    Copyright (c) 2026 Qiusheng Wu

    Permission is hereby granted, free of charge, to any person obtaining a copy
    of this software and associated documentation files (the "Software"), to deal
    in the Software without restriction, including without limitation the rights
    to use, copy, modify, merge, publish, distribute, sublicense, and/or sell
    copies of the Software, and to permit persons to whom the Software is
    furnished to do so, subject to the following conditions:

    The above copyright notice and this permission notice shall be included in all
    copies or substantial portions of the Software.

    THE SOFTWARE IS PROVIDED "AS IS", WITHOUT WARRANTY OF ANY KIND, EXPRESS OR
    IMPLIED, INCLUDING BUT NOT LIMITED TO THE WARRANTIES OF MERCHANTABILITY,
    FITNESS FOR A PARTICULAR PURPOSE AND NONINFRINGEMENT. IN NO EVENT SHALL THE
    AUTHORS OR COPYRIGHT HOLDERS BE LIABLE FOR ANY CLAIM, DAMAGES OR OTHER
    LIABILITY, WHETHER IN AN ACTION OF CONTRACT, TORT OR OTHERWISE, ARISING FROM,
    OUT OF OR IN CONNECTION WITH THE SOFTWARE OR THE USE OR OTHER DEALINGS IN THE
    SOFTWARE.

## openskp

`canvas_v10.html` (V163, open SketchUp files) contains the TypeScript reader of openskp, at commit
359d1836c9665484c193635796a54aef004babac of https://github.com/iamahsanmehmood/openskp: the code that
reads a `.skp` file (`parseSkp`, `buildScene`, `buildInstancedScene`, `SkpParseError` and what they
use). It is bundled with the two packages below and compiled to ES5 syntax, unchanged otherwise, by
`tools/openskp/build_reader.mjs`; the result is `vendor/openskp/openskp_reader.es5.js`. The test
files in `tests/skp/` are written by openskp's own writer (`tools/openskp/make_fixtures.mjs`), which
the app does not contain.

    MIT License

    Copyright (c) 2024-2026 Ahsan Mehmood

    Permission is hereby granted, free of charge, to any person obtaining a copy
    of this software and associated documentation files (the "Software"), to deal
    in the Software without restriction, including without limitation the rights
    to use, copy, modify, merge, publish, distribute, sublicense, and/or sell
    copies of the Software, and to permit persons to whom the Software is
    furnished to do so, subject to the following conditions:

    The above copyright notice and this permission notice shall be included in all
    copies or substantial portions of the Software.

    THE SOFTWARE IS PROVIDED "AS IS", WITHOUT WARRANTY OF ANY KIND, EXPRESS OR
    IMPLIED, INCLUDING BUT NOT LIMITED TO THE WARRANTIES OF MERCHANTABILITY,
    FITNESS FOR A PARTICULAR PURPOSE AND NONINFRINGEMENT. IN NO EVENT SHALL THE
    AUTHORS OR COPYRIGHT HOLDERS BE LIABLE FOR ANY CLAIM, DAMAGES OR OTHER
    LIABILITY, WHETHER IN AN ACTION OF CONTRACT, TORT OR OTHERWISE, ARISING FROM,
    OUT OF OR IN CONNECTION WITH THE SOFTWARE OR THE USE OR OTHER DEALINGS IN THE
    SOFTWARE.

## fflate

Bundled into the SketchUp reader above (it opens the ZIP that SketchUp 2021 and later save):
fflate 0.8.3, https://github.com/101arrowz/fflate.

    MIT License

    Copyright (c) 2026 Arjun Barrett

    Permission is hereby granted, free of charge, to any person obtaining a copy
    of this software and associated documentation files (the "Software"), to deal
    in the Software without restriction, including without limitation the rights
    to use, copy, modify, merge, publish, distribute, sublicense, and/or sell
    copies of the Software, and to permit persons to whom the Software is
    furnished to do so, subject to the following conditions:

    The above copyright notice and this permission notice shall be included in all
    copies or substantial portions of the Software.

    THE SOFTWARE IS PROVIDED "AS IS", WITHOUT WARRANTY OF ANY KIND, EXPRESS OR
    IMPLIED, INCLUDING BUT NOT LIMITED TO THE WARRANTIES OF MERCHANTABILITY,
    FITNESS FOR A PARTICULAR PURPOSE AND NONINFRINGEMENT. IN NO EVENT SHALL THE
    AUTHORS OR COPYRIGHT HOLDERS BE LIABLE FOR ANY CLAIM, DAMAGES OR OTHER
    LIABILITY, WHETHER IN AN ACTION OF CONTRACT, TORT OR OTHERWISE, ARISING FROM,
    OUT OF OR IN CONNECTION WITH THE SOFTWARE OR THE USE OR OTHER DEALINGS IN THE
    SOFTWARE.

## earcut

Bundled into the SketchUp reader above (it splits SketchUp's faces into triangles): earcut 3.2.4,
https://github.com/mapbox/earcut.

    ISC License

    Copyright (c) 2026, Mapbox

    Permission to use, copy, modify, and/or distribute this software for any purpose
    with or without fee is hereby granted, provided that the above copyright notice
    and this permission notice appear in all copies.

    THE SOFTWARE IS PROVIDED "AS IS" AND THE AUTHOR DISCLAIMS ALL WARRANTIES WITH
    REGARD TO THIS SOFTWARE INCLUDING ALL IMPLIED WARRANTIES OF MERCHANTABILITY AND
    FITNESS. IN NO EVENT SHALL THE AUTHOR BE LIABLE FOR ANY SPECIAL, DIRECT,
    INDIRECT, OR CONSEQUENTIAL DAMAGES OR ANY DAMAGES WHATSOEVER RESULTING FROM LOSS
    OF USE, DATA OR PROFITS, WHETHER IN AN ACTION OF CONTRACT, NEGLIGENCE OR OTHER
    TORTIOUS ACTION, ARISING OUT OF OR IN CONNECTION WITH THE USE OR PERFORMANCE OF
    THIS SOFTWARE.

## ColorBrewer (V136, V173a)

The colour ramps of the colour lens and of graduated data layers (`src/js/engine/map/colour-ramps.js`)
are ColorBrewer 2.0's schemes: YlOrRd, YlGnBu, Blues, Greens, Purples, Greys, RdBu and RdYlBu, each at
its class counts, as https://github.com/axismaps/colorbrewer's `colorbrewer_schemes.js` gives them
(read 2026-11-07). The file's colours were written into ours by a script
(`docs/research/experiments/v173-classify/colorbrewer_write.py`), not typed by hand.

The schemes file's own notice, and the repository's licence (its `LICENCE.txt`, Apache 2.0; the
repository states no copyright line of its own):

    This product includes color specifications and designs developed by Cynthia Brewer
    (http://colorbrewer.org/).

    Licensed under the Apache License, Version 2.0 (the "License"); you may not use this file
    except in compliance with the License. You may obtain a copy of the License at
    http://www.apache.org/licenses/LICENSE-2.0
    Unless required by applicable law or agreed to in writing, software distributed under the
    License is distributed on an "AS IS" BASIS, WITHOUT WARRANTIES OR CONDITIONS OF ANY KIND,
    either express or implied. See the License for the specific language governing permissions
    and limitations under the License.


## polylabel (V173b)

The method of `bimPolyLabel` in `src/js/engine/map/data-labels.js`, which places a data layer's label at an
area's pole of inaccessibility, is polylabel 2.1.0's (https://github.com/mapbox/polylabel, `polylabel.js`,
read 2026-11-08), rewritten in ES5 without its version 2 block skipping and its tinyqueue dependency.

    ISC License
    Copyright (c) 2026 Mapbox

    Permission to use, copy, modify, and/or distribute this software for any purpose
    with or without fee is hereby granted, provided that the above copyright notice
    and this permission notice appear in all copies.

    THE SOFTWARE IS PROVIDED "AS IS" AND ISC DISCLAIMS ALL WARRANTIES WITH REGARD TO
    THIS SOFTWARE INCLUDING ALL IMPLIED WARRANTIES OF MERCHANTABILITY AND FITNESS.
    IN NO EVENT SHALL ISC BE LIABLE FOR ANY SPECIAL, DIRECT, INDIRECT, OR
    CONSEQUENTIAL DAMAGES OR ANY DAMAGES WHATSOEVER RESULTING FROM LOSS OF USE, DATA
    OR PROFITS, WHETHER IN AN ACTION OF CONTRACT, NEGLIGENCE OR OTHER TORTIOUS
    ACTION, ARISING OUT OF OR IN CONNECTION WITH THE USE OR PERFORMANCE OF THIS
    SOFTWARE.


## Ladybug Tools and Pyodide (V172b, served beside the app in runtime/)

The weather and comfort analyses run Ladybug Tools' own Python, unchanged, in the browser through Pyodide, loaded
only when one is run. The files are committed under `runtime/`, each pinned by its SHA-256 in
`runtime/MANIFEST.json` (`tools/check_runtime.py` checks them), and Pages serves them at `runtime/`. They are not
part of `canvas_v10.html`. Their licences travel with them:

- **Pyodide 0.29.5**, https://github.com/pyodide/pyodide, the npm package `pyodide@0.29.5`: Mozilla Public License
  2.0, `runtime/pyodide/0.29.5/LICENSE`. It carries CPython 3.13.2 and its standard library, under the Python
  Software Foundation licence, `runtime/pyodide/0.29.5/CPython-LICENSE`.
- **ladybug-core 0.44.63, ladybug-geometry 1.35.7, ladybug-comfort 0.19.13**, https://github.com/ladybug-tools, from
  PyPI: GNU Affero General Public License 3.0, each wheel's `dist-info/licenses/LICENSE`. The owner accepted the
  AGPL for the app on 2026-10-26 (`docs/research/research-ladybug-tools.md`, 2); their source is the wheels themselves
  and their repositories, and this app's is this repository.
- **click 8.3.3**, https://github.com/pallets/click, from PyPI (ladybug-core requires it): BSD-3-Clause, its
  wheel's `dist-info/licenses/LICENSE.txt`.
- **numpy 2.2.5** (V172c), https://numpy.org, Pyodide 0.29.5's own build
  (`runtime/pyodide/0.29.5/numpy-2.2.5-cp313-cp313-pyemscripten_2025_0_wasm32.whl`, its SHA-256 as Pyodide's lock
  file pins it): BSD-3-Clause, its wheel's `dist-info/LICENSE.txt`, with its bundled parts' licences in `numpy/`.
- **ladybug-radiance 0.2.12** (V172c), https://github.com/ladybug-tools/ladybug-radiance, from PyPI: AGPL-3.0, its
  wheel's `dist-info/licenses/LICENSE`, as the other Ladybug packages above.
- **Radiance's gendaymtx** (V172c), https://github.com/LBNL-ETA/Radiance at the release `rad6R0P1a` (`7abde14f`), written by Ian Ashdown and
  Greg Ward: eight of its C files compiled unchanged to WebAssembly (`runtime/radiance/gendaymtx.wasm`, by
  `tools/gendaymtx/build_wasm.py`, against wasi-sdk 22's sysroot, wasi-libc under its own permissive licences).
  The Radiance Software License 2.0, a BSD-3-style licence, Copyright (c) 1990 to 2025, The Regents of the
  University of California, through Lawrence Berkeley National Laboratory: `runtime/radiance/LICENSE`.

V172b's suite checks these analyses against values read from two more sources; neither is in the build:

- **UTCI_a002** (Peter Bröde, October 2009, released for public use after COST Action 730), utci.org's
  `UTCI Program Code.zip`: the 210 coefficients of its polynomial, with their powers, and its saturation vapour
  pressure's eight constants, in `tests/ladybug_reference.py`. The program's text is not copied.
- **validation-data-comfort-models v1.1.0** (Federico Tartarini, https://github.com/FedericoTartarini/validation-data-comfort-models,
  MIT): ISO 7730:2005's 12 PMV cases and UTCI's 8 in-range values, as numbers, in `tests/ladybug_reference.py`.

## three.js (V194, served beside the app in runtime/)

`runtime/three/0.186.1/bim-three.min.js` is three.js 0.186.1 (https://github.com/mrdoob/three.js), every file
unchanged as published on npm, bundled into one classic script by `tools/three/build_three.mjs`. It is not part
of `canvas_v10.html`; the rendered view loads it when first asked for. Its licence is beside it.

    The MIT License

    Copyright © 2010-2026 three.js authors

    Permission is hereby granted, free of charge, to any person obtaining a copy
    of this software and associated documentation files (the "Software"), to deal
    in the Software without restriction, including without limitation the rights
    to use, copy, modify, merge, publish, distribute, sublicense, and/or sell
    copies of the Software, and to permit persons to whom the Software is
    furnished to do so, subject to the following conditions:

    The above copyright notice and this permission notice shall be included in
    all copies or substantial portions of the Software.

    THE SOFTWARE IS PROVIDED "AS IS", WITHOUT WARRANTY OF ANY KIND, EXPRESS OR
    IMPLIED, INCLUDING BUT NOT LIMITED TO THE WARRANTIES OF MERCHANTABILITY,
    FITNESS FOR A PARTICULAR PURPOSE AND NONINFRINGEMENT. IN NO EVENT SHALL THE
    AUTHORS OR COPYRIGHT HOLDERS BE LIABLE FOR ANY CLAIM, DAMAGES OR OTHER
    LIABILITY, WHETHER IN AN ACTION OF CONTRACT, TORT OR OTHERWISE, ARISING FROM,
    OUT OF OR IN CONNECTION WITH THE SOFTWARE OR THE USE OR OTHER DEALINGS IN
    THE SOFTWARE.

## Jolt Physics (V203, served beside the app in runtime/)

`runtime/jolt/1.1.1/bim-jolt.min.js` is JoltPhysics.js 1.1.1 (https://github.com/jrouwe/JoltPhysics.js), the
JavaScript and WebAssembly build of Jolt Physics (https://github.com/jrouwe/JoltPhysics), its `wasm-compat` file
unchanged as published on npm, bundled into one classic script by `tools/jolt/build_jolt.mjs`. It is not part of
`canvas_v10.html`; the walkthrough loads it when Walk is first used. Its licence is beside it.

    MIT License

    Copyright (c) 2022-2024 Jorrit Rouwe

    Permission is hereby granted, free of charge, to any person obtaining a copy
    of this software and associated documentation files (the "Software"), to deal
    in the Software without restriction, including without limitation the rights
    to use, copy, modify, merge, publish, distribute, sublicense, and/or sell
    copies of the Software, and to permit persons to whom the Software is
    furnished to do so, subject to the following conditions:

    The above copyright notice and this permission notice shall be included in all
    copies or substantial portions of the Software.

    THE SOFTWARE IS PROVIDED "AS IS", WITHOUT WARRANTY OF ANY KIND, EXPRESS OR
    IMPLIED, INCLUDING BUT NOT LIMITED TO THE WARRANTIES OF MERCHANTABILITY,
    FITNESS FOR A PARTICULAR PURPOSE AND NONINFRINGEMENT. IN NO EVENT SHALL THE
    AUTHORS OR COPYRIGHT HOLDERS BE LIABLE FOR ANY CLAIM, DAMAGES OR OTHER
    LIABILITY, WHETHER IN AN ACTION OF CONTRACT, TORT OR OTHERWISE, ARISING FROM,
    OUT OF OR IN CONNECTION WITH THE SOFTWARE OR THE USE OR OTHER DEALINGS IN THE
    SOFTWARE.

## three.js's glTF addons and Draco (V195)

The same bundle carries three.js's `GLTFLoader`, `GLTFExporter` and `DRACOLoader` (MIT, as above) and its meshopt
decoder (`examples/jsm/libs/meshopt_decoder.module.js`, MIT, Copyright (c) 2016-2024 Arseny Kapoulkine). Beside it,
`runtime/three/0.186.1/draco/` holds Draco's glTF decoder, `draco_decoder.wasm` and `draco_wasm_wrapper.js`, as
three.js ships them, from https://github.com/google/draco, under the Apache License, Version 2.0
(https://www.apache.org/licenses/LICENSE-2.0). They are fetched only to read a Draco-compressed glTF file.

## BimCraft's browser edition 0.11.0 (V309)

`runtime/bimcraft-app/0.11.0/` is the browser edition of BimCraft 0.11.0, `bimcraft-browser-edition-v0.11.0.zip` from
the release `bimcraft-v0.11.0` of https://github.com/getcadcraft/bimcraft (SHA-256
5430bea9cd230633c77adb4ab559ba32b43ab77bad341adaced0563c75f2f3bf), under the Apache License, Version 2.0. Its files are
copied byte for byte by `tools/bimcraft/copy_edition.py`, except the language files of the 75 languages other than
English, and two edits to `index.html` (the language list, and the "Save for offline" list without the files left out);
`FILES.json` there records every file and index.html's original SHA-256. Its LICENSE, NOTICE, PROVENANCE.md,
TRADEMARKS.md and THIRD_PARTY.md ship beside it, unchanged: THIRD_PARTY.md names each library it carries and its licence
(MIT, ISC, BSD-3-Clause and Apache-2.0; OFL-1.1 for the Liberation Sans and Archivo fonts; the Unlicense for
robust-predicates; PSF-2.0 for CPython as WebAssembly). "BimCraft" and "CadCraft" are their owner's names, used here only
to say whose program this is (TRADEMARKS.md).

Since V310 the copy is changed, so, as TRADEMARKS.md asks of a changed copy that is shared, it carries this app's own
name and not BimCraft's: `copy_edition.py` replaces the names BimCraft and CadCraft with "World BIM Platform" in the
app's text files (what a person reads, and what an exported file names as the program that made it; IFC data names such
as `CadCraft_Port` are kept), replaces the favicon (their logo) with this app's own, and adds `assets/css/brand.css`
(this app's look; BimCraft's own bar hidden). It is based on BimCraft by The Data Design Group, Inc., and is not made
or endorsed by them. The legal files above ship unchanged.

## cc-ifc, BimCraft's IFC engine, and Manifold (V196)

`vendor/cc-ifc/ifc/` is `app/ifc/` of https://github.com/getcadcraft/bimcraft at commit cfbd948, unchanged, under the
Apache License, Version 2.0, with that repository's LICENSE, NOTICE and PROVENANCE.md beside it (BimCraft's NOTICE is
quoted under "BimCraft (V194)" below). `runtime/cc-ifc/cfbd948/bim-ifc.min.js` bundles it, unchanged, with the loader
of Manifold 3.5.4 (https://github.com/elalish/manifold, npm `manifold-3d`, Apache License 2.0, Copyright the Manifold
authors), whose `manifold.wasm` and licence (`MANIFOLD-LICENSE`) are beside it. They are loaded only when an IFC file
is opened. web-ifc (MPL-2.0) was run only as a test oracle in the research (`docs/research/experiments/v196-ifc/`)
and is not shipped.

## BimCraft (V194)

The rendered view's method and its sky and sampling tables (`src/js/engine/render/rendered-core.js`) follow
`app/render/render-core.js` and `app/render/looks.js` at commit cfbd948 of https://github.com/getcadcraft/bimcraft,
rewritten in ES5 and changed as that file's header says. BimCraft's NOTICE:

    BimCraft
    Copyright 2026 The Data Design Group, Inc.

    This product is licensed under the Apache License, Version 2.0.

Licensed under the Apache License, Version 2.0; a copy is at https://www.apache.org/licenses/LICENSE-2.0.
CadCraft and its apps' names are trademarks of The Data Design Group, Inc. and are not used by this app.

## valdrada (credited; no code copied)

V171's traffic and people simulation (`src/js/engine/simulation/`) follows the approach of valdrada, a city traffic
simulator (https://github.com/mkturkcan/valdrada, MIT), as the owner chose (`docs/research/research-valdrada.md`): cars
following by the Intelligent Driver Model, lane changes by MOBIL, the site's streets only, and the agents in typed
arrays allocated once. No code of valdrada's is in the build: the simulation is written from the models' papers and
the other sources in `docs/research/research-traffic.md`, and its values are the standards registry's, each with its
source. valdrada's NYC city compiler, renderer and models are not used.

## OpenBridge UI asset intake (not yet integrated into canvas_v10.html)

OpenBridge webcomponents, Ocean Industries Concept Lab (OICL).
Pinned commit: `eb2013003cbb323ded47674576e5b273df0a2566` (`2.0.0-next.9`).
Source: https://github.com/Ocean-Industries-Concept-Lab/openbridge-webcomponents/blob/eb2013003cbb323ded47674576e5b273df0a2566/LICENSE.TXT

The pinned LICENSE.TXT and package metadata directly license this snapshot under
Apache-2.0. The original license (including its copyright appendix) is preserved
verbatim at `vendor/openbridge/LICENSE.TXT`. Do not substitute a newer upstream
revision without reviewing its license: the reviewed newer revision starts under
AGPL-3.0-only and offers Apache-2.0 after a per-version 180-day delay.

Modifications: extracted 17 static SVGs from TypeScript wrappers (geometry unchanged);
added an ES5 lookup/accessibility adapter; selected and scoped theme/sizing tokens.
Original wrappers and palette CSS are preserved as source references only, never executed
or loaded by the production app. Per-file provenance and checksums: `vendor/openbridge/manifest.json`.
Some upstream names identify Google-derived icons; preserve these names and source attribution.
No Figma files, fonts, logos or maritime certification claims are included.
