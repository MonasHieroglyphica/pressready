"""Bounded, atomic multipart imports with explicit conversion-loss reporting."""

import io
import re
import warnings
import zipfile
from html import escape
from pathlib import PurePosixPath

import mammoth
from bs4 import BeautifulSoup
from defusedxml import ElementTree
from fastapi import HTTPException
from PIL import Image, ImageOps
from pypdf import PdfReader

from .sanitization import clean_html
from .storage import identifier

MAX_FILE = 25 * 1024 * 1024
MAX_TOTAL = 100 * 1024 * 1024
MAX_FILES = 20
MAX_ZIP = 100 * 1024 * 1024
MAX_PIXELS = 40_000_000
MIMES = {"docx": "application/vnd.openxmlformats-officedocument.wordprocessingml.document", "txt": "text/plain", "pdf": "application/pdf", "png": "image/png", "jpg": "image/jpeg", "jpeg": "image/jpeg", "webp": "image/webp", "tif": "image/tiff", "tiff": "image/tiff", "gif": "image/gif"}
CHAPTER = re.compile(r"^chapter\s+(?:[0-9]+|[ivxlcdm]+|one|two|three|four|five|six|seven|eight|nine|ten|eleven|twelve|thirteen|fourteen|fifteen|sixteen|seventeen|eighteen|nineteen|twenty)(?:\b|[.:\-])", re.IGNORECASE)


def text_html(text):
    lines, pending, parts = text.splitlines(), [], []
    def flush():
        if pending:
            parts.append("<p>" + "<br>".join(escape(line) for line in pending) + "</p>")
            pending.clear()
    for line in lines:
        if len(line.strip()) <= 160 and CHAPTER.match(line.strip()):
            flush()
            parts.append("<h1>" + escape(line.strip()) + "</h1>")
        elif not line.strip():
            flush()
        else:
            pending.append(line)
    flush()
    return "".join(parts)


def split_sections(html, kind, name, source_id):
    soup = BeautifulSoup(html, "html.parser")
    # Only top-level headings are boundaries: never split inside a table or note.
    headings = [node for node in soup.contents if getattr(node, "name", None) == "h1"]
    credible = {id(node) for node in headings if len(node.get_text(strip=True)) <= 160 and
                (CHAPTER.match(node.get_text(" ", strip=True)) or (kind == "docx" and len(headings) >= 2))}
    result, content = [], []
    title, section_kind = name.rsplit(".", 1)[0], "front" if credible else "chapter"
    def flush():
        fragment = "".join(content)
        if fragment.strip():
            result.append(dict(id=identifier(), title=title, kind=section_kind, html=fragment, sourceId=source_id))
        content.clear()
    for node in soup.contents:
        if id(node) in credible:
            flush()
            title, section_kind = node.get_text(" ", strip=True), "chapter"
        content.append(str(node))
    flush()
    return result or [dict(id=identifier(), title=title, kind="chapter", html="", sourceId=source_id)]


def safe_name(name):
    name = PurePosixPath((name or "upload").replace("\\", "/")).name
    name = re.sub(r"[\x00-\x1f\x7f<>:\"|?*]", "_", name).strip(" .")
    return name[:180] or "upload"


def image_bytes(data):
    with warnings.catch_warnings():
        warnings.simplefilter("error", Image.DecompressionBombWarning)
        with Image.open(io.BytesIO(data)) as original:
            if original.width * original.height > MAX_PIXELS:
                raise ValueError("Image exceeds 40 million pixels")
            frames = getattr(original, "n_frames", 1)
            if frames > 1:
                raise ValueError("Animated or multipage images are unsupported; split into still images")
            original.load()
            image = ImageOps.exif_transpose(original)
            image = image.convert("RGBA" if "A" in image.getbands() else "RGB")
            output = io.BytesIO()
            image.save(output, "PNG")
            if output.tell() > MAX_FILE:
                raise ValueError("Normalised image exceeds 25 MiB")
            return output.getvalue()


