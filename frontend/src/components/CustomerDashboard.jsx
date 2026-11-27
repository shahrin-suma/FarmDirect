import { useEffect, useMemo, useRef, useState } from "react";
import { api } from "../api";

function photoFor(product) {
  const name = `${product.name} ${product.category_name}`.toLowerCase();

  if (name.includes("mango")) {
    return "https://images.unsplash.com/photo-1553279768-865429fa0078?auto=format&fit=crop&w=1000&q=85";
  }
  if (name.includes("tomato")) {
    return "https://images.unsplash.com/photo-1546094096-0df4bcaaa337?auto=format&fit=crop&w=1000&q=85";
  }
  if (name.includes("watermelon")) {
    return "https://images.unsplash.com/photo-1563114773-84221bd62daa?auto=format&fit=crop&w=1000&q=85";
  }
  if (name.includes("banana")) {
    return "https://images.unsplash.com/photo-1571771894821-ce9b6c11b08e?auto=format&fit=crop&w=1000&q=85";
  }
  if (name.includes("apple")) {
    return "https://images.unsplash.com/photo-1560806887-1e4cd0b6cbd6?auto=format&fit=crop&w=1000&q=85";
  }
  if (/spinach|lettuce|vegetable|greens/.test(name)) {
    return "https://images.unsplash.com/photo-1540420773420-3366772f4999?auto=format&fit=crop&w=1000&q=85";
  }

  return "https://images.unsplash.com/photo-1610832958506-aa56368176cf?auto=format&fit=crop&w=1000&q=85";
}

const money = (amount) => `৳${Number(amount).toFixed(2)}`;
const orderStages = ["pending", "confirmed", "shipped", "delivered"];

