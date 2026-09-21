import copy
import io
import zipfile

from PIL import Image
from pypdf import PdfWriter

from .conftest import save


def upload(client, book, files, revision=None):
    return client.post(f"/api/books/{book['id']}/import", data={"revision": str(revision or book["revision"])}, files=[("files", item) for item in files])


def docx(extra="", image=False):
    output = io.BytesIO()
    namespaces = 'xmlns:w="http://schemas.openxmlformats.org/wordprocessingml/2006/main" xmlns:r="http://schemas.openxmlformats.org/officeDocument/2006/relationships"'
    document = f'''<w:document {namespaces}><w:body><w:p><w:pPr><w:pStyle w:val="Heading1"/></w:pPr><w:r><w:t>Chapter Heading</w:t></w:r></w:p><w:p><w:r><w:rPr><w:b/></w:rPr><w:t>Bold text</w:t></w:r><w:r><w:rPr><w:i/></w:rPr><w:t>Emphasis</w:t></w:r><w:hyperlink r:id="rIdLink"><w:r><w:t>A link</w:t></w:r></w:hyperlink><w:r><w:footnoteReference w:id="1"/></w:r></w:p><w:tbl><w:tr><w:tc><w:p><w:r><w:t>Table cell</w:t></w:r></w:p></w:tc></w:tr></w:tbl>{extra}<w:sectPr/></w:body></w:document>'''
    with zipfile.ZipFile(output, "w") as archive:
        archive.writestr("[Content_Types].xml", '<Types xmlns="http://schemas.openxmlformats.org/package/2006/content-types"><Default Extension="xml" ContentType="application/xml"/><Default Extension="rels" ContentType="application/vnd.openxmlformats-package.relationships+xml"/><Override PartName="/word/document.xml" ContentType="application/vnd.openxmlformats-officedocument.wordprocessingml.document.main+xml"/></Types>')
        archive.writestr("_rels/.rels", '<Relationships xmlns="http://schemas.openxmlformats.org/package/2006/relationships"><Relationship Id="rId1" Type="http://schemas.openxmlformats.org/officeDocument/2006/relationships/officeDocument" Target="word/document.xml"/></Relationships>')
        archive.writestr("word/document.xml", document)
        archive.writestr("word/styles.xml", f'<w:styles {namespaces}><w:style w:type="paragraph" w:styleId="Heading1"><w:name w:val="heading 1"/></w:style></w:styles>')
        archive.writestr("word/_rels/document.xml.rels", '<Relationships xmlns="http://schemas.openxmlformats.org/package/2006/relationships"><Relationship Id="rIdLink" Type="http://schemas.openxmlformats.org/officeDocument/2006/relationships/hyperlink" Target="https://example.org" TargetMode="External"/><Relationship Id="rIdNotes" Type="http://schemas.openxmlformats.org/officeDocument/2006/relationships/footnotes" Target="footnotes.xml"/></Relationships>')
        archive.writestr("word/footnotes.xml", f'<w:footnotes {namespaces}><w:footnote w:id="1"><w:p><w:r><w:t>Footnote preserved</w:t></w:r></w:p></w:footnote></w:footnotes>')
    return output.getvalue()


def png():
    output = io.BytesIO()
    Image.new("RGB", (600, 400), "red").save(output, "PNG")
    return output.getvalue()


def test_multiple_upload_originals_assets_and_semantics(client, book):
    source_docx = docx()
    response = upload(client, book, [("../../chapter.docx", source_docx), ("notes.txt", b"First paragraph\n\nSecond & third"), ("art.png", png())])
    assert response.status_code == 200, response.text
    project = response.json()
    assert project["revision"] == 2 and len(project["sources"]) == len(project["sections"]) == 3
    assert project["sources"][0]["name"] == "chapter.docx"
    html = project["sections"][0]["html"]
    for semantic in ("<h1>", "<strong>", "<em>", "<table>", "https://example.org", "Footnote preserved", "#s-"):
        assert semantic in html, html
    original = client.get(f"/api/books/{book['id']}/sources/{project['sources'][0]['id']}")
    assert original.content == source_docx
    from bs4 import BeautifulSoup
    url = BeautifulSoup(project["sections"][2]["html"], "html.parser").img["src"]
    assert client.get(url).content.startswith(b"\x89PNG")
    assert client.get(url).headers["x-content-type-options"] == "nosniff"
    assert project["issues"]


