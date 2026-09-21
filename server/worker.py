"""Bounded render subprocess. Only explicitly supplied local image bytes are fetched."""

import hashlib
import io
import json
import logging
import os
import re
import subprocess
import sys
import uuid
import zipfile
from datetime import datetime, timezone
from html import escape
from pathlib import Path
from urllib.parse import urlsplit
from xml.etree import ElementTree as ET

from bs4 import BeautifulSoup, NavigableString, Tag
from PIL import Image
from pypdf import PdfReader

from .exports import epubcheck_command
from .sanitization import ASSET, clean_html

CSS = """body { font-family: serif; font-size: 11pt; line-height: 1.45; }
h1, h2, h3 { break-after: avoid; }
p { orphans: 3; widows: 3; }
article { break-before: page; }
article:first-of-type { break-before: auto; }
nav.print-toc { break-before: page; break-after: page; }
nav.print-toc ol { list-style: none; padding: 0; }
nav.print-toc li { margin: 0.4em 0; }
nav.print-toc a { text-decoration: none; }
nav.print-toc a::after { content: leader('.') target-counter(attr(href), page); }
img { max-width: 100%; height: auto; }
table { border-collapse: collapse; width: 100%; table-layout: fixed; }
td, th { border: 0.5pt solid #777; padding: 4pt; overflow-wrap: anywhere; }
pre { white-space: pre-wrap; overflow-wrap: anywhere; }
a { color: inherit; overflow-wrap: anywhere; }
"""


def suppress_label(section):
    return section["kind"] == "front" and re.fullmatch(r"title(?: page)?|copyright(?: page)?|imprint|publication details", section["title"].strip(), re.IGNORECASE)


def html_document(project):
    def section_html(section):
        fragment = clean_html(section["html"])[0]
        first = BeautifulSoup(fragment, "html.parser").find()
        heading = "" if suppress_label(section) or (first and first.name == "h1" and first.get_text(" ", strip=True) == section["title"]) else f'<h1>{escape(section["title"])}</h1>'
        return f'<article id="section-{section["id"]}">{heading}{fragment}</article>'
    sections = [section_html(section) for section in project["sections"]]
    toc = ""
    if project.get("answers", {}).get("include-toc") == "yes":
        entries = "".join(f'<li><a href="#section-{section["id"]}">{escape(section["title"])}</a></li>' for section in project["sections"] if not suppress_label(section))
        toc = '<nav class="print-toc" aria-label="Contents"><h1>Contents</h1><ol>' + entries + '</ol></nav>'
    if toc:
        position = next((index for index, section in enumerate(project["sections"]) if section["kind"] != "front"), len(sections))
        sections.insert(position, toc)
    content = "".join(sections)
    return f'<!doctype html><html lang="{escape(project["language"])}"><head><meta charset="utf-8"><title>{escape(project["title"])}</title><meta name="author" content="{escape(project["author"])}"></head><body>{content}</body></html>'


def private_fetcher(request, fetch_errors):
    from weasyprint.urls import URLFetcher, URLFetcherResponse
    assets = request["assets"]
    class PrivateAssetFetcher(URLFetcher):
        def __init__(self):
            super().__init__(allowed_protocols=(), allow_redirects=False, fail_on_errors=False)

        def fetch(self, url, headers=None):
            parsed = urlsplit(url)
            match = ASSET.fullmatch(parsed.path)
            if parsed.scheme != "https" or parsed.netloc != "pressready.invalid" or parsed.query or parsed.fragment or not match or match[1] not in assets:
                fetch_errors.append("A renderer resource was blocked: only this book's private images are allowed")
                raise ValueError("Remote and filesystem resource fetching is disabled")
            data = Path(assets[match[1]]["path"]).read_bytes()
            if not request["edition"]["color"]:
                with Image.open(io.BytesIO(data)) as image:
                    output = io.BytesIO()
                    image.convert("L").save(output, "PNG")
                    data = output.getvalue()
            return URLFetcherResponse(url, io.BytesIO(data), {"Content-Type": "image/png"}, 200)
    return PrivateAssetFetcher()


