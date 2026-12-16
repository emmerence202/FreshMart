
from flask import Flask, jsonify
from database import get_db_connection
from flask import request
# Create Flask application
app = Flask(__name__)


# Home route
@app.route("/", methods=["GET"])
def home():
    return jsonify({
        "message": "Welcome to FreshMart Supermarket Management System",
        "status": "success"
    })


# Health check route
@app.route("/api/health", methods=["GET"])
def health():
    return jsonify({
        "application": "FreshMart",
        "status": "healthy",
        "message": "FreshMart API is running successfully"
    })


@app.route("/api/db-check", methods=["GET"])
def db_check():
    try:
        connection = get_db_connection()
        cursor = connection.cursor()

        cursor.execute("SELECT current_database();")
        database_name = cursor.fetchone()[0]

        cursor.close()
        connection.close()

        return jsonify({
            "status": "success",
            "message": "Database connected successfully",
            "database": database_name
        })

    except Exception as error:
        return jsonify({
            "status": "error",
            "message": str(error)
        }), 500



@app.route("/api/products", methods=["GET"])
def get_products():
    try:
        connection = get_db_connection()
        cursor = connection.cursor()

        cursor.execute("""
            SELECT
                p.product_id,
                p.name,
                p.description,
                p.barcode,
                p.price,
                s.name AS supplier_name,
                i.quantity,
                i.reorder_level
            FROM products p
            LEFT JOIN suppliers s
                ON p.supplier_id = s.supplier_id
            LEFT JOIN inventory i
                ON p.product_id = i.product_id
            ORDER BY p.product_id;
        """)

        rows = cursor.fetchall()

        products = []

        for row in rows:
            products.append({
                "product_id": row[0],
                "name": row[1],
                "description": row[2],
                "barcode": row[3],
                "price": float(row[4]),
                "supplier_name": row[5],
                "quantity": row[6],
                "reorder_level": row[7]
            })

        cursor.close()
        connection.close()

        return jsonify({
            "status": "success",
            "products": products
        })

    except Exception as error:
        return jsonify({
            "status": "error",
            "message": str(error)
        }), 500



@app.route("/api/products", methods=["POST"])
def add_product():
    try:
        data = request.get_json()

        name = data.get("name")
        description = data.get("description")
        barcode = data.get("barcode")
        price = data.get("price")
        supplier_id = data.get("supplier_id")
        quantity = data.get("quantity", 0)

        if not name or price is None or supplier_id is None:
            return jsonify({
                "status": "error",
                "message": "Name, price and supplier_id are required"
            }), 400

        connection = get_db_connection()
        cursor = connection.cursor()

        cursor.execute("""
            INSERT INTO products
            (name, description, barcode, price, supplier_id)
            VALUES (%s, %s, %s, %s, %s)
            RETURNING product_id;
        """, (name, description, barcode, price, supplier_id))

        product_id = cursor.fetchone()[0]

        cursor.execute("""
            INSERT INTO inventory
            (product_id, quantity)
            VALUES (%s, %s);
        """, (product_id, quantity))

        connection.commit()

        cursor.close()
        connection.close()

        return jsonify({
            "status": "success",
            "message": "Product added successfully",
            "product_id": product_id
        }), 201

    except Exception as error:
        if 'connection' in locals():
            connection.rollback()
            connection.close()

        return jsonify({
            "status": "error",
            "message": str(error)
        }), 500

@app.route("/api/sales", methods=["POST"])
def create_sale():
    connection = None

    try:
        data = request.get_json()
        items = data.get("items", [])
        customer_id = data.get("customer_id")

        if not items:
            return jsonify({
                "status": "error",
                "message": "At least one product is required"
            }), 400

        connection = get_db_connection()
        cursor = connection.cursor()

        total_amount = 0
        sale_items_data = []

        # Check products and available stock
        for item in items:
            product_id = item.get("product_id")
            quantity = item.get("quantity")

            if not product_id or not isinstance(quantity, int) or quantity <= 0:
                raise ValueError("Invalid product ID or quantity")

            cursor.execute("""
                SELECT p.price, i.quantity
                FROM products p
                JOIN inventory i ON p.product_id = i.product_id
                WHERE p.product_id = %s
                FOR UPDATE OF i;
            """, (product_id,))

            product = cursor.fetchone()

            if product is None:
                raise ValueError(f"Product {product_id} not found")

            price, available_stock = product

            if quantity > available_stock:
                raise ValueError(
                    f"Insufficient stock for product {product_id}"
                )

            subtotal = price * quantity
            total_amount += subtotal

            sale_items_data.append(
                (product_id, quantity, price, subtotal)
            )

        # Create sale
        cursor.execute("""
            INSERT INTO sales (customer_id, total_amount)
            VALUES (%s, %s)
            RETURNING sale_id;
        """, (customer_id, total_amount))

        sale_id = cursor.fetchone()[0]

        # Save sale items and reduce inventory
        for product_id, quantity, price, subtotal in sale_items_data:

            cursor.execute("""
                INSERT INTO sale_items
                (sale_id, product_id, quantity, unit_price, subtotal)
                VALUES (%s, %s, %s, %s, %s);
            """, (sale_id, product_id, quantity, price, subtotal))

            cursor.execute("""
                UPDATE inventory
                SET quantity = quantity - %s,
                    updated_at = CURRENT_TIMESTAMP
                WHERE product_id = %s;
            """, (quantity, product_id))

        connection.commit()

        return jsonify({
            "status": "success",
            "message": "Sale completed successfully",
            "sale_id": sale_id,
            "total_amount": float(total_amount)
        }), 201

    except Exception as error:
        if connection:
            connection.rollback()

        return jsonify({
            "status": "error",
            "message": str(error)
        }), 400

    finally:
        if connection:
            connection.close()

@app.route("/api/reports/daily-sales", methods=["GET"])
def daily_sales_report():
    try:
        connection = get_db_connection()
        cursor = connection.cursor()

        cursor.execute("""
            SELECT
                COUNT(sale_id),
                COALESCE(SUM(total_amount), 0)
            FROM sales
            WHERE sale_date::date = CURRENT_DATE;
        """)

        result = cursor.fetchone()

        cursor.close()
        connection.close()

        return jsonify({
            "status": "success",
            "date": str(__import__("datetime").date.today()),
            "total_sales": result[0],
            "total_revenue": float(result[1])
        })

    except Exception as error:
        return jsonify({
            "status": "error",
            "message": str(error)
        }), 500

# Run application
if __name__ == "__main__":
    # nosemgrep: python.flask.security.audit.app-run-param-config.avoid_app_run_with_bad_host
    app.run(
        debug=False,
        host="0.0.0.0",
        port=5000
    )