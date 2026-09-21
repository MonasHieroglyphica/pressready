"""Loopback-only FastAPI application. No publishing services or remote fetches."""

import json
import os
from pathlib import Path

from fastapi import FastAPI, HTTPException, Request
from fastapi.middleware.cors import CORSMiddleware
from starlette.middleware.trustedhost import TrustedHostMiddleware
from starlette.staticfiles import StaticFiles

from .models import CreateBook, Project, Restore
from .storage import Store


def create_app(data_dir=None):
    root = Path(data_dir or os.environ.get("PRESSREADY_DATA_DIR", Path(__file__).resolve().parent.parent / ".pressready"))
    store = Store(root)
    app = FastAPI(title="PressReady Local Backend", version="0.2.0")
    app.state.store = store
    app.add_middleware(TrustedHostMiddleware, allowed_hosts=["localhost", "127.0.0.1", "[::1]", "testserver"])
    origins = os.environ.get("PRESSREADY_ORIGINS", "http://127.0.0.1:5173,http://localhost:5173,http://127.0.0.1:8878,http://localhost:8878,http://127.0.0.1:8777,http://localhost:8777").split(",")
    app.state.origins = origins
    app.add_middleware(CORSMiddleware, allow_origins=origins, allow_methods=["GET", "POST", "PUT"], allow_headers=["Content-Type"])

    @app.middleware("http")
    async def local_guard(request: Request, call_next):
        from starlette.responses import JSONResponse
        if request.client and request.client.host not in {"127.0.0.1", "::1", "testclient"}:
            return JSONResponse({"detail": "Local connections only"}, 403)
        origin = request.headers.get("origin")
        if origin and origin not in origins:
            return JSONResponse({"detail": "Origin not permitted; use the local HTTP frontend"}, 403)
        maximum = 105 * 1024 * 1024 if request.url.path.endswith("/import") else 12 * 1024 * 1024
        body = bytearray()
        async for chunk in request.stream():
            body.extend(chunk)
            if len(body) > maximum:
                return JSONResponse({"detail": "Request size limit exceeded"}, 413)
        request._body = bytes(body)
        response = await call_next(request)
        response.headers["X-Content-Type-Options"] = "nosniff"
        response.headers["Cache-Control"] = "no-store"
        response.headers.setdefault("Content-Security-Policy", "default-src 'none'; img-src 'self'; style-src 'none'; frame-ancestors 'self' " + " ".join(origins))
        return response

    @app.get("/api/health")
    def health():
        from .exports import capabilities
        return {"status": "ok", "capabilities": capabilities()}

    @app.get("/api/books")
    def books():
        with store.connect() as db:
            projects = [json.loads(row[0]) for row in db.execute("SELECT document FROM books ORDER BY rowid DESC")]
        return {"books": [{key: project[key] for key in ("id", "title", "author", "revision", "updatedAt")} for project in projects]}

    @app.post("/api/books", status_code=201)
    def create(payload: CreateBook):
        return store.create(payload.title)

    @app.get("/api/books/{book_id}")
    def read(book_id: str):
        return store.read(book_id)

    @app.put("/api/books/{book_id}")
    def update(book_id: str, payload: Project):
        from .sanitization import sanitize_project
        if payload.id != book_id:
            raise HTTPException(422, "Project ID does not match URL")
        candidate = payload.model_dump(exclude_none=True)
        def operation(current, db):
            provenance = lambda sources: [{key: value for key, value in source.items() if key != "sectionIds"} for source in sources]
            if provenance(candidate["sources"]) != provenance(current["sources"]):
                raise HTTPException(422, "Source provenance is immutable; use the import endpoint")
            known_ids = {section["id"] for section in candidate["sections"]}
            known_ids.update(section_id for source in current["sources"] for section_id in source["sectionIds"])
            for source in candidate["sources"]:
                if not set(source["sectionIds"]).issubset(known_ids) or len(source["sectionIds"]) != len(set(source["sectionIds"])):
                    raise HTTPException(422, "Source mappings must reference current or historically imported sections")
            candidate["issues"] = current.get("issues", [])
            return sanitize_project(candidate, store)
        return store.mutate(book_id, payload.revision, "Edited", operation)

    @app.get("/api/books/{book_id}/history")
    def history(book_id: str):
        store.read(book_id)
        with store.connect() as db:
            rows = db.execute("SELECT revision,title,created_at AS createdAt,label FROM versions WHERE book_id=? ORDER BY revision DESC", (book_id,)).fetchall()
        return {"versions": [dict(row) for row in rows]}

    @app.post("/api/books/{book_id}/restore")
    def restore(book_id: str, payload: Restore):
        def operation(current, db):
            row = db.execute("SELECT document FROM versions WHERE book_id=? AND revision=?", (book_id, payload.targetRevision)).fetchone()
            if not row:
                raise HTTPException(404, "Historical revision not found")
            return json.loads(row[0])
        return store.mutate(book_id, payload.revision, f"Restored revision {payload.targetRevision}", operation)

    from .routes import register
    register(app, store)
    dist = Path(__file__).resolve().parent.parent / "dist"
    if dist.is_dir():
        class WorkspaceFiles(StaticFiles):
            async def get_response(self, path, scope):
                response = await super().get_response(path, scope)
                response.headers["Content-Security-Policy"] = (
                    "default-src 'self'; script-src 'self'; style-src 'self' 'unsafe-inline'; "
                    "img-src 'self' blob:; font-src 'self'; connect-src 'self'; frame-src 'self'; "
                    "object-src 'none'; base-uri 'none'; frame-ancestors 'none'"
                )
                return response
        app.mount("/", WorkspaceFiles(directory=dist, html=True), name="workspace")
    return app
