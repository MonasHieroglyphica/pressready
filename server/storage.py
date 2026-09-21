"""Transactional JSON snapshots and private, opaque blob identifiers."""

import json
import sqlite3
from contextlib import contextmanager
from datetime import datetime, timezone
from pathlib import Path
from uuid import uuid4

from fastapi import HTTPException


def now():
    return datetime.now(timezone.utc).isoformat().replace("+00:00", "Z")


def identifier():
    return uuid4().hex


class Store:
    def __init__(self, root: Path):
        self.root = root.resolve()
        self.root.mkdir(parents=True, exist_ok=True, mode=0o700)
        self.blobs = self.root / "blobs"
        self.blobs.mkdir(exist_ok=True, mode=0o700)
        self.outputs = self.root / "outputs"
        self.outputs.mkdir(exist_ok=True, mode=0o700)
        self.database = self.root / "pressready.sqlite3"
        with self.connect() as db:
            db.executescript("""
                PRAGMA journal_mode=WAL;
                CREATE TABLE IF NOT EXISTS books (
                    id TEXT PRIMARY KEY, revision INTEGER NOT NULL, document TEXT NOT NULL);
                CREATE TABLE IF NOT EXISTS versions (
                    book_id TEXT NOT NULL REFERENCES books(id), revision INTEGER NOT NULL,
                    title TEXT NOT NULL, created_at TEXT NOT NULL, label TEXT NOT NULL,
                    document TEXT NOT NULL, PRIMARY KEY(book_id, revision));
                CREATE TABLE IF NOT EXISTS blobs (
                    id TEXT PRIMARY KEY, book_id TEXT NOT NULL REFERENCES books(id),
                    source_id TEXT NOT NULL, name TEXT NOT NULL, mime TEXT NOT NULL,
                    role TEXT NOT NULL, path TEXT NOT NULL);
                CREATE TABLE IF NOT EXISTS builds (
                    id TEXT PRIMARY KEY, book_id TEXT NOT NULL REFERENCES books(id),
                    document TEXT NOT NULL);
            """)

    @contextmanager
    def connect(self):
        db = sqlite3.connect(self.database, timeout=30)
        db.row_factory = sqlite3.Row
        db.execute("PRAGMA foreign_keys=ON")
        try:
            yield db
            db.commit()
        except BaseException:
            db.rollback()
            raise
        finally:
            db.close()

    def read(self, book_id, db=None):
        if db is None:
            with self.connect() as connection:
                return self.read(book_id, connection)
        row = db.execute("SELECT document FROM books WHERE id=?", (book_id,)).fetchone()
        if not row:
            raise HTTPException(404, "Book not found")
        return json.loads(row[0])

    def check_revision(self, book_id, revision, db=None):
        project = self.read(book_id, db)
        if project["revision"] != revision:
            raise HTTPException(409, {"message": "Stale revision; reload the book", "currentRevision": project["revision"]})
        return project

    def snapshot(self, db, project, label):
        project["updatedAt"] = now()
        data = json.dumps(project, ensure_ascii=False)
        db.execute("UPDATE books SET revision=?,document=? WHERE id=?", (project["revision"], data, project["id"]))
        db.execute("INSERT INTO versions VALUES(?,?,?,?,?,?)", (project["id"], project["revision"], project["title"], project["updatedAt"], label, data))
        return project

    def create(self, title):
        project = dict(id=identifier(), title=title, author="", language="en-AU", revision=1,
                       sections=[], sources=[], answers={}, editions=[], messages=[], issues=[], updatedAt=now())
        with self.connect() as db:
            db.execute("INSERT INTO books VALUES(?,?,?)", (project["id"], 1, "{}"))
            return self.snapshot(db, project, "Created")

    def mutate(self, book_id, revision, label, operation):
        with self.connect() as db:
            db.execute("BEGIN IMMEDIATE")
            project = self.check_revision(book_id, revision, db)
            result = operation(project, db)
            result["revision"] = revision + 1
            return self.snapshot(db, result, label)

    def blob(self, blob_id, book_id=None):
        with self.connect() as db:
            row = db.execute("SELECT * FROM blobs WHERE id=?", (blob_id,)).fetchone()
        if not row or (book_id is not None and row["book_id"] != book_id):
            raise HTTPException(404, "Asset not found")
        return dict(row)

    def path(self, relative):
        path = (self.root / relative).resolve()
        if not path.is_relative_to(self.root):
            raise HTTPException(400, "Invalid private path")
        return path

    def build(self, book_id, build_id, db=None):
        if db is None:
            with self.connect() as connection:
                return self.build(book_id, build_id, connection)
        row = db.execute("SELECT document FROM builds WHERE id=? AND book_id=?", (build_id, book_id)).fetchone()
        if not row:
            raise HTTPException(404, "Build not found")
        return json.loads(row[0])
