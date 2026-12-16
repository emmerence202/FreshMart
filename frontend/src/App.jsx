
import { useEffect, useState } from 'react'
import './App.css'

function App() {
  const [products, setProducts] = useState([])
  const [report, setReport] = useState({
    total_sales: 0,
    total_revenue: 0
  })

  const [form, setForm] = useState({
    name: '',
    description: '',
    barcode: '',
    price: '',
    quantity: ''
  })

  const [message, setMessage] = useState('')
  const [loading, setLoading] = useState(true)

  // POS states
  const [selectedProduct, setSelectedProduct] = useState('')
  const [saleQuantity, setSaleQuantity] = useState(1)
  const [saleMessage, setSaleMessage] = useState('')
  const [saleLoading, setSaleLoading] = useState(false)

  // Load dashboard data
  async function loadDashboard() {
    try {
      const productsResponse = await fetch('/api/products')
      const reportResponse = await fetch('/api/reports/daily-sales')

      if (!productsResponse.ok || !reportResponse.ok) {
        throw new Error('Failed to load data')
      }

      const productsData = await productsResponse.json()
      const reportData = await reportResponse.json()

      setProducts(productsData.products)
      setReport(reportData)
    } catch (error) {
      setMessage(error.message)
    } finally {
      setLoading(false)
    }
  }

  useEffect(() => {
    loadDashboard()
  }, [])

  // Handle product form changes
  function handleChange(e) {
    setForm({
      ...form,
      [e.target.name]: e.target.value
    })
  }

  // Add new product
  async function handleSubmit(e) {
    e.preventDefault()
    setMessage('')

    try {
      const response = await fetch('/api/products', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json'
        },
        body: JSON.stringify({
          ...form,
          price: Number(form.price),
          quantity: Number(form.quantity),
          supplier_id: 1
        })
      })

      const data = await response.json()

      if (!response.ok) {
        throw new Error(data.message || 'Failed to add product')
      }

      setMessage('Product added successfully!')

      setForm({
        name: '',
        description: '',
        barcode: '',
        price: '',
        quantity: ''
      })

      await loadDashboard()

    } catch (error) {
      setMessage(error.message)
    }
  }

  // Complete a sale (POS)
  async function handleSale(e) {
    e.preventDefault()

    if (!selectedProduct || saleQuantity < 1) {
      setSaleMessage('Please select a product and enter a valid quantity.')
      return
    }

    setSaleLoading(true)
    setSaleMessage('')

    try {
      const response = await fetch('/api/sales', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json'
        },
        body: JSON.stringify({
          customer_id: 1,
          items: [
            {
              product_id: Number(selectedProduct),
              quantity: Number(saleQuantity)
            }
          ]
        })
      })

      const data = await response.json()

      if (!response.ok) {
        throw new Error(data.message || 'Sale failed.')
      }

      setSaleMessage('Sale completed successfully!')
      setSelectedProduct('')
      setSaleQuantity(1)

      await loadDashboard()

    } catch (error) {
      setSaleMessage(error.message)
    } finally {
      setSaleLoading(false)
    }
  }

  if (loading) {
    return <p>Loading FreshMart...</p>
  }

  return (
    <div className="app">
      <aside className="sidebar">
        <h2>FreshMart</h2>
        <p className="subtitle">Supermarket System</p>

        <nav>
          <a className="active">Dashboard</a>
          <a>Products</a>
          <a>Inventory</a>
          <a>Sales / POS</a>
          <a>Customers</a>
          <a>Suppliers</a>
          <a>Reports</a>
        </nav>
      </aside>

      <main className="main-content">
        <header>
          <div>
            <h1>Dashboard</h1>
            <p>Welcome to FreshMart Management System</p>
          </div>
          <span>Administrator</span>
        </header>

        {/* Dashboard cards */}
        <section className="cards">
          <div className="card">
            <h3>Total Products</h3>
            <h2>{products.length}</h2>
          </div>

          <div className="card">
            <h3>Today's Sales</h3>
            <h2>{report.total_sales}</h2>
          </div>

          <div className="card">
            <h3>Daily Revenue</h3>
            <h2>{Number(report.total_revenue).toLocaleString()} RWF</h2>
          </div>

          <div className="card">
            <h3>Products in Stock</h3>
            <h2>
              {products.reduce(
                (total, p) => total + Number(p.quantity || 0), 0
              )}
            </h2>
          </div>
        </section>

        {/* Add product */}
        <section className="products">
          <h2>Add New Product</h2>

          <form onSubmit={handleSubmit} className="product-form">
            <input
              name="name"
              placeholder="Product Name"
              value={form.name}
              onChange={handleChange}
              required
            />

            <input
              name="description"
              placeholder="Description"
              value={form.description}
              onChange={handleChange}
            />

            <input
              name="barcode"
              placeholder="Barcode"
              value={form.barcode}
              onChange={handleChange}
              required
            />

            <input
              name="price"
              type="number"
              min="0.01"
              step="0.01"
              placeholder="Price"
              value={form.price}
              onChange={handleChange}
              required
            />

            <input
              name="quantity"
              type="number"
              min="0"
              placeholder="Quantity"
              value={form.quantity}
              onChange={handleChange}
              required
            />

            <button type="submit">Add Product</button>
          </form>

          {message && <p className="message">{message}</p>}
        </section>

        {/* POS section */}
        <section className="products">
          <h2>Sales / Point of Sale (POS)</h2>

          <form onSubmit={handleSale} className="product-form">
            <select
              value={selectedProduct}
              onChange={(e) => setSelectedProduct(e.target.value)}
              required
            >
              <option value="">Select Product</option>

              {products.map(product => (
                <option
                  key={product.product_id}
                  value={product.product_id}
                >
                  {product.name} - {Number(product.price).toLocaleString()} RWF
                  (Stock: {product.quantity})
                </option>
              ))}
            </select>

            <input
              type="number"
              min="1"
              placeholder="Quantity"
              value={saleQuantity}
              onChange={(e) => setSaleQuantity(e.target.value)}
              required
            />

            <button type="submit" disabled={saleLoading}>
              {saleLoading ? 'Processing...' : 'Complete Sale'}
            </button>
          </form>

          {saleMessage && (
            <p className="message">{saleMessage}</p>
          )}
        </section>

        {/* Available products */}
        <section className="products">
          <h2>Available Products</h2>

          <table>
            <thead>
              <tr>
                <th>Product Name</th>
                <th>Barcode</th>
                <th>Price (RWF)</th>
                <th>Quantity</th>
              </tr>
            </thead>

            <tbody>
              {products.map(product => (
                <tr key={product.product_id}>
                  <td>{product.name}</td>
                  <td>{product.barcode}</td>
                  <td>{Number(product.price).toLocaleString()}</td>
                  <td>{product.quantity}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </section>
      </main>
    </div>
  )
}

export default App
