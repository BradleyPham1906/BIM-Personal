# Notion: the project, its tasks and its documentation

The owner (2026-10-19) asked for the project to be kept up to date in their Notion while we work:
"the code base, documentations, researches, tasks, PR". This note is how: where each thing goes, how the
databases relate, what to update at each step of a phase, and the page of every file and phase already
there. The repository stays the source of truth; Notion mirrors it, summarised and linked.

Claude updates Notion through the Notion connector (the `mcp__Notion__*` tools) during the session. Nothing
in the repository calls Notion, and no token is kept anywhere.

## Where each thing goes

| What | Notion | Its page or data source |
|---|---|---|
| The project | **World BIM Platform**, a Project in G/P/R DB | page `3f0cbfcc3a388044a55ffa8af0adead8` (data source `collection://0cee9d47-b3fa-4db1-8e28-3bf844b860c1`) |
| Phases (tasks) | Internal Task DB | `collection://116a8dcf-c55a-4117-9314-f2d817793fb5` |
| Research notes, the plan, PIPELINE, the build contract, the log, the guide | Documentation DB | `collection://ed82f30c-ef60-43e9-8e4f-2d90d87a8942` |
| Pull requests | a line in the phase's task page, under Pull requests | (no database of their own) |

## The relations (two-way; set one side and Notion fills the other)

- Documentation DB **Projects** <-> G/P/R DB **Related Documentations**. Every doc of this project has Projects = World BIM Platform.
- Internal Task DB **Related G/P/R** <-> G/P/R DB **Tasks**. Every phase has Related G/P/R = World BIM Platform.
- Internal Task DB **Documentation** <-> Documentation DB **Related Tasks**. A phase lists the notes it was researched or built from.

Checked 2026-10-19: a doc created with Projects set appeared in the project's Related Documentations.

## The fields we fill

**A phase** (Internal Task DB): Task Name `V### Title` (as PIPELINE's ordered path names it); Type `Deliverables`
(`Work Package` for a track or the V1-V138 history); Status `Inbox` (planned), `In Progress` (being researched or built,
or its PR is open), `Completed` (its PR merged), `Paused` (parked); Task Overview, the scope in a sentence or a few;
Completed on (hide), the merge date; Related G/P/R; Documentation. The page: Scope, Notes, Pull requests.

**A document** (Documentation DB): Name, the file's own title; Record Type `Report` (a research note, the log),
`Specification` (the plan, PIPELINE), `SOP` (the build contract, CLAUDE.md, the research protocol), `Manual` (the user
guide), `Reference` (third-party notices); Description; URL, the file on GitHub's main branch; Version, the phases it
serves; Status `Active`; Authors/ Creators `Brad Pham, with Claude Code`; Projects. The page: the source link, a summary,
the file's sections, and the line that GitHub is the source of truth. Never the file's full text.

**A research note's page** (the owner, 2026-10-31: the pages were "not very extensive research at all") carries the
research itself, not only its outline, so the owner can judge it in Notion: the abstract; the question and each
hypothesis with its outcome; the method (how many sources of each kind, the searches, the experiments, the
independent check); the findings, each with its evidence, level and confidence; the alternatives table and the
recommendation; the experiments' numbers; the risks; what is still open; the owner's decisions; and the full list of
references with links. What stays out: code, scripts and copies of upstream documents, which live in the repository.
A note's page is rewritten when its note changes, so the two never disagree.

## At each step of a phase

1. **Research starts:** the phase's task to `In Progress`. A new research note gets a Documentation DB page (Projects, and
   the phase in its Related Tasks); an amended note gets its page's Contents and Description brought up to date.
2. **The owner's decisions:** they are in the note; its page's summary says they were asked and what was chosen.
3. **PR opened:** a line under the task's Pull requests, `(open)`.
4. **PR merged:** the line says `(merged YYYY-MM-DD)`; the task to `Completed` with Completed on; its scope as built;
   the next phase in PIPELINE marked Start here goes to `In Progress` when its work begins.
5. **The project page:** its "Where the project stands" table (build, hash, size, tests, Now, Next) from docs/dev/PIPELINE.md.
6. **A new phase or row in PIPELINE's ordered path:** a new task; a row removed or renumbered: its task renamed or
   archived, never left stale. Add the new page to the tables below in the same commit.

Search Notion before creating anything, so nothing is made twice.

## Documentation DB pages

