import { useEffect, useState } from 'react'
import './App.css'

function App() {
  const [activePage, setActivePage] = useState('Dashboard')

// Authentication state
const [isAuthenticated, setIsAuthenticated] = useState(false)
const [authLoading, setAuthLoading] = useState(true)
const [username, setUsername] = useState('')
const [password, setPassword] = useState('')
const [loginMessage, setLoginMessage] = useState('')
const [currentUser, setCurrentUser] = useState(null)
  // Customers state
  const [customers, setCustomers] = useState([])
  const [customerSearch, setCustomerSearch] = useState('')
  const [customerLoading, setCustomerLoading] = useState(false)
  const [customerMessage, setCustomerMessage] = useState('')
  const [editingCustomerId, setEditingCustomerId] = useState(null)
  const [customerForm, setCustomerForm] = useState({
    full_name: '',
    phone: '',
    email: ''
  })

  // Products state
  const [products, setProducts] = useState([])
  const [suppliers, setSuppliers] = useState([])

  // Suppliers state
  const [supplierSearch, setSupplierSearch] = useState('')
  const [supplierLoading, setSupplierLoading] = useState(false)
  const [supplierMessage, setSupplierMessage] = useState('')
  const [editingSupplierId, setEditingSupplierId] = useState(null)

  const [supplierForm, setSupplierForm] = useState({
    name: '',
    phone: '',
    email: '',
    address: ''
  })

  const [productSearch, setProductSearch] = useState('')
  const [productLoading, setProductLoading] = useState(false)
  const [productMessage, setProductMessage] = useState('')
  const [productForm, setProductForm] = useState({
    name: '',
    description: '',
    barcode: '',
    price: '',
    supplier_id: '',
    quantity: '0'
  })

  // Sales / POS state
const [saleCustomerId, setSaleCustomerId] = useState('')
const [saleProductId, setSaleProductId] = useState('')
const [saleQuantity, setSaleQuantity] = useState('1')
const [saleItems, setSaleItems] = useState([])
const [saleMessage, setSaleMessage] = useState('')
const [saleLoading, setSaleLoading] = useState(false)
// Reports state
const [dailyReport, setDailyReport] = useState(null)
const [reportLoading, setReportLoading] = useState(false)
const [reportMessage, setReportMessage] = useState('')
const [summaryReport, setSummaryReport] = useState(null)
const menuItems = [
  'Dashboard',
  'Products',
  'Inventory',
  'Sales / POS',
  'Sales History',
  'Customers',
  'Suppliers',
  'Reports'
]
  

  // ---------------- CUSTOMERS ----------------

  async function loadCustomers() {
    setCustomerLoading(true)
    try {
      const response = await fetch('/api/customers')
      const data = await response.json()

      if (!response.ok) {
        throw new Error(data.message || 'Failed to load customers')
      }

      setCustomers(data.customers || [])
    } catch (error) {
      setCustomerMessage(error.message)
    } finally {
      setCustomerLoading(false)
    }
  }

  function handleCustomerChange(e) {
    setCustomerForm({
      ...customerForm,
      [e.target.name]: e.target.value
    })
  }

  async function handleCustomerSubmit(e) {
    e.preventDefault()
    setCustomerMessage('')

    const url = editingCustomerId
      ? `/api/customers/${editingCustomerId}`
      : '/api/customers'

    try {
      const response = await fetch(url, {
        method: editingCustomerId ? 'PUT' : 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(customerForm)
      })

      const data = await response.json()

      if (!response.ok) {
        throw new Error(data.message || 'Customer operation failed')
      }

      setCustomerMessage(
        editingCustomerId
          ? 'Customer updated successfully!'
          : 'Customer added successfully!'
      )

      setCustomerForm({ full_name: '', phone: '', email: '' })
      setEditingCustomerId(null)
      await loadCustomers()
    } catch (error) {
      setCustomerMessage(error.message)
    }
  }

  function editCustomer(customer) {
    setEditingCustomerId(customer.customer_id)
    setCustomerForm({
      full_name: customer.full_name || '',
      phone: customer.phone || '',
      email: customer.email || ''
    })
    setCustomerMessage('')
  }

  async function deleteCustomer(customerId) {
    if (!window.confirm('Are you sure you want to delete this customer?')) {
      return
    }

    try {
      const response = await fetch(`/api/customers/${customerId}`, {
        method: 'DELETE'
      })
      const data = await response.json()

      if (!response.ok) {
        throw new Error(data.message || 'Failed to delete customer')
      }

      setCustomerMessage('Customer deleted successfully!')
      await loadCustomers()
    } catch (error) {
      setCustomerMessage(error.message)
    }
  }

  const filteredCustomers = customers.filter(customer =>
    `${customer.full_name} ${customer.phone || ''} ${customer.email || ''}`
      .toLowerCase()
      .includes(customerSearch.toLowerCase())
  )

  // ---------------- PRODUCTS AND SUPPLIERS ----------------

  async function loadProducts() {
    setProductLoading(true)
    try {
      const response = await fetch('/api/products')
      const data = await response.json()

      if (!response.ok) {
        throw new Error(data.message || 'Failed to load products')
      }

      setProducts(data.products || [])
    } catch (error) {
      setProductMessage(error.message)
    } finally {
      setProductLoading(false)
    }
  }

  async function loadSuppliers() {
    try {
      const response = await fetch('/api/suppliers')
      const data = await response.json()

      if (!response.ok) {
        throw new Error(data.message || 'Failed to load suppliers')
      }

      setSuppliers(data.suppliers || [])
    } catch (error) {
      setProductMessage(error.message)
    }
  }


  function handleSupplierChange(e) {
    setSupplierForm({
      ...supplierForm,
      [e.target.name]: e.target.value
    })
  }

  async function handleSupplierSubmit(e) {
    e.preventDefault()
    setSupplierMessage('')
    setSupplierLoading(true)

    try {
      const url = editingSupplierId
        ? `/api/suppliers/${editingSupplierId}`
        : '/api/suppliers'

      const response = await fetch(url, {
        method: editingSupplierId ? 'PUT' : 'POST',
        headers: {
          'Content-Type': 'application/json'
        },
        body: JSON.stringify(supplierForm)
      })

      const data = await response.json()

      if (!response.ok) {
        throw new Error(data.message || 'Failed to save supplier')
      }

      setSupplierMessage(
        editingSupplierId
          ? 'Supplier updated successfully!'
          : 'Supplier added successfully!'
      )

      setSupplierForm({
        name: '',
        phone: '',
        email: '',
        address: ''
      })

      setEditingSupplierId(null)
      await loadSuppliers()
    } catch (error) {
      setSupplierMessage(error.message)
    } finally {
      setSupplierLoading(false)
    }
  }

  function editSupplier(supplier) {
    setEditingSupplierId(supplier.supplier_id)
    setSupplierForm({
      name: supplier.name || '',
      phone: supplier.phone || '',
      email: supplier.email || '',
      address: supplier.address || ''
    })
    setSupplierMessage('')
  }

  async function deleteSupplier(supplierId) {
    if (!window.confirm('Are you sure you want to delete this supplier?')) {
      return
    }

    try {
      const response = await fetch(`/api/suppliers/${supplierId}`, {
        method: 'DELETE'
      })

      const data = await response.json()

      if (!response.ok) {
        throw new Error(data.message || 'Failed to delete supplier')
      }

      setSupplierMessage('Supplier deleted successfully!')
      await loadSuppliers()
    } catch (error) {
      setSupplierMessage(error.message)
    }
  }

  const filteredSuppliers = suppliers.filter(supplier =>
    `${supplier.name} ${supplier.phone || ''} ${supplier.email || ''} ${supplier.address || ''}`
      .toLowerCase()
      .includes(supplierSearch.toLowerCase())
  )

  function handleProductChange(e) {
    setProductForm({
      ...productForm,
      [e.target.name]: e.target.value
    })
  }

  async function handleProductSubmit(e) {
    e.preventDefault()
    setProductMessage('')

    if (!productForm.supplier_id) {
      setProductMessage('Please select a supplier.')
      return
    }

    const payload = {
      name: productForm.name.trim(),
      description: productForm.description.trim(),
      barcode: productForm.barcode.trim(),
      price: Number(productForm.price),
      supplier_id: Number(productForm.supplier_id),
      quantity: Number(productForm.quantity || 0)
    }

    if (!payload.name || !Number.isFinite(payload.price) || payload.price <= 0) {
      setProductMessage('Enter a product name and a valid price greater than zero.')
      return
    }

    if (!Number.isFinite(payload.quantity) || payload.quantity < 0) {
      setProductMessage('Quantity must be zero or greater.')
      return
    }

    try {
      const response = await fetch('/api/products', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(payload)
      })

      const data = await response.json()

      if (!response.ok) {
        throw new Error(data.message || 'Failed to add product')
      }

      setProductMessage('Product added successfully!')
      setProductForm({
        name: '',
        description: '',
        barcode: '',
        price: '',
        supplier_id: '',
        quantity: '0'
      })
      await loadProducts()
    } catch (error) {
      setProductMessage(error.message)
    }
  }

  const filteredProducts = products.filter(product =>
    `${product.name || ''} ${product.barcode || ''} ${product.supplier_name || ''}`
      .toLowerCase()
      .includes(productSearch.toLowerCase())
  )

