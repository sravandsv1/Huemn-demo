from fastapi.testclient import TestClient
from app.main import app

client = TestClient(app)

def test_hr_post_and_shortlist(auth_headers):
    res = client.post(
        "/api/hr/",
        json={"message": "post job: Backend Engineer | Experience in python"},
        headers=auth_headers,
    )
    assert res.status_code == 200
    data = res.json()
    # Current HR service returns either structured results or a processed message
    assert "posted" in data or "message" in data

    res2 = client.post("/api/hr/", json={"message": "shortlist: python"}, headers=auth_headers)
    assert res2.status_code == 200
    data2 = res2.json()
    assert "shortlist" in data2 or "message" in data2