function CustomerDashboard({ name, onLogout }) {
  const [products, setProducts] = useState([]);
  const [productReviews, setProductReviews] = useState({});
  const [orders, setOrders] = useState([]);
  const [basket, setBasket] = useState({});
  const [basketProducts, setBasketProducts] = useState({});
  const [search, setSearch] = useState("");
  const [delivery, setDelivery] = useState({ address: "", phone: "" });
  const [message, setMessage] = useState("");
  const [loading, setLoading] = useState(true);
  const [submitting, setSubmitting] = useState(false);
  const [reviewProduct, setReviewProduct] = useState(null);
  const [rating, setRating] = useState("5");
  const [comment, setComment] = useState("");
  const searchRequest = useRef(0);

  async function loadOrders() {
    const result = await api("/api/orders/index.php");
    setOrders(result.orders);
  }

  async function loadProducts(term = search) {
    const result = await api(
      `/api/products/index.php?search=${encodeURIComponent(term.trim())}`
    );
    setProducts(result.products);
  }

  useEffect(() => {
    api("/api/customer/profile.php")
      .then(({ profile }) => {
        setDelivery({
          address: profile?.address || "",
          phone: profile?.phone || "",
        });
      })
      .catch(() => {});

    loadOrders().catch((error) => setMessage(error.message));
  }, []);

  useEffect(() => {
    const requestId = ++searchRequest.current;

    const timer = setTimeout(async () => {
      setLoading(true);
      try {
        const result = await api(
          `/api/products/index.php?search=${encodeURIComponent(search.trim())}`
        );
        if (requestId === searchRequest.current) {
          setProducts(result.products);
        }
      } catch (error) {
        if (requestId === searchRequest.current) {
          setMessage(error.message);
        }
      } finally {
        if (requestId === searchRequest.current) {
          setLoading(false);
        }
      }
    }, 180);

    return () => clearTimeout(timer);
  }, [search]);

  useEffect(() => {
    let active = true;

    Promise.all(
      products.map(async (product) => {
        try {
          const result = await api(
            `/api/reviews/index.php?product_id=${product.id}`
          );
          return [product.id, result.reviews || []];
        } catch {
          return [product.id, []];
        }
      })
    ).then((entries) => {
      if (active) {
        setProductReviews(Object.fromEntries(entries));
      }
    });

    return () => {
      active = false;
    };
  }, [products]);

  const basketItems = useMemo(
    () =>
      Object.entries(basket)
        .filter(([, quantity]) => quantity > 0)
        .map(([productId, quantity]) => ({
          product_id: Number(productId),
          quantity,
        })),
    [basket]
  );

  const basketTotal = basketItems.reduce((total, item) => {
    const product = basketProducts[item.product_id];
    return total + (product ? Number(product.price) * item.quantity : 0);
  }, 0);

  function changeQuantity(product, amount) {
    setBasketProducts((old) => ({
      ...old,
      [product.id]: product,
    }));

    setBasket((old) => {
      const nextQuantity = Math.max(
        0,
        Math.min(Number(product.stock), (old[product.id] || 0) + amount)
      );

      const updated = { ...old };

      if (nextQuantity === 0) {
        delete updated[product.id];
      } else {
        updated[product.id] = nextQuantity;
      }

      return updated;
    });
  }

  async function placeOrder(event) {
    event.preventDefault();

    if (submitting || basketItems.length === 0) return;

    setSubmitting(true);

    try {
      const result = await api("/api/orders/create.php", {
        method: "POST",
        body: {
          items: basketItems,
          address: delivery.address,
          phone: delivery.phone,
        },
      });

      setBasket({});
      setBasketProducts({});
      setMessage(
        `Order #${result.order_id} placed. Payment is due on delivery.`
      );

      await Promise.all([loadOrders(), loadProducts(search)]);
    } catch (error) {
      setMessage(error.message);
    } finally {
      setSubmitting(false);
    }
  }

  async function cancelOrder(orderId) {
    try {
      await api("/api/orders/cancel.php", {
        method: "POST",
        body: { order_id: orderId },
      });

      setMessage(`Order #${orderId} cancelled.`);
      await Promise.all([loadOrders(), loadProducts(search)]);
    } catch (error) {
      setMessage(error.message);
    }
  }

  async function submitReview(event) {
    event.preventDefault();

    try {
      await api("/api/reviews/index.php", {
        method: "POST",
        body: {
          product_id: reviewProduct.id,
          rating: Number(rating),
          comment,
        },
      });

      const updated = await api(
        `/api/reviews/index.php?product_id=${reviewProduct.id}`
      );

      setProductReviews((old) => ({
        ...old,
        [reviewProduct.id]: updated.reviews || [],
      }));

      setMessage(`Review saved for ${reviewProduct.name}.`);
      setReviewProduct(null);
      setComment("");
    } catch (error) {
      setMessage(error.message);
    }
  }

  return (
    <div className="customer-dashboard">
      <header className="customer-header">
        <a className="customer-brand" href="#top">
          <span className="brand-mark">FD</span>
          <strong>FarmDirect</strong>
        </a>

        <nav className="customer-nav">
          <a className="active" href="#discover">Shop</a>
          <a href="#orders">
            Orders <span className="order-count">{orders.length}</span>
          </a>
        </nav>

        <div className="customer-profile">
          <span className="avatar">{name?.charAt(0) || "C"}</span>
          <span className="profile-name">{name}</span>
          <button className="logout-button" onClick={onLogout}>
            Sign out
          </button>
        </div>
      </header>

      <main className="customer-main" id="top">
        <section className="customer-welcome-banner">
          <div className="welcome-banner-copy">
            <span className="welcome-eyebrow">FRESH PRODUCE · LOCAL FARMS</span>
            <h1>Good food, grown close.</h1>
            <p>
              Shop seasonal produce directly from verified farmers in your
              community.
            </p>
            <a className="shop-button" href="#discover">
              Shop the harvest →
            </a>
          </div>
          <div
            className="banner-photo"
            role="img"
            aria-label="Fresh produce from a local farm"
          />
        </section>

        {message && (
          <p className="api-message" role="status">
            {message}
          </p>
        )}

        <section className="customer-stats">
          <div>
            <span className="stat-label">YOUR ORDERS</span>
            <strong>{orders.length}</strong>
            <small>Order history</small>
          </div>
          <div>
            <span className="stat-label">IN YOUR BASKET</span>
            <strong>
              {basketItems.reduce((sum, item) => sum + item.quantity, 0)}
            </strong>
            <small>Subtotal {money(basketTotal)}</small>
          </div>
          <div>
            <span className="stat-label">MATCHING PRODUCTS</span>
            <strong>{products.length}</strong>
            <small>In stock from verified farms</small>
          </div>
        </section>

        <section className="produce-section" id="discover">
          <div className="section-heading">
            <div>
              <span className="welcome-eyebrow">THE MARKETPLACE</span>
              <h2>Shop fresh produce</h2>
              <p>Search by product, category, or farm.</p>
            </div>

            <label className="customer-search">
              <span>Search</span>
              <input
                aria-label="Search products"
                placeholder="e.g. mango, tomato..."
                value={search}
                onChange={(event) => setSearch(event.target.value)}
              />
            </label>
          </div>

          {loading ? (
            <p className="empty-state">Loading available produce…</p>
          ) : products.length === 0 ? (
            <p className="empty-state">
              No available products match your search. Try another name, or
              check that the farmer is verified and has stock.
            </p>
          ) : (
            <div className="produce-grid">
              {products.map((product) => {
                const reviews = productReviews[product.id] || [];
                const average = reviews.length
                  ? (
                      reviews.reduce(
                        (sum, review) => sum + Number(review.rating),
                        0
                      ) / reviews.length
                    ).toFixed(1)
                  : null;

                return (
                  <article className="produce-card" key={product.id}>
                    <div className="produce-photo-wrap">
                      <img
                        className="produce-photo"
                        src={photoFor(product)}
                        alt={product.name}
                        loading="lazy"
                        onError={(event) => {
                          event.currentTarget.style.visibility = "hidden";
                        }}
                      />
                      <span className="photo-tag">FARM VERIFIED</span>
                    </div>

                    <div className="produce-details">
                      <span className="produce-category">
                        {product.category_name}
                      </span>
                      <h3>{product.name}</h3>
                      <p className="farm-name">{product.farm_name}</p>

                      {product.description && (
                        <p className="product-description">
                          {product.description}
                        </p>
                      )}

                      <div className="review-summary">
                        {average
                          ? `★ ${average} · ${reviews.length} review(s)`
                          : "New listing · No reviews yet"}
                      </div>

                      <div className="produce-buy">
                        <strong>
                          {money(product.price)}{" "}
                          <small>/ {product.unit || "kg"}</small>
                        </strong>
                        <button
                          type="button"
                          disabled={!Number(product.stock)}
                          onClick={() => changeQuantity(product, 1)}
                        >
                          Add
                        </button>
                      </div>
                      <small className="stock-note">
                        {product.stock} {product.unit || "kg"} in stock
                      </small>
                    </div>
                  </article>
                );
              })}
            </div>
          )}
        </section>

        <section className="order-section" id="orders">
          <div className="section-heading">
            <div>
              <span className="welcome-eyebrow">ORDER SUMMARY</span>
              <h2>Your basket & orders</h2>
              <p>Review your items, delivery details, and order status.</p>
            </div>
          </div>

          {basketItems.length > 0 && (
            <form className="checkout-card" onSubmit={placeOrder}>
              <div className="checkout-heading">
                <div>
                  <h3>Checkout</h3>
                  <p>
                    Cash on delivery · Pay when your order arrives
                  </p>
                </div>
                <strong>{money(basketTotal)}</strong>
              </div>

              <div className="basket-lines">
                {basketItems.map((item) => {
                  const product = basketProducts[item.product_id];
                  if (!product) return null;

                  return (
                    <div className="basket-line" key={item.product_id}>
                      <span>
                        <strong>{product.name}</strong>
                        <small>
                          {money(product.price)} / {product.unit || "kg"}
                        </small>
                      </span>

                      <div className="quantity-control">
                        <button
                          type="button"
                          onClick={() => changeQuantity(product, -1)}
                          aria-label={`Remove one ${product.name}`}
                        >
                          −
                        </button>
                        <strong>
                          {item.quantity} {product.unit || "kg"}
                        </strong>
                        <button
                          type="button"
                          disabled={item.quantity >= Number(product.stock)}
                          onClick={() => changeQuantity(product, 1)}
                          aria-label={`Add one ${product.name}`}
                        >
                          +
                        </button>
                      </div>

                      <b>{money(Number(product.price) * item.quantity)}</b>
                    </div>
                  );
                })}
              </div>

              <div className="checkout-fields">
                <label>
                  Delivery address
                  <textarea
                    required
                    rows="2"
                    value={delivery.address}
                    onChange={(event) =>
                      setDelivery({ ...delivery, address: event.target.value })
                    }
                    placeholder="House, road, area, city"
                  />
                </label>

                <label>
                  Contact phone
                  <input
                    required
                    type="tel"
                    value={delivery.phone}
                    onChange={(event) =>
                      setDelivery({ ...delivery, phone: event.target.value })
                    }
                    placeholder="01XXXXXXXXX"
                  />
                </label>
              </div>

              <button
                className="shop-button checkout-submit"
                type="submit"
                disabled={submitting}
              >
                {submitting
                  ? "Placing order…"
                  : `Place order · ${money(basketTotal)}`}
              </button>
            </form>
          )}

          {orders.length === 0 ? (
            <p className="empty-state">
              No orders yet. Add produce to your basket to begin.
            </p>
          ) : (
            <div className="orders-list">
              {orders.map((order) => {
                const currentStage = orderStages.indexOf(order.status);

                return (
                  <article className="order-row" key={order.id}>
                    <div>
                      <strong>Order #{order.id}</strong>
                      <span>
                        {new Date(order.created_at).toLocaleString()} ·{" "}
                        {order.items
                          ?.map(
                            (item) =>
                              `${item.product_name} × ${item.quantity} ${
                                item.unit || "kg"
                              }`
                          )
                          .join(", ")}
                      </span>

                      {order.delivery_address && (
                        <span>
                          Deliver to: {order.delivery_address} ·{" "}
                          {order.customer_phone}
                        </span>
                      )}

                      <div
                        className="order-progress"
                        aria-label={`Order status: ${order.status}`}
                      >
                        {order.status === "cancelled" ? (
                          <span className="progress-cancelled">Cancelled</span>
                        ) : (
                          orderStages.map((stage, index) => (
                            <span
                              key={stage}
                              className={
                                index <= currentStage ? "reached" : ""
                              }
                            >
                              {stage}
                            </span>
                          ))
                        )}
                      </div>
                    </div>

                    <span className={`order-status status-${order.status}`}>
                      {order.status}
                    </span>
                    <strong>{money(order.total_amount)}</strong>

                    {order.status === "pending" && (
                      <button
                        className="cancel-order"
                        onClick={() => cancelOrder(order.id)}
                      >
                        Cancel order
                      </button>
                    )}

                    {order.status === "delivered" &&
                      order.items?.map((item) => (
                        <button
                          key={item.product_id}
                          className="review-action"
                          onClick={() =>
                            setReviewProduct({
                              id: item.product_id,
                              name: item.product_name,
                            })
                          }
                        >
                          Review {item.product_name}
                        </button>
                      ))}
                  </article>
                );
              })}
            </div>
          )}

          {reviewProduct && (
            <form className="review-form" onSubmit={submitReview}>
              <strong>Review {reviewProduct.name}</strong>

              <select
                value={rating}
                onChange={(event) => setRating(event.target.value)}
                aria-label="Rating"
              >
                {[5, 4, 3, 2, 1].map((value) => (
                  <option key={value} value={value}>
                    {value} stars
                  </option>
                ))}
              </select>

              <input
                value={comment}
                onChange={(event) => setComment(event.target.value)}
                placeholder="Share a comment about this product"
              />

              <button type="submit">Submit review</button>
              <button
                type="button"
                className="cancel-order"
                onClick={() => setReviewProduct(null)}
              >
                Close
              </button>
            </form>
          )}
        </section>

        <footer className="customer-footnote">
          FarmDirect · Fresh produce from verified local farms.
        </footer>
      </main>
    </div>
  );
}

export default CustomerDashboard;