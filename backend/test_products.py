
from app import app

def test_get_products():
    app.config.from_mapping(TESTING=True)
    client = app.test_client()

    response = client.get("/api/products")

    assert response.status_code == 200
    data = response.get_json()
    assert data["status"] == "success"
    assert isinstance(data["products"], list)
    assert len(data["products"]) >= 1

    product_names = [product["name"] for product in data["products"]]
    assert "Sugar 1kg" in product_names