// Load Sales History
async function loadSales() {
  setSalesLoading(true)
  setSalesMessage('')

  try {
    const response = await fetch('/api/sales')
    const data = await response.json()

    if (!response.ok) {
      throw new Error(data.message || 'Failed to load sales')
    }

    setSales(data.sales || [])
  } catch (error) {
    setSalesMessage(error.message)
  } finally {
    setSalesLoading(false)
  }
}
// ---------------- REPORTS ----------------

async function loadDailyReport() {
  setReportLoading(true)
  setReportMessage('')

  try {
    const response = await fetch('/api/reports/daily-sales')
    const data = await response.json()

    if (!response.ok) {
      throw new Error(data.message || 'Failed to load report')
    }

    setDailyReport(data)
  } catch (error) {
    setReportMessage(error.message)
  } finally {
    setReportLoading(false)
  }
}
async function loadSummaryReport() {
  try {
    const response = await fetch('/api/reports/summary')
    const data = await response.json()

    if (!response.ok) {
      throw new Error(data.message || 'Failed to load summary report')
    }

    setSummaryReport(data)
  } catch (error) {
    setReportMessage(error.message)
  }
}
  // ---------------- SALES / POS ----------------

function addSaleItem() {
  setSaleMessage('')

  const product = products.find(
    item => item.product_id === Number(saleProductId)
  )

  const quantity = Number(saleQuantity)

  if (!product) {
    setSaleMessage('Please select a product.')
    return
  }

  if (!Number.isInteger(quantity) || quantity <= 0) {
    setSaleMessage('Enter a valid quantity.')
    return
  }

  const existingItem = saleItems.find(
    item => item.product_id === product.product_id
  )

  const newQuantity = existingItem
    ? existingItem.quantity + quantity
    : quantity

  if (newQuantity > Number(product.quantity)) {
    setSaleMessage(`Only ${product.quantity} units are available.`)
    return
  }

  if (existingItem) {
    setSaleItems(saleItems.map(item =>
      item.product_id === product.product_id
        ? { ...item, quantity: newQuantity }
        : item
    ))
  } else {
    setSaleItems([
      ...saleItems,
      {
        product_id: product.product_id,
        name: product.name,
        price: Number(product.price),
        quantity
      }
    ])
  }

  setSaleProductId('')
  setSaleQuantity('1')
}