| File | Page |
|---|---|
| `CLAUDE.md` | `3fecbfcc3a3881398724f1ee2fd9765e` |
| `docs/dev/CLAUDE_INSTRUCTIONS.md` | `3fecbfcc3a3881448252ca6f0316e029` |
| `docs/dev/PIPELINE.md` | `3fecbfcc3a38814686afe3fbf3c64882` |
| `THIRD_PARTY_NOTICES.md` | `3fecbfcc3a3881518161cc8c65e511c6` |
| `docs/dev/canvas_v10_STATUS.md` | `3fecbfcc3a388169bcdcfb4f0ab28149` |
| `docs/src/` | `3fecbfcc3a38817784eccd9b91488ee9` |
| `docs/research/plan-v167-v170.md` | `3fecbfcc3a3881de90ecc1541d3685ea` |
| `docs/research/research-ai-zoning.md` (and `experiments/ai-zoning/`) | `443cbfcc3a38818f9df4ebc2b73b09de` |
| `docs/research/research-open-revit.md` | `443cbfcc3a388149b92cef01a35c39c7` |
| `docs/research/research-access-people.md` | `3fecbfcc3a3881598684fed1479bb711` |
| `docs/research/research-analysis-workspace.md` | `404cbfcc3a3881aaa157c4d99f450c3d` |
| `docs/research/research-archimap-site-report.md` | `40bcbfcc3a3881d5985acef03d120b1b` |
| `docs/research/research-program-to-plan.md` (and its folder) | `41acbfcc3a3881efa777e71e7d2182ea` |
| `docs/research/research-algorithmic-design.md` (and its folder) | `419cbfcc3a388166aaf4f10da9849507` (task: `419cbfcc3a3881178f6cdad201c92900`) |
| `docs/research/research-physical-world.md` (and its folder) | `41fcbfcc3a388199add3e1ec27affe0c` (tasks V239 to V247: `41fcbfcc3a3881cca911de2d782f45cf`, `41fcbfcc3a388151b408d22885b53ff0`, `41fcbfcc3a3881728e77f8b7fa8b05ac`, `41fcbfcc3a38815bbd28e6cbba672cfd`, `41fcbfcc3a388111929cef26d8755359`, `41fcbfcc3a3881b88a67e5deaff06b74`, `41fcbfcc3a3881f4ba70e657a79cb21d`, `41fcbfcc3a3881d98a30c2eebb8f378d`, `41fcbfcc3a3881768c09c78f830bc894`) |
| `docs/research/research-adaptive-layout.md` (and its folder) | `433cbfcc3a38814698baf9be91a1a107` (tasks V353 to V361: `434cbfcc3a388151b11ded1dea1cdd17`, `434cbfcc3a3881cd8aadc3ffac0086cf`, `434cbfcc3a388186ba88e91c2b09fda5`, `434cbfcc3a3881aa81e0ecb74e61b322`, `434cbfcc3a388172aaaaff6aed7e624b`, `434cbfcc3a388162b2b2ddff298f45c6`, `434cbfcc3a388157a810d6bab91a4792`, `434cbfcc3a38819facd8cc7465ab9972`, `434cbfcc3a3881e9a98ef782b5e79c77`) |
| `docs/research/research-alignment.md` | `3fecbfcc3a3881e881cdd2408e75b9a5` |
| `docs/research/research-animation.md` | `403cbfcc3a388101837ec19cf0e0a894` |
| `docs/research/research-traffic.md` | `403cbfcc3a388128b93be79356396b92` |
| `docs/research/research-arcgis-site-analysis.md` | `3fecbfcc3a388106bad2c9be7ba8111c` |
| `docs/research/research-analyze-present.md` (and `experiments/v366-analyze-present/`) | `440cbfcc3a38818bbfd9ca401c05ef45` (tasks V366, V367: `440cbfcc3a388101ada7d31052c760db`, `440cbfcc3a3881a0840bc721d39719f4`) |
| `docs/research/research-archidiagram.md` | `3fecbfcc3a388195adb9e5492391d6e2` |
| `docs/research/research-assets.md` | `3fecbfcc3a38811a8256d14749e71ebd` |
| `docs/research/research-bim-hub.md` | `3fecbfcc3a3881bea10cea15da11cf25` |
| `docs/research/research-bridge-splatting.md` | `3fecbfcc3a3881498a60ca0023b27baf` |
| `docs/research/research-climate-risk-presentation.md` | `3fecbfcc3a388187a1d4ecefbe1cae25` |
| `docs/research/research-colour-by.md` | `3fecbfcc3a3881d8bf07c622edde1065` |
| `docs/research/research-contents-pane.md` (and its folder) | `412cbfcc3a38819ea8eed3ce19c7e2b6` |
| `docs/research/research-presentation-boards.md` (and its folder) | `412cbfcc3a388164935aca3df068e036` |
| `docs/research/research-command-ui.md` | `3fecbfcc3a388116877ad4d6ba1f045d` |
| `docs/research/research-data-layers.md` | `3fecbfcc3a38813daa7afbbaf0e0d980` |
| `docs/research/research-direct-manipulation.md` | `3fecbfcc3a3881eb8b12d278112ac615` |
| `docs/research/research-field-autonomy.md` | `3fecbfcc3a38819990fed43c7289488e` |
| `docs/research/research-giraffe.md` | `3fecbfcc3a3881e5a131fafce16dcc73` |
| `docs/research/research-giraffe-snaptrude.md` (and `experiments/giraffe-snaptrude/`) | `441cbfcc3a3881f2b268f87850dac4db` (tasks V376 to V401: `441cbfcc3a388151b99dffa51c4206fe`, `441cbfcc3a3881cb8e80d06be2386399`, `442cbfcc3a38816ca9add92a073aac19`, `442cbfcc3a388153a2efd05909561036`, `442cbfcc3a388176add1ee18c063469c`, `442cbfcc3a38814b8da9d516f903b370`, `442cbfcc3a3881c9882ff7184009fe7c`, `442cbfcc3a388193b072c50d09a9091d`, `442cbfcc3a388105965fc17283bd3650`, `442cbfcc3a3881359b46f280f05612a0`, `442cbfcc3a3881ffb8e4d9ee1d9a0ce2`, `442cbfcc3a388143b2c8c872517d3d51`, `442cbfcc3a38814aa51df59667ca576d`, `442cbfcc3a388182ab93e7388fc1f15b`, `442cbfcc3a388136831fddfe791337d2`, `442cbfcc3a3881198841dfdfe4c51a09`, `442cbfcc3a388107bcd1d07a919a32a7`, `442cbfcc3a388148aab6e22e10a5958a`, `442cbfcc3a38811a987bf3ab3928a03d`, `443cbfcc3a3881cb8d9adf0cdc70459d`, `443cbfcc3a3881068c35eaeda45815ec`, `443cbfcc3a38816bb4a8d4b981ed410d`, `443cbfcc3a3881d9b9bed8b8bd5c758a`, `443cbfcc3a3881268312f0a04f7d9501`, `443cbfcc3a3881f1ac49ec83b2f540fe`, `443cbfcc3a3881188de1e80cec0606b7`) |
| `docs/research/research-interface-order.md` (and `experiments/v402-interface/`) | `443cbfcc3a3881319c82ff46112c66d4` (tasks V402 to V409: `443cbfcc3a388181b9c0d12df77c75a0`, `443cbfcc3a388122b3daf3f3a1349475`, `443cbfcc3a388184bd90d7c970967829`, `443cbfcc3a38816f8b4dca3fb0ba5d49`, `443cbfcc3a3881eab0c4ea91f2a98c4c`, `443cbfcc3a38812b8f0bce4749447522`, `443cbfcc3a38811d8832e63054818167`, `443cbfcc3a3881a7bbf8c9191dc04c78`) |
| `docs/research/research-ladybug-tools.md` | `405cbfcc3a38819dbbdce4dc211a6b8f` |
| `docs/research/research-ladybug-weather-comfort.md` | `40acbfcc3a388171a683cf330197d199` |
| `docs/research/research-ladybug-sun-radiation.md` | `40bcbfcc3a3881ec9351cd2a8a19e78c` |
| `docs/research/research-lod-reconstruction.md` | `3fecbfcc3a38812abfbcd3f4172e02bd` |
| `docs/research/research-mass-to-building.md` (and `experiments/v364-mass-building/`) | `440cbfcc3a3881feb19bd603f2c0ff06` (tasks V364, V365: `440cbfcc3a3881c38c9ad4303a89aec5`, `440cbfcc3a38813580c5ecded2d7c456`) |
| `docs/research/research-site-mass.md` | `441cbfcc3a3881058095f0341364c9ee` (tasks V370, V371: `441cbfcc3a3881a08221ec16e388f01f`, `441cbfcc3a3881bd8197c22ba79e0bfa`) |
| `docs/research/research-first-press.md` (and `experiments/v373-first-press/`) | `441cbfcc3a388194a971dff5e3addea9` (task V373: `441cbfcc3a3881098ae5fd713b191f00`) |
| `docs/research/research-work-by-role.md` (and `experiments/v374-work-by-role/`) | `441cbfcc3a3881de8a61e93e7d051c88` (task V374: `441cbfcc3a3881478b86e5632a308ad7`) |
| `docs/research/research-lot-to-money.md` (and `experiments/v375-lot-to-money/`) | `441cbfcc3a3881048145d11c02a190f3` (task V375: `441cbfcc3a38813e9010c02f334d470f`) |
| `docs/research/research-map.md` | `3fecbfcc3a3881b3a039fa3dba8ea81b` |
| `docs/research/research-local-storage.md` | `40acbfcc3a3881c6a32fcdb69d6cc78a` |
| `docs/research/research-mep-runs.md` | `3fecbfcc3a3881708aacf7e7009c4487` |
| `docs/research/research-one-analyze-boards.md` | `3fecbfcc3a3881efaae7f1be56cb24da` |
| `docs/research/research-open-data-portals.md` | `3fecbfcc3a388185b82cd124ddf0113c` |
| `docs/research/research-open-data.md` | `3fecbfcc3a3881a3a64ee704bbaa49b0` |
| `docs/research/research-panels.md` | `3fecbfcc3a3881908e46fb3e820de67a` |
| `docs/research/research-presentation-panels.md` | `3fecbfcc3a388173b1cfc01bc48185ab` |
| `docs/research/research-protocol.md` | `3fecbfcc3a38816aa733fe59b1b78c06` |
| `docs/research/research-rhino-guide-gap.md` | `3fecbfcc3a38817bb142c5ac90f40b59` |
| `docs/research/research-scale.md` | `3fecbfcc3a38810a913afad3f717a22f` |
| `docs/research/research-shortcuts-ui.md` | `3fecbfcc3a38817da2f7e01e671abde6` |
| `docs/research/research-site-analysis-in-model.md` | `3fecbfcc3a388110af17e44a1e218379` |
| `docs/research/research-site-analysis-process.md` | `3fecbfcc3a388173ac14ca668847413c` |
| `docs/research/research-site-analysis-tools.md` | `406cbfcc3a388114a854d7a89cdd935e` |
| `docs/research/research-site-context.md` | `3fecbfcc3a3881d694bac9967c6cd6a7` |
| `docs/research/research-sketchup-import.md` | `3fecbfcc3a3881be999bf09d57837e20` |
| `docs/research/research-standards-inventory.md` | `3fecbfcc3a3881acab9be7601d152b90` |
| `docs/research/research-standards-registry.md` | `3fecbfcc3a38810cab96f27728e46d6e` |
| `docs/research/research-structural-ui.md` | `3fecbfcc3a38818d8c70d61677ab9d5e` |
| `docs/research/research-sun-path.md` | `405cbfcc3a3881db83a8f135f145ff25` |
| `docs/research/research-survey-check.md` | `3fecbfcc3a3881628cfcc1c30a343b34` |
| `docs/research/research-tools-panel.md` | `3fecbfcc3a3881a48a6ce529e29f7876` |
| `docs/research/research-usages.md` | `3fecbfcc3a3881ac8050e475f67cc902` |
| `docs/research/research-usd-brep.md` | `40bcbfcc3a3881aa8002e692ab9c6765` |
| `docs/research/research-valdrada.md` | `3fecbfcc3a3881b1a8b7edb323f75420` |
| `docs/research/research-walkthrough.md` (and `experiments/w1-walk/`) | `418cbfcc3a38815491c0c045b8bf2f8a` |
| `docs/research/research-zoning-envelope-yield.md` | `3fecbfcc3a388107b391f35fd6a8f7d4` |
| `docs/research/research-terrain-surface.md` (and `experiments/terrain-surface/`) | `41fcbfcc3a3881dc9a96d9d3095b807c` |
| `docs/research/research-devices-xr.md` (and `research-devices-xr/`) | `421cbfcc3a38810095d8d8c4a5c0273b` |
| `docs/research/research-xr-interaction.md` (and `research-xr-interaction/`) | `421cbfcc3a3881b69787efd51191c0e2` |

