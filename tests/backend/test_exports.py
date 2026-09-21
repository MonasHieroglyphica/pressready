import io
import zipfile
from xml.etree import ElementTree as ET

import pytest
from pypdf import PdfReader

from server.exports import capabilities, epubcheck_command
from server.sanitization import clean_html
from .conftest import populated, save
from .test_imports import docx, upload, png


def build(client, book):
    response = client.post(f"/api/books/{book['id']}/editions/proof/build", json={"revision": book["revision"]})
    assert response.status_code == 200, response.text
    return response.json()


def approve(client, book, result):
    return client.post(f"/api/books/{book['id']}/builds/{result['id']}/approve", json={"revision": book["revision"]})


def test_html_sanitizer_preserves_semantics_blocks_fetches():
    html, warnings = clean_html('<p onclick="alert(1)"><strong>B</strong><em>I</em><a href="javascript:alert(1)">bad</a><a href="https://example.org">Good</a></p><script>alert(2)</script><style>@import "http://evil";</style><img src="file:///etc/passwd"><img src="https://evil/image.png"><table><tr><td colspan="2">Cell</td></tr></table>')
    assert "onclick" not in html and "javascript:" not in html and "<script" not in html and "<style" not in html
    assert "file:" not in html and "https://evil" not in html
    assert '<td colspan="2">' in html and "<strong>" in html and "https://example.org" in html
    assert warnings


def test_pdf_actual_output_approval_revision_and_tamper(client, book, app):
    if not capabilities()["pdf"]:
        pytest.skip("Native WeasyPrint is unavailable")
    book = populated(client, book)
    result = build(client, book)
    assert not [check for check in result["checks"] if check["level"] == "error"], result["checks"]
    assert result["approved"] is False and result["finalUploadReady"] is False
    preview = client.get(result["previewUrl"])
    assert preview.content.startswith(b"%PDF-")
    reader = PdfReader(io.BytesIO(preview.content))
    assert reader.pages[0].mediabox.width == 432
    assert "Verified manuscript" in reader.pages[0].extract_text()
    assert client.get(result["downloadUrl"]).status_code == 403
    assert approve(client, book, result).status_code == 200
    assert client.get(result["downloadUrl"]).status_code == 200
    updated = save(client, book)
    assert client.get(result["downloadUrl"]).status_code == 409
    assert approve(client, updated, result).status_code == 409
    assert not client.get(f"/api/books/{book['id']}/builds").json()["builds"][0]["approved"]
    new_result = build(client, updated)
    path = app.state.store.outputs / new_result["id"] / new_result["files"][0]["name"]
    path.write_bytes(b"modified")
    assert approve(client, updated, new_result).status_code == 409


def test_epub_real_package_with_notes_and_images(client, book):
    book = upload(client, book, [("chapter.docx", docx()), ("picture.png", png())]).json()
    book["author"] = "Test Author"
    book["answers"]["include-toc"] = "yes"
    book["editions"] = [{"id": "proof", "platform": "local", "format": "ebook", "size": "6x9", "color": True}]
    book = save(client, book)
    result = build(client, book)
    preview = client.get(result["previewUrl"])
    assert "Footnote preserved" in preview.text
    assert preview.headers["content-type"].startswith("text/html")
    with zipfile.ZipFile(io.BytesIO(client.get(result["draftUrl"]).content)) as archive:
        assert archive.namelist()[0] == "mimetype"
        assert archive.read("mimetype") == b"application/epub+zip"
        assert archive.getinfo("mimetype").compress_type == zipfile.ZIP_STORED
        content = archive.read("EPUB/content.xhtml")
        assert b"Footnote preserved" in content and b"<table>" in content and b"<strong>" in content
        assert any(name.startswith("EPUB/images/") for name in archive.namelist())
        ET.fromstring(content)
        opf = ET.fromstring(archive.read("EPUB/package.opf"))
        assert opf.attrib["version"] == "3.0"
        assert b'id="book-contents"' in content
    if epubcheck_command():
        assert any(check["level"] == "pass" and "Independent EPUBCheck passed" in check["message"] for check in result["checks"]), result["checks"]
        assert not any(check["level"] == "error" for check in result["checks"]), result["checks"]
        assert not any("EPUBCheck found warnings" in check["message"] for check in result["checks"]), result["checks"]
        assert approve(client, book, result).status_code == 200
    else:
        assert approve(client, book, result).status_code == 409


def test_draft_available_but_technical_blockers_prevent_approval(client, book):
    book = populated(client, book, "ebook")
    book["sections"][0]["html"] += '<p><a href="#absent">Broken footnote</a></p>'
    book = save(client, book)
    result = build(client, book)
    assert result["status"] == "needs-review"
    assert client.get(result["previewUrl"]).status_code == 200
    assert any(check["level"] == "error" and "target is missing" in check["message"] for check in result["checks"])
    assert approve(client, book, result).status_code == 409


def test_put_sanitizes_and_reports(client, book):
    book = populated(client, book)
    book["sections"][0]["html"] = '<p onclick="bad()">Safe text</p><img src="https://attacker.invalid/x">'
    book = save(client, book)
    assert "onclick" not in book["sections"][0]["html"]
    assert "attacker.invalid" not in book["sections"][0]["html"]
    assert any(issue["code"] == "sanitized-html" for issue in book["issues"])


