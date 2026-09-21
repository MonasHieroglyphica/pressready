"""Import, private media and publication routes."""

import hashlib
import json

from fastapi import File, Form, HTTPException, UploadFile
from fastapi.responses import FileResponse, HTMLResponse

from .imports import MAX_FILE, MAX_FILES, MAX_TOTAL, commit_import
from .models import Revision
from .storage import now


def register(app, store):
    @app.post("/api/books/{book_id}/import")
    def import_sources(book_id: str, revision: int = Form(..., ge=1), files: list[UploadFile] = File(...)):
        store.check_revision(book_id, revision)
        if not 1 <= len(files) <= MAX_FILES:
            raise HTTPException(413, "Import requires between 1 and 20 files")
        uploads, total = [], 0
        try:
            for upload in files:
                data = upload.file.read(MAX_FILE + 1)
                total += len(data)
                if len(data) > MAX_FILE or total > MAX_TOTAL:
                    raise HTTPException(413, "Upload exceeds 25 MiB per file or 100 MiB total")
                if not data:
                    raise HTTPException(422, "Empty uploads are not supported")
                uploads.append((upload.filename, data))
            return commit_import(store, book_id, revision, uploads)
        finally:
            for upload in files:
                upload.file.close()

    @app.get("/api/assets/{asset_id}")
    def image(asset_id: str):
        asset = store.blob(asset_id)
        if asset["role"] != "asset":
            raise HTTPException(404, "Image not found")
        return FileResponse(store.path(asset["path"]), media_type=asset["mime"])

    @app.get("/api/books/{book_id}/sources/{source_id}")
    def original(book_id: str, source_id: str):
        store.read(book_id)
        with store.connect() as db:
            row = db.execute("SELECT * FROM blobs WHERE book_id=? AND source_id=? AND role='original'", (book_id, source_id)).fetchone()
        if not row:
            raise HTTPException(404, "Source not found")
        return FileResponse(store.path(row["path"]), filename=row["name"], media_type="application/octet-stream")

    @app.post("/api/books/{book_id}/editions/{edition_id}/build")
    def build(book_id: str, edition_id: str, payload: Revision):
        from .exports import build_publication
        project = store.check_revision(book_id, payload.revision)
        edition = next((item for item in project["editions"] if item["id"] == edition_id), None)
        if not edition:
            raise HTTPException(404, "Edition not found")
        return build_publication(store, project, edition)

    def current_build(book_id, build):
        current = store.read(book_id)["revision"]
        build["isCurrent"] = build["revision"] == current
        if not build["isCurrent"]:
            build["approved"] = False
        return build

    @app.get("/api/books/{book_id}/builds")
    def builds(book_id: str):
        store.read(book_id)
        with store.connect() as db:
            rows = db.execute("SELECT document FROM builds WHERE book_id=? ORDER BY rowid DESC", (book_id,)).fetchall()
        return {"builds": [current_build(book_id, json.loads(row[0])) for row in rows]}

    def verified_file(build):
        if not build["files"]:
            raise HTTPException(409, "Build has no output file; inspect its checks")
        item = build["files"][0]
        path = store.path("outputs/" + build["id"] + "/" + item["name"])
        if not path.is_file() or hashlib.sha256(path.read_bytes()).hexdigest() != item["sha256"]:
            raise HTTPException(409, "Output is missing or has changed; rebuild before approving or downloading")
        return path, item

    @app.post("/api/books/{book_id}/builds/{build_id}/approve")
    def approve(book_id: str, build_id: str, payload: Revision):
        with store.connect() as db:
            db.execute("BEGIN IMMEDIATE")
            store.check_revision(book_id, payload.revision, db)
            build = store.build(book_id, build_id, db)
            if build["revision"] != payload.revision:
                raise HTTPException(409, "Build belongs to a different project revision")
            if any(check["level"] == "error" for check in build["checks"]):
                raise HTTPException(409, "Resolve blocking checks and rebuild before approval")
            verified_file(build)
            build.update(approved=True, approvedAt=now(), finalUploadReady=False, isCurrent=True)
            db.execute("UPDATE builds SET document=? WHERE id=?", (json.dumps(build), build_id))
        return build

    @app.get("/api/books/{book_id}/builds/{build_id}/preview")
    def preview(book_id: str, build_id: str):
        build = store.build(book_id, build_id)
        path, item = verified_file(build)
        if item["kind"] == "epub":
            preview_path = store.path("outputs/" + build_id + "/preview.html")
            if not preview_path.is_file():
                raise HTTPException(404, "This build has no browser proof; rebuild it")
            return HTMLResponse(preview_path.read_text(encoding="utf-8"), headers={"Content-Security-Policy": "default-src 'none'; img-src 'self'; style-src 'unsafe-inline'; frame-ancestors 'self' " + " ".join(app.state.origins)})
        return FileResponse(path, media_type=item["mediaType"], filename="DRAFT-" + item["name"], content_disposition_type="inline")

    @app.get("/api/books/{book_id}/builds/{build_id}/draft")
    def draft(book_id: str, build_id: str):
        build = store.build(book_id, build_id)
        path, item = verified_file(build)
        return FileResponse(path, media_type=item["mediaType"], filename="DRAFT-" + item["name"])

    @app.get("/api/books/{book_id}/builds/{build_id}/download")
    def download(book_id: str, build_id: str):
        with store.connect() as db:
            build = store.build(book_id, build_id, db)
            if not build["approved"]:
                raise HTTPException(403, "Approve this revision-bound build before downloading")
            store.check_revision(book_id, build["revision"], db)
            path, item = verified_file(build)
        return FileResponse(path, media_type=item["mediaType"], filename=item["name"])