function removeSaleItem(productId) {
  setSaleItems(saleItems.filter(
    item => item.product_id !== productId
  ))
}

const saleTotal = saleItems.reduce(
  (total, item) => total + item.price * item.quantity,
  0
)
async function handleCompleteSale() {
  setSaleMessage('')

  if (saleItems.length === 0) {
    setSaleMessage('Add at least one product to the cart.')
    return
  }

  setSaleLoading(true)

  try {
    const response = await fetch('/api/sales', {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json'
      },
      body: JSON.stringify({
        customer_id: saleCustomerId
          ? Number(saleCustomerId)
          : null,

        items: saleItems.map(item => ({
          product_id: item.product_id,
          quantity: Number(item.quantity)
        }))
      })
    })

    const data = await response.json()

    if (!response.ok) {
      throw new Error(data.message || 'Failed to complete sale')
    }

    setSaleMessage(
      `Sale completed successfully! Sale ID: ${data.sale_id}. Total: ${Number(data.total_amount).toLocaleString()} RWF`
    )

    setSaleItems([])
    setSaleCustomerId('')
    setSaleProductId('')
    setSaleQuantity('1')

    await loadProducts()

  } catch (error) {
    setSaleMessage(error.message)
    await loadProducts()

  } finally {
    setSaleLoading(false)
  }
}
// Sales History state
const [sales, setSales] = useState([])
const [salesLoading, setSalesLoading] = useState(false)
const [salesMessage, setSalesMessage] = useState('')

