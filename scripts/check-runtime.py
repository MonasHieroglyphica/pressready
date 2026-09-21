"""Verify locked dependencies and exercise local PDF/EPUB tools without accounts."""

import argparse
import base64
import importlib.metadata
import io
import json
import os
from pathlib import Path
import struct
import subprocess
import sys
import zipfile

REPO = Path(__file__).resolve().parent.parent


def require(condition, message):
    if not condition:
        raise RuntimeError(message)


def check_pins():
    require(sys.version_info[:2] == (3, 12), "Python 3.12 is required")
    require(struct.calcsize("P") == 8, "64-bit Python is required")
    require(sys.prefix != sys.base_prefix, "Use the repository virtual environment")
    versions = {}
    for line in (REPO / "server" / "requirements.lock").read_text().splitlines():
        line = line.strip()
        if not line or line.startswith("#"):
            continue
        name, expected = line.split("==")
        actual = importlib.metadata.version(name)
        require(actual == expected, f"{name}: expected {expected}, found {actual}")
        versions[name] = actual
    require(bool(versions), "Dependency lock is empty")
    return versions


def run_tool(arguments):
    result = subprocess.run(arguments, capture_output=True, text=True, timeout=90)
    output = result.stdout + result.stderr
    require(result.returncode == 0, f"Tool failed ({result.returncode}): {output}")
    return output