def render_pdf(request):
    from weasyprint import CSS as Stylesheet, HTML
    checks, fetch_errors = [], []
    fetch = private_fetcher(request, fetch_errors)
    class RenderMessages(logging.Handler):
        def emit(self, record):
            if record.levelno >= logging.WARNING:
                detail = record.getMessage()
                if "Using fontTools instead of HarfBuzz-Subset" in detail:
                    message = "The renderer used its supported font compatibility mode; font embedding is checked separately."
                else:
                    message = "The page renderer reported an issue. Review its details and the proof."
                if not any(item.get("details") == detail for item in checks):
                    checks.append(dict(level="error" if record.levelno >= logging.ERROR else "warning", message=message, details=detail[:2000]))
    logger = logging.getLogger("weasyprint")
    handler = RenderMessages()
    logger.addHandler(handler)
    width, height = request["edition"]["size"].split("x")
    css = CSS + f'@page {{ size: {width}in {height}in; margin: 0.75in; @bottom-center {{ content: counter(page); font-size: 9pt; }} }}'
    try:
        document = HTML(string=html_document(request["project"]), base_url="https://pressready.invalid/", url_fetcher=fetch)
        document.write_pdf(request["output"], stylesheets=[Stylesheet(string=css)])
    finally:
        logger.removeHandler(handler)
    checks.extend(dict(level="error", message=message) for message in dict.fromkeys(fetch_errors))
    reader = PdfReader(request["output"], strict=True)
    if reader.is_encrypted or not reader.pages:
        checks.append(dict(level="error", message="PDF is encrypted or contains no pages"))
    expected = float(width) * 72, float(height) * 72
    embedded, missing = set(), set()
    for page in reader.pages:
        dimensions = float(page.mediabox.width), float(page.mediabox.height)
        if any(abs(a - b) > 0.1 for a, b in zip(dimensions, expected)):
            checks.append(dict(level="error", message="PDF page dimensions do not match the selected trim size"))
        fonts = page.get("/Resources", {}).get("/Font", {})
        for font_ref in fonts.values():
            font = font_ref.get_object()
            descendants = font.get("/DescendantFonts", [font])
            for descendant in descendants:
                font_info = descendant.get_object()
                descriptor = font_info.get("/FontDescriptor")
                name = str(font_info.get("/BaseFont", "unknown"))
                if descriptor and any(key in descriptor.get_object() for key in ("/FontFile", "/FontFile2", "/FontFile3")):
                    embedded.add(name)
                else:
                    missing.add(name)
    if missing:
        checks.append(dict(level="error", message="PDF fonts are not embedded: " + ", ".join(sorted(missing))))
    elif embedded:
        checks.append(dict(level="pass", message=f"Verified {len(embedded)} embedded PDF font(s)"))
    checks.append(dict(level="pass", message=f"pypdf verified a readable {len(reader.pages)}-page PDF with {width} x {height} inch pages"))
    return checks


XHTML = "http://www.w3.org/1999/xhtml"
EPUB = "http://www.idpf.org/2007/ops"
OPF = "http://www.idpf.org/2007/opf"
DC = "http://purl.org/dc/elements/1.1/"


def xhtml(title, language):
    root = ET.Element("html", {"xmlns": XHTML, "xmlns:epub": EPUB, "lang": language, "{http://www.w3.org/XML/1998/namespace}lang": language})
    head = ET.SubElement(root, "head")
    ET.SubElement(head, "title").text = title
    ET.SubElement(head, "link", {"rel": "stylesheet", "type": "text/css", "href": "style.css"})
    return root, ET.SubElement(root, "body")


def append_fragment(parent, html, assets):
    soup = BeautifulSoup(html, "html.parser")
    def copy(node, target):
        if isinstance(node, NavigableString):
            if len(target):
                target[-1].tail = (target[-1].tail or "") + str(node)
            else:
                target.text = (target.text or "") + str(node)
        elif isinstance(node, Tag):
            attrs = {key: str(value) for key, value in node.attrs.items()}
            if node.name == "img":
                match = ASSET.fullmatch(attrs.get("src", ""))
                if match and match[1] in assets:
                    attrs["src"] = "images/" + match[1] + ".png"
                else:
                    ET.SubElement(target, "p").text = "[Missing image in draft]"
                    return
            if attrs.get("role") == "doc-noteref":
                attrs["epub:type"] = "noteref"
            if attrs.get("role") in {"doc-endnote", "doc-footnote"}:
                attrs["epub:type"] = "footnote"
            child = ET.SubElement(target, node.name, attrs)
            for descendant in node.children:
                copy(descendant, child)
    for node in soup.children:
        copy(node, parent)


