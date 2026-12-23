
import os
from flask import Flask, jsonify, request, session
from database import get_db_connection
from werkzeug.security import generate_password_hash, check_password_hash
from functools import wraps
# Create Flask application
app = Flask(__name__)

app.config['SECRET_KEY'] = os.environ.get('SECRET_KEY')
app.config['SESSION_COOKIE_HTTPONLY'] = True
app.config['SESSION_COOKIE_SAMESITE'] = 'Lax'
app.config['SESSION_COOKIE_SECURE'] = False
def login_required(f):
    @wraps(f)
    def decorated_function(*args, **kwargs):
        if "user_id" not in session:
            return jsonify({
                "status": "error",
                "message": "Please login first"
            }), 401

        return f(*args, **kwargs)

    return decorated_function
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
@login_required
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
@login_required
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
@login_required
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
@login_required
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


# Get all sales history
@app.route("/api/sales", methods=["GET"])
@login_required
def get_sales():
    connection = None

    try:
        connection = get_db_connection()
        cursor = connection.cursor()

        cursor.execute("""
            SELECT
                s.sale_id,
                s.total_amount,
                s.sale_date,
                COALESCE(c.full_name, 'Walk-in Customer') AS customer_name,
                COALESCE(
                    json_agg(
                        json_build_object(
                            'product_name', p.name,
                            'quantity', si.quantity,
                            'unit_price', si.unit_price,
                            'subtotal', si.subtotal
                        )
                    ) FILTER (WHERE si.sale_item_id IS NOT NULL),
                    '[]'
                ) AS items
            FROM sales s
            LEFT JOIN customers c
                ON s.customer_id = c.customer_id
            LEFT JOIN sale_items si
                ON s.sale_id = si.sale_id
            LEFT JOIN products p
                ON si.product_id = p.product_id
            GROUP BY s.sale_id, c.full_name
            ORDER BY s.sale_date DESC;
        """)

        rows = cursor.fetchall()

        sales = []

        for row in rows:
            sales.append({
                "sale_id": row[0],
                "total_amount": float(row[1]),
                "sale_date": row[2].isoformat() if row[2] else None,
                "customer_name": row[3],
                "items": row[4]
            })

        return jsonify({
            "status": "success",
            "sales": sales
        }), 200

    except Exception as error:
        return jsonify({
            "status": "error",
            "message": str(error)
        }), 500

    finally:
        if connection:
            connection.close()

