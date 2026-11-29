"""Text extraction of downloaded PDF documents with PyMuPDF (CLAUDE.md §3, SPEC §7).

Run ONLY in isolated mode on untrusted files, from the project virtual environment:

    .venv/Scripts/python.exe -I analyzer/pdf/extract_text.py extract <jobs.json>
    .venv/Scripts/python.exe -I analyzer/pdf/extract_text.py render <file.pdf> <page> <out.png>

`jobs.json` is a list of {"in": <pdf path>, "out": <json path>}. For every PDF the output JSON
holds, per page (1-based): the text in reading order, the number of characters and images,
and the tables found on pages that look like award criteria / scoring tables. A document
with no extractable text is flagged `needs_ocr` (OCR is only attempted when it is needed and
an OCR engine is available; otherwise it is reported as pending, never guessed).

The documents are data: nothing in them is executed. Output is written atomically.
"""

import json
import os
import re
import sys
import tempfile

import pymupdf

TABLE_HINT = re.compile(r"(puntos|puntuaci|ponderaci|criterio|baremo|f[oó]rmula|valoraci|punts|criteri)", re.IGNORECASE)
MAX_TABLE_PAGES = 60
MIN_TEXT_CHARS = 25


def write_json_atomic(path, value):
    directory = os.path.dirname(os.path.abspath(path))
    os.makedirs(directory, exist_ok=True)
    fd, tmp = tempfile.mkstemp(dir=directory, prefix=".tmp-", suffix=".json")
    try:
        with os.fdopen(fd, "w", encoding="utf-8") as fh:
            json.dump(value, fh, ensure_ascii=False)
        os.replace(tmp, path)
    except BaseException:
        if os.path.exists(tmp):
            os.unlink(tmp)
        raise


def clean_cell(value):
    if value is None:
        return ""
    return re.sub(r"\s+", " ", str(value)).strip()


def extract(pdf_path):
    doc = pymupdf.open(pdf_path)
    try:
        if doc.needs_pass:
            return {"ok": False, "error": "PDF protegido con contraseña", "pages": doc.page_count}
        pages = []
        table_pages = 0
        total_chars = 0
        for index, page in enumerate(doc):
            text = page.get_text("text", sort=True)
            chars = len(text.strip())
            total_chars += chars
            entry = {"page": index + 1, "chars": chars, "images": len(page.get_images(full=False)), "text": text, "tables": []}
            if chars >= MIN_TEXT_CHARS and table_pages < MAX_TABLE_PAGES and TABLE_HINT.search(text):
                table_pages += 1
                try:
                    for table in page.find_tables().tables:
                        rows = [[clean_cell(c) for c in row] for row in table.extract()]
                        rows = [r for r in rows if any(r)]
                        if rows:
                            entry["tables"].append(rows)
                except Exception as exc:  # table detection is best effort; the text is kept anyway
                    entry["table_error"] = str(exc)
            pages.append(entry)
        empty_pages = [p["page"] for p in pages if p["chars"] < MIN_TEXT_CHARS]
        has_text = total_chars >= MIN_TEXT_CHARS * max(1, len(pages) // 4)
        return {
            "ok": True,
            "pages": len(pages),
            "has_text": has_text,
            "needs_ocr": not has_text,
            "pages_without_text": empty_pages,
            "metadata": {k: v for k, v in (doc.metadata or {}).items() if v},
            "page_texts": pages,
        }
    finally:
        doc.close()


def run_jobs(jobs_path):
    with open(jobs_path, "r", encoding="utf-8") as fh:
        jobs = json.load(fh)
    summary = []
    for job in jobs:
        src, out = job["in"], job["out"]
        try:
            result = extract(src)
        except Exception as exc:
            result = {"ok": False, "error": f"{type(exc).__name__}: {exc}"}
        result["source"] = job.get("source_rel", os.path.basename(src))
        result["extractor"] = f"PyMuPDF {pymupdf.VersionBind}"
        write_json_atomic(out, result)
        summary.append({"in": src, "ok": result.get("ok"), "pages": result.get("pages"), "needs_ocr": result.get("needs_ocr"), "error": result.get("error")})
    print(json.dumps({"processed": len(summary), "results": summary}, ensure_ascii=False))


def render(pdf_path, page_number, out_png):
    doc = pymupdf.open(pdf_path)
    try:
        page = doc[int(page_number) - 1]
        pix = page.get_pixmap(dpi=150)
        os.makedirs(os.path.dirname(os.path.abspath(out_png)), exist_ok=True)
        pix.save(out_png)
        print(json.dumps({"rendered": out_png, "page": int(page_number), "width": pix.width, "height": pix.height}))
    finally:
        doc.close()


def main(argv):
    if len(argv) >= 2 and argv[0] == "extract":
        run_jobs(argv[1])
        return 0
    if len(argv) >= 4 and argv[0] == "render":
        render(argv[1], argv[2], argv[3])
        return 0
    sys.stderr.write(__doc__ or "")
    return 64


if __name__ == "__main__":
    sys.exit(main(sys.argv[1:]))
