import { useEffect, useState } from "react";
import { api } from "../api";

const emptyProduct = {
  name: "",
  category_id: "",
  price: "",
  unit: "kg",
  stock: "",
  description: "",
};

const units = ["kg", "500 g", "piece", "bunch", "dozen", "box"];

function FarmerDashboard({ user, onLogout }) {
  const [products, setProducts] = useState([]);
  const [orders, setOrders] = useState([]);
  const [categories, setCategories] = useState([]);
  const [form, setForm] = useState(emptyProduct);
  const [editingId, setEditingId] = useState(null);
  const [message, setMessage] = useState("");

  async function loadData() {
    const [productData, categoryData, orderData] = await Promise.all([
      api("/api/products/index.php?mine=1"),
      api("/api/categories/index.php"),
      api("/api/orders/index.php"),
    ]);

    setProducts(productData.products);
    setCategories(categoryData.categories);
    setOrders(orderData.orders);
  }

  useEffect(() => {
    loadData().catch((error) => setMessage(error.message));
  }, []);

  async function saveProduct(event) {
    event.preventDefault();

    try {
      if (editingId) {
        await api(`/api/products/item.php?id=${editingId}`, {
          method: "PUT",
          body: form,
        });
        setMessage("Product updated.");
      } else {
        await api("/api/products/index.php", {
          method: "POST",
          body: form,
        });
        setMessage("Product added.");
      }

      setForm(emptyProduct);
      setEditingId(null);
      await loadData();
    } catch (error) {
      setMessage(error.message);
    }
  }

  function startEditing(product) {
    setEditingId(product.id);
    setForm({
      name: product.name,
      category_id: String(product.category_id),
      price: String(product.price),
      unit: product.unit || "kg",
      stock: String(product.stock),
      description: product.description || "",
    });

    window.scrollTo({ top: 0, behavior: "smooth" });
  }

  async function deleteProduct(id) {
    if (!window.confirm("Delete this product?")) return;

    try {
      await api(`/api/products/item.php?id=${id}`, {
        method: "DELETE",
      });
      setMessage("Product deleted.");
      await loadData();
    } catch (error) {
      setMessage(error.message);
    }
  }

  return (
    <div className="dashboard-container">
      <header className="dashboard-header">
        <div>
          <h2><span className="brand-mark">FD</span> FarmDirect</h2>
          <p>Farmer account: {user?.name}</p>
        </div>
        <button className="logout-button" onClick={onLogout}>
          Sign out
        </button>
      </header>

      <main className="dashboard-content farmer-content">
        <div className="dashboard-welcome">
          <h1>Manage your farm products</h1>
          <p>Add products, update prices and stock, or remove products.</p>
        </div>

        {user?.verified ? (
          <p className="api-message">
            Your farm is verified. Customers can see your available products.
          </p>
        ) : (
          <p className="api-message">
            Your farm is waiting for admin verification. Customers can see
            products after approval.
          </p>
        )}

        {message && <p className="api-message">{message}</p>}

        <form className="farmer-product-form" onSubmit={saveProduct}>
          <h2>{editingId ? "Edit product" : "Add a product"}</h2>

          <div className="farmer-form-grid">
            <label>
              Product name
              <input
                required
                value={form.name}
                onChange={(event) =>
                  setForm({ ...form, name: event.target.value })
                }
              />
            </label>

            <label>
              Category
              <select
                required
                value={form.category_id}
                onChange={(event) =>
                  setForm({ ...form, category_id: event.target.value })
                }
              >
                <option value="">Choose category</option>
                {categories.map((category) => (
                  <option key={category.id} value={category.id}>
                    {category.category_name}
                  </option>
                ))}
              </select>
            </label>

            <label>
              Measurement unit
              <select
                required
                value={form.unit}
                onChange={(event) =>
                  setForm({ ...form, unit: event.target.value })
                }
              >
                {units.map((unit) => (
                  <option key={unit} value={unit}>
                    {unit}
                  </option>
                ))}
              </select>
            </label>

            <label>
              Price per {form.unit}
              <input
                required
                type="number"
                min="0"
                step="0.01"
                value={form.price}
                onChange={(event) =>
                  setForm({ ...form, price: event.target.value })
                }
              />
            </label>

            <label>
              Stock quantity ({form.unit})
              <input
                required
                type="number"
                min="0"
                step="1"
                value={form.stock}
                onChange={(event) =>
                  setForm({ ...form, stock: event.target.value })
                }
              />
            </label>

            <label className="farmer-description">
              Description
              <textarea
                rows="3"
                value={form.description}
                onChange={(event) =>
                  setForm({ ...form, description: event.target.value })
                }
                placeholder="Add details about this harvest"
              />
            </label>
          </div>

          <div className="farmer-form-actions">
            <button className="login-button" type="submit">
              {editingId ? "Save changes" : "Add product"}
            </button>

            {editingId && (
              <button
                type="button"
                className="cancel-order"
                onClick={() => {
                  setEditingId(null);
                  setForm(emptyProduct);
                }}
              >
                Cancel edit
              </button>
            )}
          </div>
        </form>

        <section className="dashboard-info">
          <h2>Your products</h2>

          {products.length === 0 ? (
            <p>No products yet. Add one above.</p>
          ) : (
            <div className="farmer-products">
              {products.map((product) => (
                <article className="farmer-product-row" key={product.id}>
                  <div>
                    <strong>{product.name}</strong>
                    <span>
                      {product.category_name} · ৳
                      {Number(product.price).toFixed(2)} /{" "}
                      {product.unit || "kg"} · Stock {product.stock}{" "}
                      {product.unit || "kg"}
                    </span>
                  </div>
                  <button onClick={() => startEditing(product)}>Edit</button>
                  <button onClick={() => deleteProduct(product.id)}>
                    Delete
                  </button>
                </article>
              ))}
            </div>
          )}
        </section>

        <section className="dashboard-info">
          <h2>Incoming orders</h2>
          <p>Orders containing your products and customer delivery details.</p>

          {orders.length === 0 ? (
            <p>No customer orders yet.</p>
          ) : (
            orders.map((order) => (
              <div className="admin-list-row" key={order.id}>
                <div>
                  <strong>
                    Order #{order.id}
                    {order.customer_name ? ` · ${order.customer_name}` : ""}
                  </strong>
                  <span>
                    {order.items
                      ?.map(
                        (item) =>
                          `${item.product_name} × ${item.quantity} ${
                            item.unit || "kg"
                          }`
                      )
                      .join(", ")}
                  </span>
                  <span>
                    {order.customer_phone || "No phone supplied"} ·{" "}
                    {order.delivery_address || "No address supplied"}
                  </span>
                </div>
                <span className={`order-status status-${order.status}`}>
                  {order.status}
                </span>
              </div>
            ))
          )}
        </section>
      </main>
    </div>
  );
}

export default FarmerDashboard;