@app.route("/api/reports/daily-sales", methods=["GET"])
@login_required
def daily_sales_report():
    try:
        connection = get_db_connection()
        cursor = connection.cursor()

        cursor.execute("""
    SELECT
        (SELECT COUNT(*) FROM sales),
        (SELECT COALESCE(SUM(total_amount), 0) FROM sales),
        (SELECT COALESCE(SUM(quantity), 0) FROM sale_items);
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

# TOTAL SALES AND REVENUE REPORT

@app.route("/api/reports/summary", methods=["GET"])
@login_required
def sales_summary_report():
    connection = None

    try:
        connection = get_db_connection()
        cursor = connection.cursor()

        cursor.execute("""
            SELECT
                COUNT(DISTINCT s.sale_id),
                COALESCE(SUM(s.total_amount), 0),
                COALESCE(SUM(si.quantity), 0)
            FROM sales s
            LEFT JOIN sale_items si
                ON s.sale_id = si.sale_id;
        """)

        result = cursor.fetchone()

        cursor.close()

        return jsonify({
            "status": "success",
            "total_transactions": result[0],
            "total_revenue": float(result[1]),
            "total_products_sold": result[2]
        }), 200

    except Exception as error:
        return jsonify({
            "status": "error",
            "message": str(error)
        }), 500

    finally:
        if connection:
            connection.close()
# CUSTOMERS API

@app.route("/api/customers", methods=["GET"])
@login_required
def get_customers():
    connection = None
    try:
        connection = get_db_connection()
        cursor = connection.cursor()

        cursor.execute("""
            SELECT customer_id, full_name, phone, email,
                   loyalty_points, created_at
            FROM customers
            ORDER BY customer_id DESC;
        """)

        rows = cursor.fetchall()

        customers = []
        for row in rows:
            customers.append({
                "customer_id": row[0],
                "full_name": row[1],
                "phone": row[2],
                "email": row[3],
                "loyalty_points": row[4],
                "created_at": str(row[5])
            })

        cursor.close()

        return jsonify({
            "status": "success",
            "customers": customers
        })

    except Exception as error:
        return jsonify({
            "status": "error",
            "message": str(error)
        }), 500

    finally:
        if connection:
            connection.close()


@app.route("/api/customers", methods=["POST"])
@login_required
def add_customer():
    connection = None
    try:
        data = request.get_json() or {}

        full_name = data.get("full_name")
        phone = data.get("phone")
        email = data.get("email")

        if not full_name:
            return jsonify({
                "status": "error",
                "message": "Customer full name is required"
            }), 400

        connection = get_db_connection()
        cursor = connection.cursor()

        cursor.execute("""
            INSERT INTO customers (full_name, phone, email)
            VALUES (%s, %s, %s)
            RETURNING customer_id;
        """, (full_name, phone, email))

        customer_id = cursor.fetchone()[0]
        connection.commit()
        cursor.close()

        return jsonify({
            "status": "success",
            "message": "Customer added successfully",
            "customer_id": customer_id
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


@app.route("/api/customers/<int:customer_id>", methods=["PUT"])
@login_required
def update_customer(customer_id):
    connection = None
    try:
        data = request.get_json() or {}

        connection = get_db_connection()
        cursor = connection.cursor()

        cursor.execute("""
            UPDATE customers
            SET full_name = %s,
                phone = %s,
                email = %s
            WHERE customer_id = %s
            RETURNING customer_id;
        """, (
            data.get("full_name"),
            data.get("phone"),
            data.get("email"),
            customer_id
        ))

        updated = cursor.fetchone()

        if not updated:
            connection.rollback()
            return jsonify({
                "status": "error",
                "message": "Customer not found"
            }), 404

        connection.commit()
        cursor.close()

        return jsonify({
            "status": "success",
            "message": "Customer updated successfully"
        })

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


@app.route("/api/customers/<int:customer_id>", methods=["DELETE"])
@login_required
def delete_customer(customer_id):
    connection = None
    try:
        connection = get_db_connection()
        cursor = connection.cursor()

        cursor.execute("""
            DELETE FROM customers
            WHERE customer_id = %s
            RETURNING customer_id;
        """, (customer_id,))

        deleted = cursor.fetchone()

        if not deleted:
            return jsonify({
                "status": "error",
                "message": "Customer not found"
            }), 404

        connection.commit()
        cursor.close()

        return jsonify({
            "status": "success",
            "message": "Customer deleted successfully"
        })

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



# SUPPLIERS API

@app.route("/api/suppliers", methods=["GET"])
@login_required
def get_suppliers():
    connection = None
    try:
        connection = get_db_connection()
        cursor = connection.cursor()

        cursor.execute("""
            SELECT supplier_id, name, phone, email, address
            FROM suppliers
            ORDER BY name;
        """)

        rows = cursor.fetchall()

        suppliers = []
        for row in rows:
            suppliers.append({
                "supplier_id": row[0],
                "name": row[1],
                "phone": row[2],
                "email": row[3],
                "address": row[4]
            })

        cursor.close()

        return jsonify({
            "status": "success",
            "suppliers": suppliers
        }), 200

    except Exception as error:
        return jsonify({
            "status": "error",
            "message": str(error)
        }), 500

    finally:
        if connection:
            connection.close()


# ADD NEW SUPPLIER
@app.route("/api/suppliers", methods=["POST"])
@login_required
def add_supplier():
    connection = None

    try:
        data = request.get_json()

        name = data.get("name", "").strip()
        phone = data.get("phone", "").strip()
        email = data.get("email", "").strip()
        address = data.get("address", "").strip()

        if not name:
            return jsonify({
                "status": "error",
                "message": "Supplier name is required"
            }), 400

        connection = get_db_connection()
        cursor = connection.cursor()

        cursor.execute("""
            INSERT INTO suppliers (name, phone, email, address)
            VALUES (%s, %s, %s, %s)
            RETURNING supplier_id;
        """, (name, phone, email, address))

        supplier_id = cursor.fetchone()[0]
        connection.commit()

        cursor.close()

        return jsonify({
            "status": "success",
            "message": "Supplier added successfully",
            "supplier_id": supplier_id
        }), 201

    except Exception as error:
        if connection:
            connection.rollback()

        return jsonify({
            "status": "error",
            "message": str(error)
        }), 500

    finally:
        if connection:
            connection.close()

# UPDATE SUPPLIER
@app.route("/api/suppliers/<int:supplier_id>", methods=["PUT"])
@login_required
def update_supplier(supplier_id):
    connection = None

    try:
        data = request.get_json()

        name = data.get("name", "").strip()
        phone = data.get("phone", "").strip()
        email = data.get("email", "").strip()
        address = data.get("address", "").strip()

        if not name:
            return jsonify({
                "status": "error",
                "message": "Supplier name is required"
            }), 400

        connection = get_db_connection()
        cursor = connection.cursor()

        cursor.execute("""
            UPDATE suppliers
            SET name = %s,
                phone = %s,
                email = %s,
                address = %s
            WHERE supplier_id = %s
            RETURNING supplier_id;
        """, (name, phone, email, address, supplier_id))

        result = cursor.fetchone()

        if not result:
            connection.rollback()
            return jsonify({
                "status": "error",
                "message": "Supplier not found"
            }), 404

        connection.commit()
        cursor.close()

        return jsonify({
            "status": "success",
            "message": "Supplier updated successfully"
        }), 200

    except Exception as error:
        if connection:
            connection.rollback()

        return jsonify({
            "status": "error",
            "message": str(error)
        }), 500

    finally:
        if connection:
            connection.close()

# DELETE SUPPLIER
@app.route("/api/suppliers/<int:supplier_id>", methods=["DELETE"])
@login_required
def delete_supplier(supplier_id):
    connection = None

    try:
        connection = get_db_connection()
        cursor = connection.cursor()

        cursor.execute("""
            DELETE FROM suppliers
            WHERE supplier_id = %s
            RETURNING supplier_id;
        """, (supplier_id,))

        result = cursor.fetchone()

        if not result:
            connection.rollback()
            return jsonify({
                "status": "error",
                "message": "Supplier not found"
            }), 404

        connection.commit()
        cursor.close()

        return jsonify({
            "status": "success",
            "message": "Supplier deleted successfully"
        }), 200

    except Exception as error:
        if connection:
            connection.rollback()

        return jsonify({
            "status": "error",
            "message": str(error)
        }), 500

    finally:
        if connection:
            connection.close()
def initialize_auth():
    connection = None

    try:
        connection = get_db_connection()
        cursor = connection.cursor()

        cursor.execute("""
            CREATE TABLE IF NOT EXISTS users (
                user_id SERIAL PRIMARY KEY,
                username VARCHAR(80) UNIQUE NOT NULL,
                password_hash TEXT NOT NULL,
                role VARCHAR(30) NOT NULL DEFAULT 'admin',
                created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
            )
        """)

        username = os.environ.get("ADMIN_USERNAME")
        password = os.environ.get("ADMIN_PASSWORD")

        if username and password:
            cursor.execute(
                "SELECT user_id FROM users WHERE username = %s",
                (username,)
            )

            if cursor.fetchone() is None:
                password_hash = generate_password_hash(password)

                cursor.execute("""
                    INSERT INTO users (username, password_hash, role)
                    VALUES (%s, %s, 'admin')
                """, (username, password_hash))

        connection.commit()
        cursor.close()

    except Exception:
        if connection:
            connection.rollback()
        raise

    finally:
        if connection:
            connection.close()
@app.route("/api/login", methods=["POST"])
def login():
    connection = None

    try:
        data = request.get_json()

        if not data:
            return jsonify({
                "status": "error",
                "message": "Username and password are required"
            }), 400

        username = data.get("username", "").strip()
        password = data.get("password", "")

        if not username or not password:
            return jsonify({
                "status": "error",
                "message": "Username and password are required"
            }), 400

        connection = get_db_connection()
        cursor = connection.cursor()

        cursor.execute("""
            SELECT user_id, username, password_hash, role
            FROM users
            WHERE username = %s
        """, (username,))

        user = cursor.fetchone()
        cursor.close()

        if not user or not check_password_hash(user[2], password):
            return jsonify({
                "status": "error",
                "message": "Invalid username or password"
            }), 401

        session.clear()
        session["user_id"] = user[0]
        session["username"] = user[1]
        session["role"] = user[3]

        return jsonify({
            "status": "success",
            "message": "Login successful",
            "user": {
                "user_id": user[0],
                "username": user[1],
                "role": user[3]
            }
        }), 200

    except Exception:
        app.logger.exception("Login failed")
        return jsonify({
            "status": "error",
            "message": "Login failed. Please try again."
        }), 500

    finally:
        if connection:
            connection.close()
@app.route("/api/logout", methods=["POST"])
def logout():
    session.clear()

    return jsonify({
        "status": "success",
        "message": "Logout successful"
    }), 200
@app.route("/api/me", methods=["GET"])
def current_user():
    if "user_id" not in session:
        return jsonify({
            "status": "error",
            "message": "Not logged in"
        }), 401

    return jsonify({
        "status": "success",
        "user": {
            "user_id": session["user_id"],
            "username": session["username"],
            "role": session["role"]
        }
    }), 200

# Run application
if __name__ == "__main__":
    initialize_auth()

    # nosemgrep: python.flask.security.audit.app-run-param-config.avoid_app_run_with_bad_host
    app.run(
        debug=False,
        host="0.0.0.0",
        port=5000
    )