def inspect_docx(data):
    findings = []
    with zipfile.ZipFile(io.BytesIO(data)) as archive:
        infos = archive.infolist()
        if len(infos) > 2500 or sum(item.file_size for item in infos) > MAX_ZIP:
            raise ValueError("DOCX archive exceeds expansion limits")
        for item in infos:
            name = PurePosixPath(item.filename)
            if name.is_absolute() or ".." in name.parts or "\\" in item.filename:
                raise ValueError("Unsafe DOCX member path")
            if item.flag_bits & 1:
                raise ValueError("Encrypted DOCX is unsupported")
            if item.file_size > 1_000_000 and item.file_size / max(item.compress_size, 1) > 200:
                raise ValueError("DOCX archive compression ratio exceeds limits")
        names = {item.filename for item in infos}
        if "word/document.xml" not in names or "[Content_Types].xml" not in names:
            raise ValueError("File is not a DOCX document")
        unsupported = {"ins": "tracked insertions", "del": "tracked deletions", "moveFrom": "tracked moves",
                       "moveTo": "tracked moves", "oMath": "equations", "oMathPara": "equations",
                       "object": "embedded objects", "altChunk": "embedded documents", "chart": "charts",
                       "commentReference": "comments", "fldSimple": "dynamic fields", "fldChar": "dynamic fields",
                       "pict": "legacy drawings", "txbxContent": "positioned text boxes"}
        detected = set()
        for name in names:
            if name.startswith("word/") and name.endswith(".xml"):
                root = ElementTree.fromstring(archive.read(name))
                for element in root.iter():
                    local = element.tag.rsplit("}", 1)[-1]
                    if local in unsupported:
                        detected.add(unsupported[local])
                if name.startswith(("word/header", "word/footer")):
                    if any(element.text for element in root.iter() if element.tag.endswith("}t")):
                        detected.add("headers or footers")
            if name.endswith(".rels"):
                root = ElementTree.fromstring(archive.read(name))
                for relation in root:
                    if relation.get("TargetMode") == "External" and not relation.get("Type", "").endswith("/hyperlink"):
                        detected.add("external resources (never fetched)")
            if name.startswith(("word/embeddings/", "word/diagrams/")):
                detected.add("embedded objects or diagrams")
        for construct in sorted(detected):
            findings.append(("error", "unsupported-docx", f"DOCX contains {construct}; conversion is not lossless. Resolve in the source document and re-import, or remove the affected source sections."))
    findings.append(("warning", "docx-layout", "Semantic text, tables, emphasis, links and notes are imported; Word pagination, fonts, table borders, image cropping and floating layout are not preserved. Review the proof."))
    return findings


