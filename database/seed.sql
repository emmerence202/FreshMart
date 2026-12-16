INSERT INTO suppliers (name, phone, email, address)
VALUES ('Test Supplier', '0780000000', 'test@freshmart.com', 'Kigali')
ON CONFLICT DO NOTHING;

INSERT INTO products (name, description, barcode, price, supplier_id)
SELECT 'Sugar 1kg', 'Test sugar product', 'TEST-SUGAR-001', 1500.00, supplier_id
FROM suppliers
WHERE name = 'Test Supplier'
ON CONFLICT (barcode) DO NOTHING;

INSERT INTO inventory (product_id, quantity, reorder_level)
SELECT product_id, 100, 10
FROM products
WHERE barcode = 'TEST-SUGAR-001'
ON CONFLICT (product_id) DO NOTHING;