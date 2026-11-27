import { useEffect, useState } from "react";
import DashboardCard from "./DashboardCard";
import { api } from "../api";

const orderStatusOptions = {
  pending: ["pending", "confirmed", "cancelled"],
  confirmed: ["confirmed", "shipped", "cancelled"],
  shipped: ["shipped", "delivered"],
  delivered: ["delivered"],
  cancelled: ["cancelled"],
};

function Dashboard({ onLogout }) {
  const [summary, setSummary] = useState({});
  const [users, setUsers] = useState([]);
  const [orders, setOrders] = useState([]);
  const [products, setProducts] = useState([]);
  const [categories, setCategories] = useState([]);
  const [categoryName, setCategoryName] = useState("");
  const [message, setMessage] = useState("");

  async function refresh() {
    const [report, userData, orderData, productData, categoryData] =
      await Promise.all([
        api("/api/admin/reports.php"),
        api("/api/admin/users.php"),
        api("/api/orders/index.php"),
        api("/api/products/index.php"),
        api("/api/categories/index.php"),
      ]);

    setSummary(report.summary);
    setUsers(userData.users);
    setOrders(orderData.orders);
    setProducts(productData.products);
    setCategories(categoryData.categories);
  }

  useEffect(() => {
    refresh().catch((error) => setMessage(error.message));
  }, []);

  async function verifyFarmer(farmerId, verified) {
    try {
      await api("/api/admin/verify-farmer.php", {
        method: "PUT",
        body: { farmer_id: farmerId, verified },
      });
      setMessage("Farmer verification updated.");
      await refresh();
    } catch (error) {
      setMessage(error.message);
    }
  }

  async function changeUserStatus(userId, isActive) {
    try {
      await api("/api/admin/user-status.php", {
        method: "PUT",
        body: { user_id: userId, is_active: isActive },
      });
      setMessage(isActive ? "Account enabled." : "Account disabled.");
      await refresh();
    } catch (error) {
      setMessage(error.message);
    }
  }

  async function addCategory(event) {
    event.preventDefault();

    try {
      await api("/api/categories/index.php", {
        method: "POST",
        body: { category_name: categoryName },
      });
      setCategoryName("");
      setMessage("Category added.");
      await refresh();
    } catch (error) {
      setMessage(error.message);
    }
  }

  async function deleteCategory(category) {
    const confirmed = window.confirm(
      `Remove the category "${category.category_name}"?`
    );
    if (!confirmed) return;

    try {
      await api(`/api/categories/index.php?id=${category.id}`, {
        method: "DELETE",
      });
      setMessage("Category removed.");
      await refresh();
    } catch (error) {
      setMessage(error.message);
    }
  }

  async function deleteProduct(id) {
    if (!window.confirm("Remove this product?")) return;

    try {
      await api(`/api/products/item.php?id=${id}`, {
        method: "DELETE",
      });
      setMessage("Product removed.");
      await refresh();
    } catch (error) {
      setMessage(error.message);
    }
  }

  async function updateOrderStatus(orderId, status) {
    try {
      await api("/api/admin/order-status.php", {
        method: "PUT",
        body: { order_id: orderId, status },
      });
      setMessage(`Order #${orderId} status updated.`);
      await refresh();
    } catch (error) {
      setMessage(error.message);
    }
  }

  async function updatePaymentStatus(orderId, status) {
    try {
      await api("/api/admin/payment-status.php", {
        method: "PUT",
        body: { order_id: orderId, status },
      });
      setMessage(`Payment status for order #${orderId} updated.`);
      await refresh();
    } catch (error) {
      setMessage(error.message);
    }
  }

  return (
    <div className="dashboard-container">
      <header className="dashboard-header">
        <div>
          <h2>
            <span className="brand-mark">FD</span> FarmDirect
          </h2>
          <p>Admin Dashboard</p>
        </div>
        <button className="logout-button" onClick={onLogout}>
          Sign out
        </button>
      </header>

      <main className="dashboard-content admin-content">
        <div className="dashboard-welcome">
          <h1>Marketplace administration</h1>
          <p>Manage accounts, products, categories, and customer orders.</p>
        </div>

        {message && <p className="api-message">{message}</p>}

        <div className="dashboard-cards">
          <DashboardCard
            icon="F"
            title="Farmers"
            number={summary.farmer_count ?? "—"}
          />
          <DashboardCard
            icon="C"
            title="Customers"
            number={summary.customer_count ?? "—"}
          />
          <DashboardCard
            icon="P"
            title="Products"
            number={summary.product_count ?? "—"}
          />
          <DashboardCard
            icon="O"
            title="Orders"
            number={summary.order_count ?? "—"}
          />
        </div>

        <section className="dashboard-info">
          <h2>Users and farmer verification</h2>

          {users.length === 0 ? (
            <p>No registered accounts yet.</p>
          ) : (
            users.map((user) => (
              <div className="admin-list-row" key={user.id}>
                <div>
                  <strong>{user.name}</strong>
                  <span>
                    {user.email} · {user.role}
                    {user.farm_name ? ` · ${user.farm_name}` : ""}
                    {" · "}
                    {Number(user.is_active) ? "Active" : "Disabled"}
                  </span>
                </div>

                {user.role === "farmer" && (
                  <button
                    onClick={() =>
                      verifyFarmer(
                        user.farmer_id,
                        !Number(user.verified)
                      )
                    }
                  >
                    {Number(user.verified) ? "Verified" : "Verify farmer"}
                  </button>
                )}

                {user.role !== "admin" && (
                  <button
                    onClick={() =>
                      changeUserStatus(
                        user.id,
                        !Number(user.is_active)
                      )
                    }
                  >
                    {Number(user.is_active) ? "Disable" : "Enable"}
                  </button>
                )}
              </div>
            ))
          )}
        </section>

        <section className="dashboard-info">
          <h2>Product categories</h2>

          <div className="category-list">
            {categories.length === 0 ? (
              <p>No categories yet.</p>
            ) : (
              categories.map((category) => (
                <div className="category-chip" key={category.id}>
                  <span>{category.category_name}</span>
                  <button
                    type="button"
                    aria-label={`Remove ${category.category_name}`}
                    onClick={() => deleteCategory(category)}
                  >
                    ×
                  </button>
                </div>
              ))
            )}
          </div>

          <form className="category-form" onSubmit={addCategory}>
            <input
              value={categoryName}
              onChange={(event) => setCategoryName(event.target.value)}
              placeholder="New category name"
              required
            />
            <button type="submit">Add category</button>
          </form>
        </section>

        <section className="dashboard-info">
          <h2>Product management</h2>

          {products.length === 0 ? (
            <p>No products are listed yet.</p>
          ) : (
            products.map((product) => (
              <div className="admin-list-row" key={product.id}>
                <div>
                  <strong>{product.name}</strong>
                  <span>
                    {product.farm_name} · ৳
                    {Number(product.price).toFixed(2)} /{" "}
                    {product.unit || "kg"} · Stock {product.stock}{" "}
                    {product.unit || "kg"}
                  </span>
                </div>
                <button
                  className="admin-remove"
                  onClick={() => deleteProduct(product.id)}
                >
                  Remove
                </button>
              </div>
            ))
          )}
        </section>

        <section className="dashboard-info">
          <h2>Orders and sales report</h2>
          <p>
            Sales excluding cancelled orders: ৳
            {Number(summary.sales_total || 0).toFixed(2)}
          </p>

          {orders.length === 0 ? (
            <p>No orders yet.</p>
          ) : (
            orders.map((order) => (
              <div className="admin-list-row" key={order.id}>
                <div>
                  <strong>
                    Order #{order.id}
                    {order.customer_name
                      ? ` · ${order.customer_name}`
                      : ""}
                  </strong>
                  <span>
                    ৳{Number(order.total_amount).toFixed(2)} ·{" "}
                    {order.payment_method || "Cash on delivery"}
                    {order.customer_phone
                      ? ` · ${order.customer_phone}`
                      : ""}
                  </span>
                  {order.delivery_address && (
                    <span>Delivery address: {order.delivery_address}</span>
                  )}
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
                </div>

                <select
                  aria-label={`Order ${order.id} status`}
                  value={order.status}
                  onChange={(event) =>
                    updateOrderStatus(order.id, event.target.value)
                  }
                >
                  {(orderStatusOptions[order.status] || [order.status]).map(
                    (status) => (
                      <option key={status} value={status}>
                        {status}
                      </option>
                    )
                  )}
                </select>

                <select
                  aria-label={`Order ${order.id} payment status`}
                  value={order.payment_status || "pending"}
                  onChange={(event) =>
                    updatePaymentStatus(order.id, event.target.value)
                  }
                >
                  {["pending", "paid", "failed", "refunded"].map(
                    (status) => (
                      <option key={status} value={status}>
                        {status}
                      </option>
                    )
                  )}
                </select>
              </div>
            ))
          )}
        </section>
      </main>
    </div>
  );
}

export default Dashboard;