def check_runtime(versions):
    for name in ("WEASYPRINT_DLL_DIRECTORIES", "FONTCONFIG_FILE", "JAVA_EXE", "EPUBCHECK_JAR"):
        require(bool(os.environ.get(name)), f"{name} missing: load scripts/runtime-env.ps1 first")

    from fastapi import FastAPI
    from fastapi.testclient import TestClient
    from PIL import Image
    from pypdf import PdfReader
    from weasyprint import HTML

    app = FastAPI()

    @app.get("/health")
    def health():
        return {"status": "ok"}

    with TestClient(app) as client:
        response = client.get("/health")
        require(response.status_code == 200 and response.json() == {"status": "ok"}, "FastAPI smoke failed")

    output = REPO / ".tools" / "smoke"
    output.mkdir(parents=True, exist_ok=True)
    image_bytes = io.BytesIO()
    Image.new("RGB", (360, 180), "#23734d").save(image_bytes, format="PNG")
    image_uri = "data:image/png;base64," + base64.b64encode(image_bytes.getvalue()).decode()
    html = f"""<!doctype html><html lang="en"><meta charset="utf-8">
<title>PressReady Runtime Smoke</title><style>
@page {{ size: 6in 9in; margin: 0.5in; }}
body {{ font-family: sans-serif; font-size: 12pt; }}
.next {{ break-before: page; }}
img {{ width: 1.2in; height: 0.6in; }}
</style><h1>PressReady runtime test</h1>
<p>Local PDF rendering, embedded font and image.</p>
<img src="{image_uri}" alt="Green test rectangle">
<h1 class="next">Second page</h1><p>Pagination verified.</p></html>"""
    pdf_path = output / "runtime-smoke.pdf"
    HTML(string=html).write_pdf(pdf_path)
    pdf = PdfReader(pdf_path)
    require(len(pdf.pages) == 2, "Expected two PDF pages")
    require("PressReady runtime test" in pdf.pages[0].extract_text(), "Page one text missing")
    require("Pagination verified." in pdf.pages[1].extract_text(), "Page two text missing")
    embedded_fonts = set()
    image_resources = set()
    for page in pdf.pages:
        require(abs(float(page.mediabox.width) - 432) < 0.01 and abs(float(page.mediabox.height) - 648) < 0.01, "Incorrect page size")
        resources = page["/Resources"].get_object()
        for ref in resources.get("/Font", {}).values():
            font = ref.get_object()
            for descendant in font.get("/DescendantFonts", [font]):
                descriptor = descendant.get_object()["/FontDescriptor"].get_object()
                require(any(key in descriptor for key in ("/FontFile", "/FontFile2", "/FontFile3")), "Unembedded font")
                embedded_fonts.add(str(descriptor["/FontName"]))
        image_resources.update(image.name for image in page.images)
    require(embedded_fonts and image_resources, "Missing font or image resources")

    epub_path = output / "runtime-smoke.epub"
    files = {
        "META-INF/container.xml": '''<?xml version="1.0" encoding="UTF-8"?>
<container version="1.0" xmlns="urn:oasis:names:tc:opendocument:xmlns:container"><rootfiles>
<rootfile full-path="EPUB/package.opf" media-type="application/oebps-package+xml"/>
</rootfiles></container>''',
        "EPUB/package.opf": '''<?xml version="1.0" encoding="UTF-8"?>
<package xmlns="http://www.idpf.org/2007/opf" version="3.0" unique-identifier="book-id">
<metadata xmlns:dc="http://purl.org/dc/elements/1.1/">
<dc:identifier id="book-id">urn:uuid:48de139e-ac9a-4d7a-b49f-6b78f9f9a335</dc:identifier>
<dc:title>PressReady Runtime Smoke</dc:title><dc:language>en</dc:language>
<meta property="dcterms:modified">2026-09-21T00:00:00Z</meta></metadata>
<manifest><item id="nav" href="nav.xhtml" media-type="application/xhtml+xml" properties="nav"/>
<item id="chapter" href="chapter.xhtml" media-type="application/xhtml+xml"/></manifest>
<spine><itemref idref="chapter"/></spine></package>''',
        "EPUB/nav.xhtml": '''<?xml version="1.0" encoding="UTF-8"?>
<html xmlns="http://www.w3.org/1999/xhtml" xmlns:epub="http://www.idpf.org/2007/ops" lang="en" xml:lang="en">
<head><title>Contents</title></head><body><nav epub:type="toc" id="toc"><h1>Contents</h1>
<ol><li><a href="chapter.xhtml">Runtime test</a></li></ol></nav></body></html>''',
        "EPUB/chapter.xhtml": '''<?xml version="1.0" encoding="UTF-8"?>
<html xmlns="http://www.w3.org/1999/xhtml" lang="en" xml:lang="en"><head><title>Runtime test</title></head>
<body><h1>Runtime test</h1><p>This EPUB checks the local validation runtime.</p></body></html>''',
    }
    with zipfile.ZipFile(epub_path, "w") as archive:
        archive.writestr("mimetype", "application/epub+zip", compress_type=zipfile.ZIP_STORED)
        for name, content in files.items():
            archive.writestr(name, content, compress_type=zipfile.ZIP_DEFLATED)

    java = os.environ["JAVA_EXE"]
    jar = os.environ["EPUBCHECK_JAR"]
    java_version = run_tool([java, "-version"])
    require('version "21.' in java_version, "Java 21 is required")
    epub_version = run_tool([java, "-jar", jar, "--version"])
    require("EPUBCheck v5.4.0" in epub_version, "EPUBCheck 5.4.0 is required")
    epub_result = run_tool([java, "-jar", jar, str(epub_path)])
    require("No errors or warnings detected" in epub_result, epub_result)
    result = {
        "python": sys.executable, "python_version": sys.version,
        "base_prefix": sys.base_prefix, "packages": versions,
        "fastapi_testclient": "PASS",
        "pdf": {"path": str(pdf_path), "pages": 2, "page_size_points": [432, 648],
                "embedded_fonts": sorted(embedded_fonts), "image_resources": sorted(image_resources),
                "text_extraction": "PASS"},
        "java": java, "java_version": java_version,
        "epubcheck_jar": jar, "epubcheck_version": epub_version,
        "epub": {"path": str(epub_path), "exit_code": 0, "output": epub_result},
    }
    (output / "runtime-results.json").write_text(json.dumps(result, indent=2), encoding="utf-8")
    return result


def main():
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("--pins-only", action="store_true")
    args = parser.parse_args()
    versions = check_pins()
    if args.pins_only:
        print(f"PASS: all {len(versions)} dependency pins match")
    else:
        print(json.dumps(check_runtime(versions), indent=2))


if __name__ == "__main__":
    main()
