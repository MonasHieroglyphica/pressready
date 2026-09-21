import pytest
from fastapi.testclient import TestClient

from server.app import create_app


@pytest.fixture
def app(tmp_path):
    return create_app(tmp_path / "private")


@pytest.fixture
def client(app):
    with TestClient(app) as client:
        yield client


@pytest.fixture
def book(client):
    response = client.post("/api/books", json={"title": "A Test Book"})
    assert response.status_code == 201
    return response.json()


def save(client, book):
    response = client.put("/api/books/" + book["id"], json=book)
    assert response.status_code == 200, response.text
    return response.json()


def populated(client, book, format="paperback"):
    book["author"] = "Test Author"
    book["sections"] = [{"id": "chapter-one", "title": "First Chapter", "kind": "chapter", "html": '<p>Verified manuscript text with <strong>bold</strong> and <em>emphasis</em>.</p><table><tr><th>Heading</th><th>Value</th></tr><tr><td>Alpha</td><td>42</td></tr></table>'}]
    book["editions"] = [{"id": "proof", "platform": "local", "format": format, "size": "6x9", "color": False}]
    return save(client, book)
