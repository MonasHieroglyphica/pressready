"""Capability discovery and real publication exports."""

import os
import shutil
import hashlib
import json
import re
import subprocess
import sys
from pathlib import Path
from functools import lru_cache

from bs4 import BeautifulSoup
from fastapi import HTTPException
from PIL import Image

from .sanitization import ASSET, clean_html
from .storage import identifier, now


def epubcheck_command():
    jar = os.environ.get("EPUBCHECK_JAR")
    java = shutil.which(os.environ.get("JAVA_EXE", os.environ.get("JAVA", "java")))
    if jar and Path(jar).is_file() and java:
        return [java, "-jar", jar]
    command = shutil.which("epubcheck")
    return [command] if command else None


@lru_cache(maxsize=1)
def capabilities():
    try:
        from weasyprint import HTML
        pdf = HTML(string="<p>PressReady</p>").write_pdf().startswith(b"%PDF-")
        reason = None
    except Exception as exc:
        pdf, reason = False, f"WeasyPrint unavailable: {type(exc).__name__}"
    return {"docxImport": True, "txtImport": True, "pdfImport": "text-only-with-report",
            "imageImport": True, "pdf": pdf, "pdfReason": reason, "epub": True,
            "epubcheck": bool(epubcheck_command()),
            "persistentStorage": True, "finalUploadReady": False, "localOnly": True}


def technical_checks(project, edition, store):
    checks, assets = [], {}
    def check(level, message, **extra):
        checks.append(dict(level=level, message=message, **extra))
    if not project["title"].strip():
        check("error", "A book title is required")
    if not project["author"].strip():
        check("warning", "Author metadata is empty")
    if not project["sections"]:
        check("error", "The book has no sections")
    source_ids = {section.get("sourceId") for section in project["sections"]}
    section_ids = {section["id"] for section in project["sections"]}
    source_ids.update(source["id"] for source in project["sources"] if section_ids.intersection(source["sectionIds"]))
    for section in project["sections"]:
        for image in BeautifulSoup(section["html"], "html.parser").find_all("img"):
            match = ASSET.fullmatch(image.get("src", ""))
            if match:
                try:
                    source_ids.add(store.blob(match[1], project["id"])["source_id"])
                except HTTPException:
                    pass
    for issue in project.get("issues", []):
        if issue.get("code") == "image-alt":
            continue  # Accessibility is checked from current HTML below, not import history.
        if issue.get("sourceId") in source_ids or issue.get("sectionId") in section_ids:
            # Review acknowledgement is limited to warnings, never missing-content errors.
            answer = project.get("answers", {}).get("import-review:" + str(issue.get("sourceId", "")), "")
            if issue["level"] == "warning" and answer.strip().lower() in {"reviewed", "confirmed"}:
                continue
            check(issue["level"], issue["message"], code=issue.get("code", "import"))
    all_ids, links = set(), []
    for section in project["sections"]:
        soup = BeautifulSoup(section["html"], "html.parser")
        if not soup.get_text(strip=True) and not soup.find("img"):
            check("error", f"Section '{section['title']}' is empty")
        for element in soup.find_all(id=True):
            element_id = element["id"]
            if element_id in all_ids:
                check("error", f"Duplicate HTML anchor ID: {element_id}")
            all_ids.add(element_id)
        for link in soup.find_all("a", href=True):
            if link["href"].startswith("#"):
                links.append(link["href"][1:])
        for image in soup.find_all("img"):
            match = ASSET.fullmatch(image.get("src", ""))
            if not match:
                check("error", "A manuscript image has no valid private asset reference")
                continue
            try:
                asset = store.blob(match[1], project["id"])
                if asset["role"] != "asset":
                    raise ValueError("Not an image")
                path = store.path(asset["path"])
                with Image.open(path) as pixels:
                    pixels.verify()
                with Image.open(path) as pixels:
                    width, height = pixels.size
                assets[match[1]] = {"path": str(path), "mime": asset["mime"], "width": width, "height": height}
                if edition["format"] != "ebook":
                    page_width = float(edition["size"].split("x")[0])
                    display_width = min(float(image.get("width", width)) / 96, page_width - 1.5)
                    dpi = round(width / max(display_width, 0.01))
                    if dpi < 300:
                        check("error" if dpi < 72 else "warning", f"Image effective resolution is approximately {dpi} dpi at its maximum print width; 300 dpi is the proof target")
                if not image.get("alt", "").strip() and image.get("role") not in {"presentation", "none"}:
                    check("warning", "Image alternative text is empty; review accessibility or confirm decorative intent")
            except (HTTPException, OSError, ValueError):
                check("error", "An image is missing, invalid or belongs to another book")
    for target in links:
        if target and target not in all_ids:
            check("error", f"Internal link or note target is missing: #{target}")
    if edition["platform"] == "local":
        check("warning", "Review the page layout, images and notes before distributing this proof.")
    else:
        check("warning", "This is an interior proof, not a complete upload package. Covers and the publisher's final checks still need to be completed.")
    return checks, assets