// Check existing login session
useEffect(() => {
  async function checkLogin() {
    try {
      const response = await fetch('/api/me')
      const data = await response.json()

      if (response.ok) {
        setCurrentUser(data.user)
        setIsAuthenticated(true)
      }
    } catch (error) {
      console.error('Session check failed:', error)
    } finally {
      setAuthLoading(false)
    }
  }

  checkLogin()
}, [])

// Login function
async function handleLogin(e) {
  e.preventDefault()
  setLoginMessage('')

  try {
    const response = await fetch('/api/login', {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json'
      },
      body: JSON.stringify({ username, password })
    })

    const data = await response.json()

    if (!response.ok) {
      throw new Error(data.message || 'Login failed')
    }

    setCurrentUser(data.user)
    setIsAuthenticated(true)
    setPassword('')
    setActivePage('Dashboard')
  } catch (error) {
    setLoginMessage(error.message)
  }
}

// Logout function
async function handleLogout() {
  try {
    await fetch('/api/logout', {
      method: 'POST'
    })
  } finally {
    setIsAuthenticated(false)
    setCurrentUser(null)
    setUsername('')
    setPassword('')
    setActivePage('Dashboard')
  }
}
  // Load data when a page is opened
useEffect(() => {
  if (!isAuthenticated) return

  if (activePage === 'Dashboard') {
    loadProducts()
    loadCustomers()
    loadSuppliers()
    loadSummaryReport()
  }

  if (activePage === 'Customers') {
    loadCustomers()
  }

  if (activePage === 'Products') {
    loadProducts()
    loadSuppliers()
  }

  if (activePage === 'Suppliers') {
    loadSuppliers()
  }

  if (activePage === 'Inventory') {
    loadProducts()
  }

  if (activePage === 'Sales / POS') {
    loadProducts()
    loadCustomers()
  }

  if (activePage === 'Sales History') {
    loadSales()
  }

  if (activePage === 'Reports') {
    loadDailyReport()
    loadSummaryReport()
  }
},  [activePage, isAuthenticated])

  
  // Authentication screen
  if (authLoading) {
    return (
      <div className="login-container">
        <p>Checking login...</p>
      </div>
    )
  }

  if (!isAuthenticated) {
    return (
      <div className="login-container">
        <form className="login-form" onSubmit={handleLogin}>
          <h1>FreshMart Login</h1>
          <p>Sign in to continue</p>

          {loginMessage && (
            <p className="message">{loginMessage}</p>
          )}

          <label>Username</label>
          <input
            type="text"
            value={username}
            onChange={e => setUsername(e.target.value)}
            required
          />

          <label>Password</label>
          <input
            type="password"
            value={password}
            onChange={e => setPassword(e.target.value)}
            required
          />

          <button type="submit">Login</button>
        </form>
      </div>
    )
  }
