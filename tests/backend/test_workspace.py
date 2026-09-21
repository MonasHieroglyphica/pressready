from pathlib import Path

import pytest


def test_built_frontend_is_local_and_api_is_not_shadowed(client):
    if not (Path(__file__).resolve().parents[2] / "dist" / "index.html").is_file():
        pytest.skip("Build the frontend before testing its production route")
    response = client.get("/")
    assert response.status_code == 200
    assert 'id="root"' in response.text
    assert "script-src 'self'" in response.headers['content-security-policy']
    assert "unsafe-eval" not in response.headers['content-security-policy']
    assert client.get('/api/health').json()['status'] == 'ok'
    assert client.get('/.pressready/pressready.sqlite3').status_code == 404