## Internal Task DB pages

| Phase | Page |
|---|---|
| V1-V138 The foundation (history) | `3fecbfcc3a38811091eee95d34c77629` |
| V139 | `3fecbfcc3a388191a761f899ca4bb879` |
| V140 | `3fecbfcc3a388116bac4f0e21719b4a3` |
| V141 | `3fecbfcc3a388133ba2ad5bf240b9216` |
| V142 | `3fecbfcc3a3881e384adfe918bf18266` |
| V143 | `3fecbfcc3a38815692b3e520b0d9edca` |
| V144 | `3fecbfcc3a38818ca12dc5d962b4a82b` |
| V145 | `3fecbfcc3a3881f4a0fcd8f7eb7c66f0` |
| V146 | `3fecbfcc3a3881ba97cff98677d2ccee` |
| V147 | `3fecbfcc3a38811083adfb73fc9f8e4c` |
| V148 | `3fecbfcc3a388122bb52cf96d662edc9` |
| V149 | `3fecbfcc3a3881628863c7ce21213f27` |
| V150 | `3fecbfcc3a3881d48fece8d183665f60` |
| V151 | `3fecbfcc3a3881758b7aca180b21b86a` |
| V152 | `3fecbfcc3a3881c2971dc7e69f9b8697` |
| V153 | `3fecbfcc3a38815699b6c3521cfca138` |
| V154 | `3fecbfcc3a38811d8e17e88a8c99c36b` |
| V155 | `3fecbfcc3a3881d597d6e300170b4254` |
| V156 | `3fecbfcc3a3881168419daea89f50a05` |
| V157 | `3fecbfcc3a38814883eaef2dd4b7ed27` |
| V158 | `3fecbfcc3a3881e882a7fa1434175475` |
| V159 | `3fecbfcc3a3881c19a1ff01c6785b4ed` |
| V160 | `3fecbfcc3a38811b8251c9ccfd9a501c` |
| V161 | `3fecbfcc3a3881c2adabf36ab6278f08` |
| V162 | `3fecbfcc3a3881c3964ce78e839d7b59` |
| V163 | `3fecbfcc3a3881e79559db154dfced5e` |
| V164 | `3fecbfcc3a3881d0b846f07a4ff6f2e3` |
| V165 | `3fecbfcc3a388186a9b1e5a6eccdca6e` |
| V166 | `3fecbfcc3a388191a1fcc176d00b209e` |
| V166b | `3fecbfcc3a3881f19de6f77eb7f8d347` |
| V166c | `3fecbfcc3a3881f4bec7cb7bbd9cbf5c` |
| V166d | `3fecbfcc3a38812bb2bfe7f2e0631161` |
| V167 | `3fecbfcc3a388132921aee72ead0c1cf` |
| V168 | `3fecbfcc3a38819ea14fec6546a55a73` |
| V169 | `3fecbfcc3a38813098bfc7c8d9a46ab0` |
| V170 | `3fecbfcc3a3881aeb276e581b5d92a82` |
| V171 | `3fecbfcc3a388111b74dd9bad2a315d9` |
| V171b | `404cbfcc3a388112900bf36f1efc99d9` |
| V171c | `405cbfcc3a388106babfe51e3b485846` |
| V171d | `405cbfcc3a38816e9af6e3e28f85e055` |
| V172 | `3fecbfcc3a3881f799a3d2f2e1114a23` |
| V172b | `405cbfcc3a388180b6f3ee08305e8361` |
| V172c | `405cbfcc3a3881789cb1c86e67d77b62` |
| V173 | `3fecbfcc3a388141a93be73520d09591` |
| V173a (sub-item of V173) | `412cbfcc3a388163bdf5c45e7e3f064c` |
| V173b (sub-item of V173) | `412cbfcc3a38815b93fffe263658eb6e` |
| V173c (sub-item of V173) | `412cbfcc3a3881e8b5abe392c3e91845` |
| V173d (sub-item of V173) | `412cbfcc3a38811aaefae35599f88f43` |
| V174 | `3fecbfcc3a3881fa9594ef43af9d6616` |
| V174a (sub-item of V174) | `412cbfcc3a38817186c0c199c484b414` |
| V174b (sub-item of V174) | `412cbfcc3a388181b78acd8f64959388` |
| V174c (sub-item of V174) | `412cbfcc3a3881cd8295cb7ed9eb5eb7` |
| V174d (sub-item of V174) | `412cbfcc3a38815db197f0c4f1d8f818` |
| V175 | `3fecbfcc3a3881488c3ae42826615c67` |
| V176 | `3fecbfcc3a38811e932ed521acc186e9` |
| V177-V180 | `3fecbfcc3a388109b937fdf301083454` |
| V181-V187 | `3fecbfcc3a38811e8e25f016056867ea` |
| V188 | `3fecbfcc3a38812691a7f52601578c42` |
| V189 | `3fecbfcc3a3881baa390c40baabde95e` |
| V190 | `3fecbfcc3a38810ab991c79844dc90a6` |
| V191 | `3fecbfcc3a38810dbe2ef80dc00f4720` |
| V192 | `3fecbfcc3a3881129f8ae5f8b618ce71` |
| V193 | `3fecbfcc3a3881829582fb0df50b56d1` |
| Source split: the app in src/, by feature (PR #49) | `404cbfcc3a38811dbbc9d382d02a9c81` |
| Later: Model import (glTF, valdrada's models) | `3fecbfcc3a3881a8aac2ccef7bcee713` |
| Later: Hub H3, full IFC | `3fecbfcc3a3881f38adaf9da8b70bf26` |
| Later: Hub H4, share and sync | `3fecbfcc3a3881a0ae89deed1c5dab5c` |
| V202 (parts A, B, C) | `417cbfcc3a3881a1bc33faf0c50075ff` |
| V248 | `420cbfcc3a3881839893ce97a1543e53` |
| V274 XR-1, the headset view | `421cbfcc3a3881fa9190dc967deb839a` |
| V275 The Explode view | `421cbfcc3a38819bae3ae2cfa731f7a2` |
| V276 The input layer and the simulated hand | `421cbfcc3a3881bfb1d6ce852c3f1644` |
| Later: Hub H5, the server | `3fecbfcc3a3881139bc7ed9832d6b76a` |
| Later: Streaming | `3fecbfcc3a3881e3a2c7f3e240ba7f89` |
| Later: Rendering on WebGPU | `3fecbfcc3a388102af55eae8049f4eb6` |
| Later: Water and presentation rendering | `3fecbfcc3a38819a8f57e83effb3d081` |
| V203 Walkthrough W1: walk | `418cbfcc3a388151b91dcbeab6e66ce8` |
| Later: Walkthrough W2-W5, drive, fly, swim, record | `418cbfcc3a3881b4a094e4b8b8595195` |
| Later: Structural and wind analysis | `3fecbfcc3a388188b060ced595518127` |
| Later: Survey control | `3fecbfcc3a3881c3ade9ffb1b87d3e18` |
| Later: Generators | `3fecbfcc3a38811ca674e1ee19166f0a` |
| Later: Costs and pro forma | `3fecbfcc3a388174af7aed4154fd905a` |
| Later: Flows and an app SDK | `3fecbfcc3a38812e97e1d103cae7d4cd` |
| Later: Track E, field work and autonomy | `3fecbfcc3a3881898c8cee95145f1705` |
| Parked: Tracks C and D (bridges) | `3fecbfcc3a3881c6aed2e8c24cb225f7` |

## Found while mirroring (2026-10-19)

- PIPELINE's "later" row **Rendering on WebGPU** still says "the renderer is our own WebGL today", written before V152 to
  V156 built the WebGPU engine. What is left of it is compute shaders for the simulations; its task says so.
- PIPELINE's "later" row **Structural and wind analysis** asks for a frame solver, which V125 built (Frame analysis).
  What is left is wind by lattice Boltzmann; its task says so.
- The old Notion page **CAD/ BIM** (Tools / Application DB) describes the build of 2026-09-09 (Phase 55). It was left
  as it is; World BIM Platform is the project now.
- 2026-10-19: Archi Diagram's animated analysis became a new V170 (the owner); the phases from the old V170 on moved
  one number later, their tasks renamed and the table above with them.

## Added 2026-11-12 (V194)

- Internal Task DB: **V194 Render R6: the rendered view**, page `416cbfcc3a3881418570d882c45bd761` (Completed; PR #88 merged 2026-11-12).
- Documentation DB: **V194: the rendered view, and what the reference apps can give us** (`docs/research/research-rendered-view.md`), page `416cbfcc3a38819cb024d9f0f7e549bf`.

## Added 2026-11-12 (V195)

- Internal Task DB: **V195 glTF and GLB, in and out**, page `416cbfcc3a38816f9eb2f21d9cbc1d4b` (Completed; PR #91 merged 2026-11-12).

## Added 2026-11-12 (V196)

- Internal Task DB: **V196 Full IFC import**, page `416cbfcc3a388187ad79c80af82567f2` (Completed; PR #94 merged 2026-11-12).
- Documentation DB: **V196: which engine reads IFC (web-ifc or BimCraft's cc-ifc)** (`docs/research/research-ifc-engine.md`), page `416cbfcc3a3881afac72cc6b8cae67a2`.

## Added 2026-11-12 (V197)

- Internal Task DB: **V197 Colours by surface kind**, page `417cbfcc3a38810d9f0cc29d494802af` (Completed; PR #96 merged 2026-11-12).
- Documentation DB: **V197: colours by surface kind, in both views** (`docs/research/research-surface-kinds.md`), page `417cbfcc3a388128a4f6ee463f1f0cba`.

## Added 2026-11-13 (V198)

- Internal Task DB: **V198 The map in the rendered view**, page `417cbfcc3a38814baa38cfdbd0762cba` (Completed; PR #99 merged 2026-11-13).
- Documentation DB: **V198: the map and draped terrain in the rendered view** (`docs/research/research-rendered-map.md`), page `417cbfcc3a3881aea799d88402d3448b`.

- Internal Task DB: **V202 Site context C3: measured heights, ground and bridges**, page `417cbfcc3a3881a1bc33faf0c50075ff` (In Progress; research done 2026-11-13, waiting on the owner's D1 to D5).
- Documentation DB: **Research: site context at true scale (V202)** (`docs/research/research-site-context-accuracy.md`), page `417cbfcc3a3881248964d4f0bad47654`.

## Added 2026-12-06 (V337 to V339)

- Internal Task DB: **V337 CivilCraft as a block, the Civil mode**, page `42ecbfcc3a3881219e95f1f050e2bdec` (Completed; PR #161 merged 2026-12-05).
- Internal Task DB: **V337b The civil overlaps handed to CivilCraft; V337c Civil on the ribbon**, page `42ecbfcc3a3881aa9c85f1515a2fce83` (Completed; PR #162 merged 2026-12-05).
- Internal Task DB: **V338 CadCraft as the drawing block; cc-dwg from CadCraft**, page `42ecbfcc3a388161b373cdc1a38028e2` (Completed; PR #163 merged 2026-12-06).
- Internal Task DB: **V339 PartCraft as the block for parts and assemblies**, page `42ecbfcc3a3881529ac8dde8036b96ba` (Completed; PR #164 merged 2026-12-06).
- Documentation DB: **V337: CivilCraft as a block (the civil domain)** (`docs/research/research-civilcraft.md`), page `42ecbfcc3a3881c3898bf13c0c061e2c`.
- Documentation DB: **V338: CadCraft as a block (the cad domain), and cc-dwg from CadCraft** (`docs/research/research-cadcraft.md`), page `42ecbfcc3a3881aebae2cf37a3076170`.
- Documentation DB: **V339: PartCraft as a block (the parts domain)** (`docs/research/research-partcraft.md`), page `42ecbfcc3a388140b480e275a4090eaa`.
- Pull requests are mirrored on their own in the project's **BIM-Personal GitHub Pull Requests** database.

## Added 2026-12-06 (V340 to V348)

- Internal Task DB: **V340 All eight getcadcraft apps in one app (research and decisions)**, page `42ecbfcc3a38812f905bca733e5bfa4f` (Completed; PR #166 merged 2026-12-06).
- Internal Task DB: **V341 TakeoffCraft as the Takeoff tab**, page `42ecbfcc3a38813d942ac7f7dc134f92` (Completed; PR #167).
- Internal Task DB: **V342 MarkupCraft as the Markup tab**, page `42ecbfcc3a3881c797ffd5e06b23b1cc` (Completed; PR #168).
- Internal Task DB: **V343 ModelCraft as the Model tab**, page `42ecbfcc3a38811590dac31e8d3bc01f` (Completed; PR #169).
- Internal Task DB: **V344 DetailCraft as the Detail tab**, page `42ecbfcc3a388178b5c0e679e88aa841` (Completed; PR #170).
- Internal Task DB: **V345 One project file**, page `42ecbfcc3a3881d2ba9bf80beb2ed1fd` (Completed; PR #171).
- Internal Task DB: **V346 One search over every tool (Ctrl+K)**, page `42ecbfcc3a3881a08184e1f767cbf89f` (Completed; PR #172).
- Internal Task DB: **V347a Open any file**, page `42ecbfcc3a388105a548d167cc3cbfdc` (Completed; PR #173).
- Internal Task DB: **V347b Workspaces by stage**, page `42ecbfcc3a38812dbfebdbad8440a117` (Completed; PR #174).
- Internal Task DB: **V347c One export set**, page `42ecbfcc3a3881ec8f64d8bbcc498200` (In Progress; PR #175 open).
- Internal Task DB: **V348 One shared library store**, page `42ecbfcc3a3881d99f16c3951ec4ed46` (Paused: the site is 481 MB, under 0.6 GB).
- Documentation DB, one page per research note:
  - `research-eight-apps.md`: `42ecbfcc3a3881dca681cd4d2420ac49`
  - `research-takeoffcraft.md`: `42ecbfcc3a38813abf4ad29f74091a97`
  - `research-markupcraft.md`: `42ecbfcc3a3881448c2fe28090600f2f`
  - `research-modelcraft.md`: `42ecbfcc3a38812b8f07cef7ec12ed88`
  - `research-detailcraft.md`: `42ecbfcc3a38819da498fdf1f7e3088b`
  - `research-one-project-file.md`: `42ecbfcc3a388134b68bc53ee7ae3d92`
  - `research-one-search.md`: `42ecbfcc3a3881e2ad0ae40ab223ce30`
  - `research-open-any-file.md`: `42ecbfcc3a3881cea92ae61b9eef6369`
  - `research-workspaces.md`: `42ecbfcc3a388168985dfa05df55145e`
  - `research-export-set.md`: `42ecbfcc3a3881238879e6049d62836f`

## Added 2026-12-06 (V349, V350)

- Internal Task DB: **V349 The whole interface (reference studio layout)**, page `42ecbfcc3a3881779be8f432f5917973` (In Progress; PR #176 open).
- Internal Task DB: **V350 Workflow layer, local**, page `42ecbfcc3a38814c81f3d766add9191b` (Inbox).
- Documentation DB: **V349: the whole user interface**, `docs/research/research-studio-ui.md`, page `42ecbfcc3a38815a87ffcf20ada8715f`.

## Added 2026-12-09 (V351)

- Internal Task DB: **V351 Takeoff follows the model**, page `431cbfcc3a3881b69fafe360367729f9` (Completed 2026-12-10; the owner's D1 to D6 all as recommended; built 2026-12-09, its scope as built under Built; PR #203 merged 2026-12-10).
- Documentation DB: **V351: Takeoff follows the model, as a schedule does**, `docs/research/research-model-sync.md`, page `431cbfcc3a388139a148e1b1fa0d6384`.

## Added 2026-12-24 (V362, V363)

- Internal Task DB: **V362 The user's own hand, calibrated and fitted**, page `436cbfcc3a3881669ca1ce4990fe2cd2` (Completed; PR #253 merged 2026-12-14).
- Documentation DB: **Research: the user's own hand, calibrated and fitted (V362)**, `docs/research/research-hand-calibration.md`, page `436cbfcc3a3881579677fddec71d2bab`.
- Internal Task DB: **V363 Field reports with a live model**, page `436cbfcc3a388141b26ad943b0e0f0e6` (In Progress; the owner's D1 to D11 all as recommended, 2026-12-24; built the same day; PR #254 open).
- Documentation DB: **Research: field reports with a live model (V363)**, `docs/research/research-field-report.md`, page `440cbfcc3a388128afa7ed32449a4faf`.

## Added 2026-12-25 (V372)

- Internal Task DB: **V372 The tool ring: the app's tools around the hand**, page `440cbfcc3a38816197bcf8bcd757391a` (In Progress; created 2026-12-24 as V368, renamed V370 when main's V368 and V369 merged, then V372 when main's V370 and V371 merged; research written 2026-12-24 and 25; the owner's D1 to D9 all as recommended, 2026-12-25; built the same day; PR #254 open).
- Documentation DB: **Research: the tool ring, the app's tools around the hand (V372)**, `docs/research/research-tool-ring.md`, page `441cbfcc3a3881c1b949d77b456e95f7`.
