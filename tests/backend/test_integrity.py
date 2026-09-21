import copy
from concurrent.futures import ThreadPoolExecutor

from fastapi.testclient import TestClient

from server.app import create_app
from .conftest import populated, save


def test_crud_history_restore_persistence(client, book, app):
    original = copy.deepcopy(book)
    book["title"] = "Revised"
    updated = save(client, book)
    assert updated["revision"] == 2
    assert client.put("/api/books/" + book["id"], json=original).status_code == 409
    versions = client.get(f"/api/books/{book['id']}/history").json()["versions"]
    assert [v["revision"] for v in versions] == [2, 1]
    restored = client.post(f"/api/books/{book['id']}/restore", json={"revision": 2, "targetRevision": 1}).json()
    assert restored["revision"] == 3 and restored["title"] == original["title"]
    assert len(client.get(f"/api/books/{book['id']}/history").json()["versions"]) == 3
    with TestClient(create_app(app.state.store.root)) as another:
        assert another.get(f"/api/books/{book['id']}").json() == restored
        assert another.get("/api/books").json()["books"][0]["revision"] == 3


def test_two_concurrent_writes_one_wins(client, book):
    def write(title):
        candidate = copy.deepcopy(book)
        candidate["title"] = title
        return client.put("/api/books/" + book["id"], json=candidate).status_code
    with ThreadPoolExecutor(max_workers=2) as pool:
        statuses = list(pool.map(write, ["First", "Second"]))
    assert sorted(statuses) == [200, 409]


def test_contract_and_identity(client, book):
    book["id"] = "wrong"
    assert client.put("/api/books/mismatch", json=book).status_code == 422
    book["revision"] = 0
    assert client.put("/api/books/mismatch", json=book).status_code == 422
    assert client.get("/api/books/missing").status_code == 404


def test_local_origin_guard(client):
    assert client.get("/api/health", headers={"Origin": "https://attacker.example"}).status_code == 403
    assert client.get("/api/health", headers={"Host": "attacker.example"}).status_code == 400
    assert client.post("/api/books", json={}, headers={"Origin": "null"}).status_code == 403
    response = client.get("/api/books", headers={"Origin": "http://localhost:8777"})
    assert response.status_code == 200
    assert response.headers["access-control-allow-origin"] == "http://localhost:8777"


def test_duplicate_ids_rejected(client, book):
    book = populated(client, book)
    book["sections"].append(copy.deepcopy(book["sections"][0]))
    assert client.put("/api/books/" + book["id"], json=book).status_code == 422


def test_request_body_limit(client):
    assert client.post("/api/books", content=b"x" * (12 * 1024 * 1024 + 1)).status_code == 413
