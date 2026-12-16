
from app import app

def test_homepage():
    app.config.from_mapping(TESTING=True)
    client = app.test_client()

    response = client.get("/")

    assert response.status_code == 200
    data = response.get_json()
    assert data["status"] == "success"
    assert "FreshMart" in data["message"]