def test_alignment_and_image_metadata_whitelist():
    html, issues = clean_html('<p style="text-align: center; background-image: url(https://evil.invalid); color:red">Aligned</p><figure data-caption="Caption" data-credit="Photographer"><img data-asset-id="asset1" role="presentation" alt="" src="/api/assets/aaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaa"></figure>')
    assert "text-align:center" in html.replace(" ", "")
    assert "background" not in html and "evil.invalid" not in html and "color:" not in html
    for value in ('data-caption="Caption"', 'data-credit="Photographer"', 'data-asset-id="asset1"', 'role="presentation"'):
        assert value in html
    assert issues


def test_malformed_link_is_removed_without_save_crash():
    html, issues = clean_html('<p><a href="http://[">Bad link</a></p>')
    assert 'href=' not in html and 'Bad link' in html
    assert issues


def test_missing_epubcheck_blocks_approval_but_not_draft(client, book, monkeypatch):
    monkeypatch.delenv("EPUBCHECK_JAR", raising=False)
    monkeypatch.setenv("PATH", "")
    book = populated(client, book, "ebook")
    result = build(client, book)
    assert any(check["level"] == "error" and "EPUBCheck is unavailable" in check["message"] for check in result["checks"]), result["checks"]
    assert client.get(result["draftUrl"]).content.startswith(b"PK")
    assert approve(client, book, result).status_code == 409


def test_source_blocker_survives_section_source_id_edit(client, book):
    from server.exports import technical_checks
    imported = upload(client, book, [("tracked.docx", docx('<w:ins><w:r><w:t>Change</w:t></w:r></w:ins>'))]).json()
    imported["sections"][0].pop("sourceId")
    imported = save(client, imported)
    edition = {"id": "proof", "platform": "local", "format": "ebook", "size": "6x9", "color": False}
    checks, _ = technical_checks(imported, edition, client.app.state.store)
    assert any(check["level"] == "error" and "tracked insertions" in check["message"] for check in checks)


def test_pdf_optional_toc_page_numbers_and_front_labels(client, book):
    if not capabilities()["pdf"]:
        pytest.skip("Native WeasyPrint is unavailable")
    book = populated(client, book)
    book["answers"]["include-toc"] = "yes"
    book["sections"].insert(0, {"id": "title-page", "title": "Title page", "kind": "front", "html": "<h1>The Actual Book Title</h1><p>Test Author</p>"})
    book["sections"].insert(1, {"id": "rights", "title": "Copyright", "kind": "front", "html": "<p>Rights notice.</p>"})
    book = save(client, book)
    result = build(client, book)
    assert not [check for check in result["checks"] if check["level"] == "error"], result["checks"]
    reader = PdfReader(io.BytesIO(client.get(result["previewUrl"]).content))
    assert "The Actual Book Title" in reader.pages[0].extract_text()
    assert "Rights notice" in reader.pages[1].extract_text()
    contents_page = reader.pages[2].extract_text()
    assert "Contents" in contents_page and "First Chapter" in contents_page
    assert "4" in contents_page, contents_page
    all_text = "\n".join(page.extract_text() for page in reader.pages)
    assert "The Actual Book Title" in all_text and "Rights notice" in all_text
    assert "Title page" not in all_text and "Copyright" not in all_text


def test_real_image_pdf_and_current_alt_checks(client, book):
    if not capabilities()["pdf"]:
        pytest.skip("Native WeasyPrint is unavailable")
    book = upload(client, book, [("illustrated.docx", docx()), ("map.png", png())]).json()
    book["sections"][0]["html"] += book["sections"].pop()["html"].replace('alt=""', 'alt="A red test illustration"')
    book["author"] = "Test Author"
    book["editions"] = [{"id": "proof", "platform": "local", "format": "paperback", "size": "6x9", "color": False}]
    book = save(client, book)
    result = build(client, book)
    assert not [check for check in result["checks"] if check["level"] == "error"], result["checks"]
    assert not [check for check in result["checks"] if "alternative text is empty" in check["message"] or "empty alternative text" in check["message"]], result["checks"]
    reader = PdfReader(io.BytesIO(client.get(result["previewUrl"]).content))
    images = [image for page in reader.pages for image in page.images]
    assert images, "The actual PDF must embed the imported image"
    assert "Footnote preserved" in " ".join(page.extract_text() for page in reader.pages)
    assert approve(client, book, result).status_code == 200


def test_private_fetcher_never_requests_remote_or_arbitrary_local_files(tmp_path):
    from server.worker import private_fetcher
    asset = tmp_path / "image.png"
    asset.write_bytes(png())
    asset_id = "a" * 32
    errors = []
    fetch = private_fetcher({"assets": {asset_id: {"path": str(asset)}}, "edition": {"color": True}}, errors)
    response = fetch("https://pressready.invalid/api/assets/" + asset_id)
    assert response.read().startswith(b"\x89PNG") and response.content_type == "image/png"
    response.close()
    for url in ("https://example.org/image.png", "file:///etc/passwd", "data:image/png;base64,AAAA", "https://pressready.invalid/api/assets/" + "b" * 32, "https://pressready.invalid/api/assets/" + asset_id + "?x=1"):
        with pytest.raises(ValueError):
            fetch(url)
    assert len(errors) == 5