return (
    <div className="app">
      <aside className="sidebar">
        <h2>FreshMart</h2>
        <p className="subtitle">Supermarket System</p>

        <nav>
          {menuItems.map(item => (
            <a
              key={item}
              className={activePage === item ? 'active' : ''}
              onClick={() => {
                setActivePage(item)
                setCustomerMessage('')
                setProductMessage('')
              }}
            >
              {item}
            </a>
          ))}
        </nav>
      </aside>

      <main className="main-content">
        <header>
          <div>
            <h1>{activePage}</h1>
            <p>Welcome to FreshMart Management System</p>
          </div>
        <div className="header-user">
  <span>{currentUser?.username || 'Administrator'}</span>
  <button type="button" onClick={handleLogout}>
    Logout
  </button>
</div>
        </header>

       {activePage === 'Dashboard' && (
  <section className="products">
    <h2>Welcome to FreshMart</h2>
    <p>Here is your supermarket business overview.</p>

    <div className="cards">
      <div className="card">
        <h3>Total Products</h3>
        <h2>{products.length}</h2>
      </div>

      <div className="card">
        <h3>Total Customers</h3>
        <h2>{customers.length}</h2>
      </div>

      <div className="card">
        <h3>Total Transactions</h3>
        <h2>{summaryReport?.total_transactions ?? 0}</h2>
      </div>

      <div className="card">
        <h3>Total Revenue</h3>
        <h2>
          {Number(summaryReport?.total_revenue ?? 0).toLocaleString()} RWF
        </h2>
      </div>

      <div className="card">
        <h3>Low Stock Products</h3>
        <h2>
          {products.filter(
            product => Number(product.quantity) <= Number(product.reorder_level)
          ).length}
        </h2>
      </div>
    </div>
  </section>
)}

        {/* PRODUCTS PAGE */}
        {activePage === 'Products' && (
          <>
            <section className="cards">
              <div className="card">
                <h3>Total Products</h3>
                <h2>{products.length}</h2>
              </div>
              <div className="card">
                <h3>Total Suppliers</h3>
                <h2>{suppliers.length}</h2>
              </div>
            </section>

            <section className="products">
              <h2>Add New Product</h2>

              <form onSubmit={handleProductSubmit} className="product-form">
                <input
                  name="name"
                  placeholder="Product Name"
                  value={productForm.name}
                  onChange={handleProductChange}
                  required
                />

                <input
                  name="description"
                  placeholder="Product Description"
                  value={productForm.description}
                  onChange={handleProductChange}
                />

                <input
                  name="barcode"
                  placeholder="Barcode (optional)"
                  value={productForm.barcode}
                  onChange={handleProductChange}
                />

                <input
                  name="price"
                  type="number"
                  min="0.01"
                  step="0.01"
                  placeholder="Price (RWF)"
                  value={productForm.price}
                  onChange={handleProductChange}
                  required
                />

                <select
                  name="supplier_id"
                  value={productForm.supplier_id}
                  onChange={handleProductChange}
                  required
                >
                  <option value="">Select Supplier</option>
                  {suppliers.map(supplier => (
                    <option
                      key={supplier.supplier_id}
                      value={supplier.supplier_id}
                    >
                      {supplier.name}
                    </option>
                  ))}
                </select>

                <input
                  name="quantity"
                  type="number"
                  min="0"
                  step="1"
                  placeholder="Initial Quantity"
                  value={productForm.quantity}
                  onChange={handleProductChange}
                />

                <button type="submit">Add Product</button>
              </form>

              {suppliers.length === 0 && (
                <p className="message">
                  No suppliers found. Add a supplier before adding a product.
                </p>
              )}

              {productMessage && <p className="message">{productMessage}</p>}
            </section>

            <section className="products">
              <h2>Product List</h2>

              <input
                className="search-input"
                placeholder="Search by product name, barcode or supplier..."
                value={productSearch}
                onChange={e => setProductSearch(e.target.value)}
              />

              {productLoading ? (
                <p>Loading products...</p>
              ) : (
                <table>
                  <thead>
                    <tr>
                      <th>ID</th>
                      <th>Product Name</th>
                      <th>Barcode</th>
                      <th>Price (RWF)</th>
                      <th>Supplier</th>
                      <th>Quantity</th>
                    </tr>
                  </thead>

                  <tbody>
                    {filteredProducts.map(product => (
                      <tr key={product.product_id}>
                        <td>{product.product_id}</td>
                        <td>{product.name}</td>
                        <td>{product.barcode || '-'}</td>
                        <td>{Number(product.price || 0).toLocaleString()}</td>
                        <td>{product.supplier_name || '-'}</td>
                        <td>{product.quantity ?? 0}</td>
                      </tr>
                    ))}

                    {filteredProducts.length === 0 && (
                      <tr>
                        <td colSpan="6">No products found.</td>
                      </tr>
                    )}
                  </tbody>
                </table>
              )}
            </section>
          </>
        )}

{/* INVENTORY PAGE */}
{activePage === 'Inventory' && (
  <>
    <section className="cards">
      <div className="card">
        <h3>Total Products</h3>
        <h2>{products.length}</h2>
      </div>

      <div className="card">
        <h3>Available Products</h3>
        <h2>
          {products.filter(p => Number(p.quantity) > 0).length}
        </h2>
      </div>

      <div className="card">
        <h3>Low Stock</h3>
        <h2>
          {products.filter(
            p => Number(p.quantity) > 0 &&
            Number(p.quantity) <= Number(p.reorder_level)
          ).length}
        </h2>
      </div>

      <div className="card">
        <h3>Out of Stock</h3>
        <h2>
          {products.filter(p => Number(p.quantity) <= 0).length}
        </h2>
      </div>
    </section>

    <section className="products">
      <h2>Inventory Management</h2>
      <p>Monitor available stock and product levels.</p>

      <table>
        <thead>
          <tr>
            <th>Product</th>
            <th>Barcode</th>
            <th>Quantity</th>
            <th>Reorder Level</th>
            <th>Stock Status</th>
          </tr>
        </thead>

        <tbody>
          {products.map(product => {
            const quantity = Number(product.quantity || 0)
            const reorderLevel = Number(product.reorder_level || 0)

            let status = 'In Stock'

            if (quantity <= 0) {
              status = 'Out of Stock'
            } else if (quantity <= reorderLevel) {
              status = 'Low Stock'
            }

            return (
              <tr key={product.product_id}>
                <td>{product.name}</td>
                <td>{product.barcode || '-'}</td>
                <td>{quantity}</td>
                <td>{reorderLevel}</td>
                <td>{status}</td>
              </tr>
            )
          })}

          {products.length === 0 && (
            <tr>
              <td colSpan="5">No products available.</td>
            </tr>
          )}
        </tbody>
      </table>
    </section>
  </>
)}

        {/* CUSTOMERS PAGE */}
        {activePage === 'Customers' && (
          <>
            <section className="cards">
              <div className="card">
                <h3>Total Customers</h3>
                <h2>{customers.length}</h2>
              </div>
            </section>

            <section className="products">
              <h2>{editingCustomerId ? 'Edit Customer' : 'Add New Customer'}</h2>

              <form onSubmit={handleCustomerSubmit} className="product-form">
                <input
                  name="full_name"
                  placeholder="Customer Full Name"
                  value={customerForm.full_name}
                  onChange={handleCustomerChange}
                  required
                />

                <input
                  name="phone"
                  placeholder="Phone Number"
                  value={customerForm.phone}
                  onChange={handleCustomerChange}
                />

                <input
                  name="email"
                  type="email"
                  placeholder="Email Address"
                  value={customerForm.email}
                  onChange={handleCustomerChange}
                />

                <button type="submit">
                  {editingCustomerId ? 'Update Customer' : 'Add Customer'}
                </button>

                {editingCustomerId && (
                  <button
                    type="button"
                    onClick={() => {
                      setEditingCustomerId(null)
                      setCustomerForm({ full_name: '', phone: '', email: '' })
                    }}
                  >
                    Cancel Edit
                  </button>
                )}
              </form>

              {customerMessage && <p className="message">{customerMessage}</p>}
            </section>

            <section className="products">
              <h2>Customer List</h2>

              <input
                className="search-input"
                placeholder="Search customers..."
                value={customerSearch}
                onChange={e => setCustomerSearch(e.target.value)}
              />

              {customerLoading ? (
                <p>Loading customers...</p>
              ) : (
                <table>
                  <thead>
                    <tr>
                      <th>ID</th>
                      <th>Full Name</th>
                      <th>Phone</th>
                      <th>Email</th>
                      <th>Loyalty Points</th>
                      <th>Actions</th>
                    </tr>
                  </thead>

                  <tbody>
                    {filteredCustomers.map(customer => (
                      <tr key={customer.customer_id}>
                        <td>{customer.customer_id}</td>
                        <td>{customer.full_name}</td>
                        <td>{customer.phone || '-'}</td>
                        <td>{customer.email || '-'}</td>
                        <td>{customer.loyalty_points}</td>
                        <td>
                          <button
                            type="button"
                            onClick={() => editCustomer(customer)}
                          >
                            Edit
                          </button>
                          <button
                            type="button"
                            onClick={() => deleteCustomer(customer.customer_id)}
                          >
                            Delete
                          </button>
                        </td>
                      </tr>
                    ))}

                    {filteredCustomers.length === 0 && (
                      <tr>
                        <td colSpan="6">No customers found.</td>
                      </tr>
                    )}
                  </tbody>
                </table>
              )}
            </section>
          </>
        )}


        {/* SUPPLIERS PAGE */}
        {activePage === 'Suppliers' && (
          <>
            <section className="cards">
              <div className="card">
                <h3>Total Suppliers</h3>
                <h2>{suppliers.length}</h2>
              </div>
            </section>

            <section className="products">
              <h2>{editingSupplierId ? 'Edit Supplier' : 'Add New Supplier'}</h2>

              <form onSubmit={handleSupplierSubmit} className="product-form">
                <input
                  name="name"
                  placeholder="Supplier Name"
                  value={supplierForm.name}
                  onChange={handleSupplierChange}
                  required
                />

                <input
                  name="phone"
                  placeholder="Phone Number"
                  value={supplierForm.phone}
                  onChange={handleSupplierChange}
                />

                <input
                  name="email"
                  type="email"
                  placeholder="Email Address"
                  value={supplierForm.email}
                  onChange={handleSupplierChange}
                />

                <input
                  name="address"
                  placeholder="Address"
                  value={supplierForm.address}
                  onChange={handleSupplierChange}
                />

                <button type="submit" disabled={supplierLoading}>
                  {supplierLoading
                    ? 'Saving...'
                    : editingSupplierId
                      ? 'Update Supplier'
                      : 'Add Supplier'}
                </button>

                {editingSupplierId && (
                  <button
                    type="button"
                    onClick={() => {
                      setEditingSupplierId(null)
                      setSupplierForm({
                        name: '',
                        phone: '',
                        email: '',
                        address: ''
                      })
                      setSupplierMessage('')
                    }}
                  >
                    Cancel Edit
                  </button>
                )}
              </form>

              {supplierMessage && (
                <p className="message">{supplierMessage}</p>
              )}
            </section>

            <section className="products">
              <h2>Supplier List</h2>

              <input
                className="search-input"
                placeholder="Search suppliers..."
                value={supplierSearch}
                onChange={e => setSupplierSearch(e.target.value)}
              />

              <table>
                <thead>
                  <tr>
                    <th>ID</th>
                    <th>Name</th>
                    <th>Phone</th>
                    <th>Email</th>
                    <th>Address</th>
                    <th>Actions</th>
                  </tr>
                </thead>

                <tbody>
                  {filteredSuppliers.map(supplier => (
                    <tr key={supplier.supplier_id}>
                      <td>{supplier.supplier_id}</td>
                      <td>{supplier.name}</td>
                      <td>{supplier.phone || '-'}</td>
                      <td>{supplier.email || '-'}</td>
                      <td>{supplier.address || '-'}</td>
                      <td>
                        <button
                          type="button"
                          onClick={() => editSupplier(supplier)}
                        >
                          Edit
                        </button>

                        <button
                          type="button"
                          onClick={() => deleteSupplier(supplier.supplier_id)}
                        >
                          Delete
                        </button>
                      </td>
                    </tr>
                  ))}

                  {filteredSuppliers.length === 0 && (
                    <tr>
                      <td colSpan="6">No suppliers found.</td>
                    </tr>
                  )}
                </tbody>
              </table>
            </section>
          </>
        )}

{/* SALES / POS PAGE */}
{activePage === 'Sales / POS' && (
  <>
    <section className="cards">
      <div className="card">
        <h3>Products in Cart</h3>
        <h2>{saleItems.reduce((sum, item) => sum + item.quantity, 0)}</h2>
      </div>

      <div className="card">
        <h3>Cart Total</h3>
        <h2>{saleTotal.toLocaleString()} RWF</h2>
      </div>

      <div className="card">
        <h3>Available Products</h3>
        <h2>{products.filter(product => Number(product.quantity) > 0).length}</h2>
      </div>
    </section>

    <section className="products">
      <h2>Create a Sale</h2>

      <div className="product-form">
        <select
          value={saleCustomerId}
          onChange={e => setSaleCustomerId(e.target.value)}
        >
          <option value="">Walk-in Customer (Optional)</option>

          {customers.map(customer => (
            <option
              key={customer.customer_id}
              value={customer.customer_id}
            >
              {customer.full_name}
            </option>
          ))}
        </select>

        <select
          value={saleProductId}
          onChange={e => setSaleProductId(e.target.value)}
        >
          <option value="">Select Product</option>

          {products
            .filter(product => Number(product.quantity) > 0)
            .map(product => (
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
          step="1"
          value={saleQuantity}
          onChange={e => setSaleQuantity(e.target.value)}
          placeholder="Quantity"
        />

        <button type="button" onClick={addSaleItem}>
          Add to Cart
        </button>
      </div>

      {saleMessage && (
        <p className="message">{saleMessage}</p>
      )}
    </section>

    <section className="products">
      <h2>Shopping Cart</h2>

      {saleItems.length === 0 ? (
        <p>Your cart is empty.</p>
      ) : (
        <table>
          <thead>
            <tr>
              <th>Product</th>
              <th>Unit Price</th>
              <th>Quantity</th>
              <th>Subtotal</th>
              <th>Action</th>
            </tr>
          </thead>

          <tbody>
            {saleItems.map(item => (
              <tr key={item.product_id}>
                <td>{item.name}</td>
                <td>{item.price.toLocaleString()} RWF</td>
                <td>{item.quantity}</td>
                <td>
                  {(item.price * item.quantity).toLocaleString()} RWF
                </td>
                <td>
                  <button
                    type="button"
                    onClick={() => removeSaleItem(item.product_id)}
                  >
                    Remove
                  </button>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      )}

      <h2>Total: {saleTotal.toLocaleString()} RWF</h2>

      <button
        type="button"
        onClick={handleCompleteSale}
        disabled={saleLoading || saleItems.length === 0}
      >
        {saleLoading ? 'Processing Sale...' : 'Complete Sale'}
      </button>
    </section>
  </>
)}

{/* SALES HISTORY PAGE */}
{activePage === 'Sales History' && (
  <section className="products">
    <h2>Sales History</h2>
    <p>View all completed sales and their details.</p>

    {salesMessage && (
      <p className="message">{salesMessage}</p>
    )}

    {salesLoading ? (
      <p>Loading sales...</p>
    ) : sales.length === 0 ? (
      <p>No sales records found.</p>
    ) : (
      <table>
        <thead>
          <tr>
            <th>Sale ID</th>
            <th>Customer</th>
            <th>Products Sold</th>
            <th>Quantity</th>
            <th>Total Amount</th>
            <th>Sale Date</th>
          </tr>
        </thead>

        <tbody>
          {sales.map(sale => (
            <tr key={sale.sale_id}>
              <td>#{sale.sale_id}</td>
              <td>{sale.customer_name}</td>
              <td>
                {sale.items.map(item => item.product_name).join(', ')}
              </td>
              <td>
                {sale.items.reduce(
                  (total, item) => total + Number(item.quantity), 0
                )}
              </td>
              <td>
                {Number(sale.total_amount).toLocaleString()} RWF
              </td>
              <td>
                {sale.sale_date
                  ? new Date(sale.sale_date).toLocaleString()
                  : '-'}
              </td>
            </tr>
          ))}
        </tbody>
      </table>
    )}

    <button type="button" onClick={loadSales}>
      Refresh Sales
    </button>
  </section>
)}
{/* REPORTS PAGE */}
{activePage === 'Reports' && (
  <section className="products">
    <h2>Sales Reports</h2>
    <p>View your supermarket sales performance.</p>

    {reportLoading && <p>Loading report...</p>}

    {reportMessage && (
      <p className="message">{reportMessage}</p>
    )}
{/* SUMMARY REPORT */}
{summaryReport && (
  <div className="cards">
    <div className="card">
      <h3>Total Transactions</h3>
      <p>{summaryReport.total_transactions}</p>
    </div>

    <div className="card">
      <h3>Total Revenue</h3>
      <p>
        {Number(summaryReport.total_revenue).toLocaleString()} RWF
      </p>
    </div>

    <div className="card">
      <h3>Total Products Sold</h3>
      <p>{summaryReport.total_products_sold}</p>
    </div>
  </div>
)}
    {dailyReport && (
      <>
        <div className="cards">
          <div className="card">
            <h3>Total Sales Today</h3>
            <p>{dailyReport.total_sales}</p>
          </div>

          <div className="card">
            <h3>Total Revenue Today</h3>
            <p>
              {Number(dailyReport.total_revenue).toLocaleString()} RWF
            </p>
          </div>
        </div>

        <p>
          <strong>Report Date:</strong> {dailyReport.date}
        </p>
      </>
    )}

    <button
  type="button"
  onClick={() => {
    loadDailyReport()
    loadSummaryReport()
  }}
>
  Refresh Report
</button>
  </section>
)}

      {![
  'Dashboard',
  'Products',
  'Customers',
  'Suppliers',
  'Inventory',
  'Sales / POS',
  'Sales History',
  'Reports'
].includes(activePage) && (
  <section className="products">
    <h2>{activePage}</h2>
    <p>This section will be implemented next.</p>
  </section>
)}
      
      </main>
    </div>
  )
}

export default App
