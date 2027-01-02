"""V435: what a reviewer's program, not ours, does to a PDF. python3 review_pdf.py IN OUT how   (how: marks, strip, flat, same)"""
import sys
from pypdf import PdfReader, PdfWriter
from pypdf.generic import ArrayObject, DictionaryObject, FloatObject, NameObject, NumberObject, TextStringObject

src, out, how = sys.argv[1:4]
w = PdfWriter(clone_from=PdfReader(src))
T, N, F = TextStringObject, NameObject, lambda *v: ArrayObject([FloatObject(x) for x in v])
AT = T("D:20270103100000Z")


def add(page, sub, rect, says, **more):
    a = DictionaryObject({N("/Type"): N("/Annot"), N("/Subtype"): N(sub), N("/Rect"): F(*rect), N("/Contents"): T(says), N("/T"): T("Cy Reviewer"), N("/M"): AT, N("/CreationDate"): AT,
                          N("/C"): F(1, 0, 0), N("/F"): NumberObject(4), N("/NM"): T("CY%d" % len(page.get("/Annots", []))), N("/P"): page.indirect_reference})
    a.update({N("/" + k): v for k, v in more.items()})
    r = w._add_object(a)
    if "/Annots" not in page:
        page[N("/Annots")] = ArrayObject()
    page["/Annots"].get_object().append(r)
    return r


def find(page, subj):
    return next(r for r in page["/Annots"].get_object() if r.get_object().get("/Subj") == subj)


for page in w.pages:
    L = page.get("/Annots")
    if how == "strip":  # nothing of ours is left but the names every program keeps
        page.pop("/BIMPage", None)
        for r in L or []:
            r.get_object().pop("/BIMSheet", None)
    if how == "flat":
        page.pop("/Annots", None)
if how in ("marks", "strip"):
    a, b = w.pages[0], w.pages[1]
    cloud, note, pen = find(a, "Cloud"), find(a, "Note"), find(a, "Pen")
    add(a, "/Text", cloud.get_object()["/Rect"], "Use the wider one", IRT=cloud, RT=N("/R"))
    add(a, "/Text", cloud.get_object()["/Rect"], "", IRT=cloud, RT=N("/R"), State=T("Accepted"), StateModel=T("Review"))
    n = note.get_object()
    n[N("/Rect")] = F(*[float(v) + (72 if i % 2 == 0 else 0) for i, v in enumerate(n["/Rect"])])
    a[N("/Annots")] = ArrayObject([r for r in a["/Annots"].get_object() if r.idnum != pen.idnum])
    add(b, "/Square", (200, 200, 320, 280), "Is this door wide enough?")
    add(b, "/FreeText", (400, 300, 520, 330), "Add a window", CL=F(360, 250, 400, 315), DA=T("/Helv 10 Tf 1 0 0 rg"))
w.write(out)