def test_atomic_failure_and_stale_import(client, book, app):
    failed = upload(client, book, [("valid.txt", b"Retain nothing"), ("bad.docx", b"not a zip")])
    assert failed.status_code == 422
    current = client.get("/api/books/" + book["id"]).json()
    assert current["revision"] == 1 and not current["sources"]
    assert not list(app.state.store.blobs.iterdir())
    project = upload(client, book, [("valid.txt", b"Text")]).json()
    assert project["revision"] == 2
    assert upload(client, book, [("again.txt", b"Other")]).status_code == 409


def test_provenance_immutable(client, book):
    project = upload(client, book, [("notes.txt", b"Original text")]).json()
    project["sources"][0]["warnings"] = ["invented"]
    assert client.put("/api/books/" + book["id"], json=project).status_code == 422


def test_docx_unsupported_report(client, book):
    data = docx('<w:ins><w:r><w:t>Inserted text</w:t></w:r></w:ins>')
    response = upload(client, book, [("tracked.docx", data)])
    assert response.status_code == 200, response.text
    assert any(issue["level"] == "error" and "tracked insertions" in issue["message"] for issue in response.json()["issues"])


def test_scanned_pdf_and_bad_encoding_report(client, book):
    pdf = PdfWriter()
    pdf.add_blank_page(width=432, height=648)
    output = io.BytesIO()
    pdf.write(output)
    project = upload(client, book, [("scan.pdf", output.getvalue())]).json()
    assert any(item["code"] == "pdf-no-text" and item["level"] == "error" for item in project["issues"])
    assert upload(client, project, [("bad.txt", b"\xffbad")]).status_code == 422


def test_unsafe_archive_and_upload_limits(client, book, monkeypatch):
    output = io.BytesIO()
    with zipfile.ZipFile(output, "w") as archive:
        archive.writestr("../outside.xml", "bad")
    assert upload(client, book, [("evil.docx", output.getvalue())]).status_code == 422
    assert upload(client, book, [("script.svg", b"<svg/>")]).status_code == 415
    assert upload(client, book, [("empty.txt", b"")]).status_code == 422
    monkeypatch.setattr("server.routes.MAX_FILE", 8)
    assert upload(client, book, [("big.txt", b"123456789")]).status_code == 413


def test_asset_cross_book_rejected(client, book):
    project = upload(client, book, [("image.png", png())]).json()
    other = client.post("/api/books", json={}).json()
    other["sections"] = [dict(project["sections"][0], sourceId=None)]
    assert client.put("/api/books/" + other["id"], json=other).status_code == 404


def test_chapter_splitting_preserves_front_matter_and_order(client, book):
    text = b"Opening dedication\n\nChapter 1: Arrival\nFirst chapter text\n\nChapter II - Departure\nFinal text"
    project = upload(client, book, [("chapters.txt", text)]).json()
    assert [section["kind"] for section in project["sections"]] == ["front", "chapter", "chapter"]
    assert [section["title"] for section in project["sections"]][1:] == ["Chapter 1: Arrival", "Chapter II - Departure"]
    combined = "".join(section["html"] for section in project["sections"])
    assert combined.index("Opening dedication") < combined.index("First chapter text") < combined.index("Final text")
    assert len(project["sources"][0]["sectionIds"]) == 3
    assert client.get(f"/api/books/{book['id']}/sources/{project['sources'][0]['id']}").content == text


def test_docx_h1_splits_without_losing_notes(client, book):
    extra = '<w:p><w:pPr><w:pStyle w:val="Heading1"/></w:pPr><w:r><w:t>Chapter 2: Another</w:t></w:r></w:p><w:p><w:r><w:t>Last paragraph</w:t></w:r></w:p>'
    response = upload(client, book, [("two.docx", docx(extra))])
    assert response.status_code == 200
    project = response.json()
    assert len(project["sections"]) == 2
    combined = "".join(section["html"] for section in project["sections"])
    assert "Footnote preserved" in combined and "Table cell" in combined and "Last paragraph" in combined


def test_moved_image_preserves_historical_provenance(client, book):
    project = upload(client, book, [("one.txt", b"Body text"), ("art.png", png())]).json()
    image = project["sections"].pop()
    project["sections"][0]["html"] += image["html"]
    response = client.put("/api/books/" + book["id"], json=project)
    assert response.status_code == 200, response.text
    assert response.json()["sources"][1]["sectionIds"] == [image["id"]]