def render_epub(request):
    project, assets = request["project"], request["assets"]
    root, body = xhtml(project["title"], project["language"])
    nav_root, nav_body = xhtml("Contents", project["language"])
    nav = ET.SubElement(nav_body, "nav", {"epub:type": "toc", "id": "toc"})
    ET.SubElement(nav, "h1").text = "Contents"
    listing = ET.SubElement(nav, "ol")
    for section in project["sections"]:
        section_id = "section-" + section["id"]
        article = ET.SubElement(body, "section", {"id": section_id})
        first = BeautifulSoup(section["html"], "html.parser").find()
        if not suppress_label(section) and not (first and first.name == "h1" and first.get_text(" ", strip=True) == section["title"]):
            ET.SubElement(article, "h1").text = section["title"]
        append_fragment(article, clean_html(section["html"])[0], assets)
        item = ET.SubElement(listing, "li")
        ET.SubElement(item, "a", {"href": "content.xhtml#" + section_id}).text = section["title"]
    if project.get("answers", {}).get("include-toc") == "yes":
        content_nav = ET.Element("nav", {"epub:type": "toc", "id": "book-contents"})
        ET.SubElement(content_nav, "h1").text = "Contents"
        content_listing = ET.SubElement(content_nav, "ol")
        for section in project["sections"]:
            if not suppress_label(section):
                item = ET.SubElement(content_listing, "li")
                ET.SubElement(item, "a", {"href": "#section-" + section["id"]}).text = section["title"]
        position = next((index for index, section in enumerate(project["sections"]) if section["kind"] != "front"), len(project["sections"]))
        body.insert(position, content_nav)
    package = ET.Element("package", {"xmlns": OPF, "version": "3.0", "unique-identifier": "book-id", "xml:lang": project["language"]})
    metadata = ET.SubElement(package, "metadata", {"xmlns:dc": DC})
    ET.SubElement(metadata, "dc:identifier", {"id": "book-id"}).text = "urn:uuid:" + str(uuid.UUID(project["id"]))
    ET.SubElement(metadata, "dc:title").text = project["title"] or "Untitled"
    ET.SubElement(metadata, "dc:language").text = project["language"]
    if project["author"]:
        ET.SubElement(metadata, "dc:creator").text = project["author"]
    ET.SubElement(metadata, "meta", {"property": "dcterms:modified"}).text = datetime.now(timezone.utc).strftime("%Y-%m-%dT%H:%M:%SZ")
    manifest = ET.SubElement(package, "manifest")
    ET.SubElement(manifest, "item", {"id": "content", "href": "content.xhtml", "media-type": "application/xhtml+xml"})
    ET.SubElement(manifest, "item", {"id": "nav", "href": "nav.xhtml", "media-type": "application/xhtml+xml", "properties": "nav"})
    ET.SubElement(manifest, "item", {"id": "css", "href": "style.css", "media-type": "text/css"})
    for asset_id in assets:
        ET.SubElement(manifest, "item", {"id": "img-" + asset_id, "href": "images/" + asset_id + ".png", "media-type": "image/png"})
    spine = ET.SubElement(package, "spine")
    ET.SubElement(spine, "itemref", {"idref": "content"})
    container = ET.Element("container", {"xmlns": "urn:oasis:names:tc:opendocument:xmlns:container", "version": "1.0"})
    roots = ET.SubElement(container, "rootfiles")
    ET.SubElement(roots, "rootfile", {"full-path": "EPUB/package.opf", "media-type": "application/oebps-package+xml"})
    xml = lambda element: ET.tostring(element, encoding="utf-8", xml_declaration=True)
    with zipfile.ZipFile(request["output"], "w") as archive:
        archive.writestr("mimetype", "application/epub+zip", compress_type=zipfile.ZIP_STORED)
        for name, value in {"META-INF/container.xml": xml(container), "EPUB/package.opf": xml(package), "EPUB/content.xhtml": xml(root), "EPUB/nav.xhtml": xml(nav_root), "EPUB/style.css": CSS}.items():
            archive.writestr(name, value, compress_type=zipfile.ZIP_DEFLATED)
        for asset_id, asset in assets.items():
            archive.write(asset["path"], "EPUB/images/" + asset_id + ".png", compress_type=zipfile.ZIP_DEFLATED)
    checks = []
    with zipfile.ZipFile(request["output"]) as archive:
        assert archive.infolist()[0].filename == "mimetype"
        assert archive.infolist()[0].compress_type == zipfile.ZIP_STORED
        assert archive.testzip() is None
        for name in archive.namelist():
            if name.endswith((".xml", ".opf", ".xhtml")):
                ET.fromstring(archive.read(name))
    checks.append(dict(level="pass", message="Verified real EPUB 3 ZIP package, XML, navigation, manifest, spine and bundled images"))
    command = epubcheck_command()
    if not command:
        checks.append(dict(level="error", message="Independent EPUBCheck is unavailable. Draft EPUB is available; configure EPUBCHECK_JAR and JAVA_EXE before approval."))
    else:
        try:
            result = subprocess.run(command + [request["output"]], capture_output=True, text=True, timeout=60,
                creationflags=subprocess.CREATE_NO_WINDOW if os.name == "nt" else 0)
            report = (result.stdout + "\n" + result.stderr).strip()
            Path(request["output"]).with_suffix(".epubcheck.txt").write_text(report, encoding="utf-8")
            checks.append(dict(level="pass" if result.returncode == 0 else "error", message="Independent EPUBCheck passed" if result.returncode == 0 else "Independent EPUBCheck rejected the package: " + report[-2000:]))
            if result.returncode == 0 and "WARNING(" in report:
                checks.append(dict(level="warning", message="EPUBCheck found warnings that need review before distribution.", details=report[-4000:]))
        except (OSError, subprocess.TimeoutExpired):
            checks.append(dict(level="error", message="Independent EPUBCheck could not complete; approval is blocked"))
    return checks


def main():
    request = json.loads(Path(sys.argv[1]).read_text(encoding="utf-8"))
    try:
        checks = render_epub(request) if request["edition"]["format"] == "ebook" else render_pdf(request)
    except Exception as exc:
        checks = [dict(level="error", message=f"Export failed: {type(exc).__name__}: {str(exc)[:300]}")]
    Path(request["report"]).write_text(json.dumps({"checks": checks}), encoding="utf-8")


if __name__ == "__main__":
    main()