def build_publication(store, project, edition):
    checks, assets = technical_checks(project, edition, store)
    build_id = identifier()
    output_dir = store.outputs / build_id
    output_dir.mkdir(mode=0o700)
    extension = "epub" if edition["format"] == "ebook" else "pdf"
    slug = re.sub(r"[^a-zA-Z0-9]+", "-", project["title"]).strip("-")[:70] or "book"
    name = f"{slug}-{edition['platform']}-{edition['format']}-{edition['id']}-r{project['revision']}-{build_id[:8]}.{extension}"
    output = output_dir / name
    if extension == "epub":
        from .worker import CSS, html_document
        preview = html_document(project).replace("</head>", "<style>" + CSS + "body { max-width: 52rem; margin: 2rem auto; padding: 1rem; }</style></head>")
        (output_dir / "preview.html").write_text(preview, encoding="utf-8")
    request_file, report_file = output_dir / "request.json", output_dir / "report.json"
    request_file.write_text(json.dumps(dict(project=project, edition=edition, assets=assets, output=str(output), report=str(report_file))), encoding="utf-8")
    try:
        result = subprocess.run([sys.executable, "-m", "server.worker", str(request_file)],
            cwd=str(Path(__file__).resolve().parent.parent), capture_output=True, text=True, timeout=120,
            creationflags=subprocess.CREATE_NO_WINDOW if os.name == "nt" else 0)
        if result.returncode or not report_file.is_file():
            checks.append(dict(level="error", message="Rendering failed; no valid publication was produced. Check the local renderer installation."))
        else:
            checks.extend(json.loads(report_file.read_text(encoding="utf-8"))["checks"])
    except subprocess.TimeoutExpired:
        checks.append(dict(level="error", message="Rendering exceeded the 120-second safety limit; simplify or split the manuscript"))
    finally:
        request_file.unlink(missing_ok=True)
    files = []
    if output.is_file() and output.stat().st_size:
        files.append(dict(name=name, bytes=output.stat().st_size, sha256=hashlib.sha256(output.read_bytes()).hexdigest(),
                          mediaType="application/epub+zip" if extension == "epub" else "application/pdf", kind=extension))
    base = f"/api/books/{project['id']}/builds/{build_id}"
    build = dict(id=build_id, revision=project["revision"], editionId=edition["id"], createdAt=now(),
                 status="needs-review" if any(item["level"] != "pass" for item in checks) else "ready",
                 checks=checks, previewUrl=base + "/preview" if files else None, downloadUrl=base + "/download" if files else None,
                 draftUrl=base + "/draft" if files else None,
                 files=files, approved=False, finalUploadReady=False,
                 isCurrent=store.read(project["id"])["revision"] == project["revision"])
    with store.connect() as db:
        db.execute("INSERT INTO builds VALUES(?,?,?)", (build_id, project["id"], json.dumps(build)))
    return build
