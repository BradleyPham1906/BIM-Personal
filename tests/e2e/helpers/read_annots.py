"""V430: what a program that is not ours reads of the comments in a PDF. python3 read_annots.py FILE -> JSON, page by page."""
import json
import sys
from pypdf import PdfReader


def text(v):
    return None if v is None else str(v)


def annots(page):
    refs = page.get("/Annots") or []
    at = {r.idnum: i for i, r in enumerate(refs)}
    for r in refs:
        a = r.get_object()
        irt, oc = a.raw_get("/IRT") if "/IRT" in a else None, a.get("/OC")
        yield {
            "sub": a["/Subtype"], "it": a.get("/IT"), "subj": text(a.get("/Subj")), "by": text(a.get("/T")), "says": text(a.get("/Contents")),
            "state": text(a.get("/State")), "model": text(a.get("/StateModel")), "to": at.get(irt.idnum) if irt is not None else None,
            "layer": text(oc.get_object()["/Name"]) if oc is not None else None, "rect": [float(v) for v in a["/Rect"]], "color": [float(v) for v in a.get("/C", [])],
            "made": text(a.get("/CreationDate")), "look": "/AP" in a, "scale": text(a["/Measure"]["/R"]) if "/Measure" in a else None, "dest": "/Dest" in a, "name": text(a.get("/NM")),
        }


f = PdfReader(sys.argv[1])
oc = f.trailer["/Root"].get("/OCProperties")
print(json.dumps({
    "pages": [{"w": float(p.mediabox.width), "h": float(p.mediabox.height), "annots": list(annots(p)), "text": p.extract_text()} for p in f.pages],
    "layers": [text(g.get_object()["/Name"]) for g in oc["/OCGs"]] if oc else [],
}))