def convert_files(store, book_id, uploads):
    """Prepare first; commit project, metadata and all sources in one transaction."""
    sections, sources, issues, blobs = [], [], [], []
    for name, data in uploads:
        name = safe_name(name)
        kind = name.rsplit(".", 1)[-1].lower() if "." in name else ""
        if kind not in MIMES:
            raise HTTPException(415, f"Unsupported source type: {name}")
        source_id, section_id = identifier(), identifier()
        findings = []
        def asset(payload, filename="image.png"):
            normalised = image_bytes(payload)
            asset_id = identifier()
            blobs.append(dict(id=asset_id, source_id=source_id, name=filename, mime="image/png", role="asset", data=normalised))
            return "/api/assets/" + asset_id
        try:
            if kind == "txt":
                if data.startswith((b"\xff\xfe", b"\xfe\xff")):
                    text = data.decode("utf-16")
                else:
                    text = data.decode("utf-8-sig")
                if "\x00" in text:
                    raise ValueError("NUL bytes in text input")
                html = text_html(text.replace("\r\n", "\n"))
            elif kind == "docx":
                findings.extend(inspect_docx(data))
                def convert_image(image):
                    try:
                        with image.open() as handle:
                            return {"src": asset(handle.read(MAX_FILE + 1))}
                    except Exception:
                        findings.append(("error", "unsupported-image", "An embedded image could not be imported; replace it with a PNG or JPEG in the source."))
                        return {"src": "", "alt": "Unconverted source image"}
                result = mammoth.convert_to_html(io.BytesIO(data), convert_image=mammoth.images.img_element(convert_image),
                    external_file_access=False, id_prefix=f"s-{source_id}-", ignore_empty_paragraphs=False,
                    style_map="u => u\nstrike => s")
                html = result.value
                findings.extend(("warning", "mammoth", message.message) for message in result.messages)
            elif kind == "pdf":
                if not data.startswith(b"%PDF-"):
                    raise ValueError("Invalid PDF signature")
                pdf = PdfReader(io.BytesIO(data), strict=True)
                if pdf.is_encrypted:
                    raise ValueError("Encrypted PDF is unsupported")
                if len(pdf.pages) > 1000:
                    raise ValueError("PDF exceeds 1,000-page import limit")
                fragments = []
                for number, page in enumerate(pdf.pages, 1):
                    text = page.extract_text() or ""
                    fragments.append(f'<section><h2>Page {number}</h2><p>{escape(text).replace(chr(10), "<br>")}</p></section>')
                    if not text.strip():
                        findings.append(("error", "pdf-no-text", f"Page {number} has no extractable text. OCR is not provided; supply accessible source text."))
                html = "".join(fragments)
                findings.append(("warning", "pdf-structure", "PDF import extracts text only. Tables, reading order, emphasis, links, footnotes and images cannot be reliably reconstructed. The original is retained; compare and correct the manuscript before approval."))
            else:
                html = f'<figure><img src="{asset(data, name)}" alt=""><figcaption>{escape(name)}</figcaption></figure>'
                findings.append(("warning", "image-alt", "Image imported with empty alternative text; supply an appropriate description or confirm it is decorative."))
            html, removed = clean_html(html)
            findings.extend(("warning", "sanitized-html", message) for message in removed)
            if len(html) > 2_000_000:
                raise ValueError("Converted section exceeds 2 million characters")
            if not BeautifulSoup(html, "html.parser").get_text(strip=True) and "<img" not in html:
                findings.append(("error", "empty-source", "No readable content was recovered from this source."))
        except HTTPException:
            raise
        except Exception as exc:
            raise HTTPException(422, f"Cannot import {name}: {str(exc)[:300]}") from exc
        imported_sections = split_sections(html, kind, name, source_id) if kind in {"docx", "txt"} else [dict(id=section_id, title=name.rsplit(".", 1)[0], kind="chapter", html=html, sourceId=source_id)]
        sections.extend(imported_sections)
        sources.append(dict(id=source_id, name=name, kind=kind, bytes=len(data), sectionIds=[section["id"] for section in imported_sections], warnings=[message for _, _, message in findings]))
        issues.extend(dict(level=level, code=code, sourceId=source_id, message=message) for level, code, message in findings)
        blobs.append(dict(id=identifier(), source_id=source_id, name=name, mime=MIMES[kind], role="original", data=data))
    return sections, sources, issues, blobs


def commit_import(store, book_id, revision, uploads):
    store.check_revision(book_id, revision)
    sections, sources, issues, blobs = convert_files(store, book_id, uploads)
    written = []
    def operation(project, db):
        if len(project["sections"]) + len(sections) > 1000 or len(project["sources"]) + len(sources) > 1000:
            raise HTTPException(422, "Project source or section limit exceeded")
        for blob in blobs:
            relative = "blobs/" + blob["id"]
            path = store.path(relative)
            written.append(path)
            with path.open("xb") as handle:
                handle.write(blob["data"])
            db.execute("INSERT INTO blobs VALUES(?,?,?,?,?,?,?)", (blob["id"], book_id, blob["source_id"], blob["name"], blob["mime"], blob["role"], relative))
        project["sections"].extend(sections)
        project["sources"].extend(sources)
        project["issues"].extend(issues)
        return project
    try:
        return store.mutate(book_id, revision, "Imported " + ", ".join(source["name"] for source in sources), operation)
    except BaseException:
        for path in written:
            path.unlink(missing_ok=True)
        raise
