import { useEffect, useState } from "react";

import LoginBranding from "./components/LoginBranding";
import LoginForm from "./components/LoginForm";
import Dashboard from "./components/Dashboard";
import CustomerLogin from "./components/CustomerLogin";
import CustomerDashboard from "./components/CustomerDashboard";
import FarmerDashboard from "./components/FarmerDashboard";
import { api } from "./api";

function App() {
  const [page, setPage] = useState("welcome");
  const [user, setUser] = useState(null);
  const [error, setError] = useState("");

  useEffect(() => {
    api("/api/auth/me.php")
      .then(({ user: savedUser }) => {
        if (savedUser) {
          setUser(savedUser);
          setPage(`${savedUser.role}-dashboard`);
        }
      })
      .catch(() => {});
  }, []);

  async function handleLogin(email, password) {
    try {
      const result = await api("/api/auth/login.php", {
        method: "POST",
        body: { email, password },
      });

      setUser(result.user);
      setError("");
      setPage(`${result.user.role}-dashboard`);
    } catch (loginError) {
      setError(loginError.message);
    }
  }

  async function handleRegister(details) {
    try {
      const result = await api("/api/auth/register.php", {
        method: "POST",
        body: details,
      });

      setUser(result.user);
      setError("");
      setPage(`${result.user.role}-dashboard`);
    } catch (registerError) {
      setError(registerError.message);
    }
  }

  async function handleLogout() {
    try {
      await api("/api/auth/logout.php", { method: "POST" });
    } catch {
      // Return to portal selection even if the logout request fails.
    }

    setUser(null);
    setError("");
    setPage("welcome");
  }

  if (page === "admin-dashboard") {
    return <Dashboard onLogout={handleLogout} />;
  }

  if (page === "customer-dashboard") {
    return (
      <CustomerDashboard
        name={user?.name}
        onLogout={handleLogout}
      />
    );
  }

  if (page === "farmer-dashboard") {
    return (
      <FarmerDashboard
        user={user}
        onLogout={handleLogout}
      />
    );
  }

  if (
    page === "admin-login" ||
    page === "customer-login" ||
    page === "farmer-login"
  ) {
    return (
      <div className="login-page">
        <LoginBranding />

        <div className="login-right">
          {page === "admin-login" ? (
            <LoginForm
              onLogin={handleLogin}
              error={error}
              onBack={() => {
                setError("");
                setPage("welcome");
              }}
            />
          ) : (
            <CustomerLogin
              role={page === "farmer-login" ? "farmer" : "customer"}
              onLogin={handleLogin}
              onRegister={handleRegister}
              error={error}
              onBack={() => {
                setError("");
                setPage("welcome");
              }}
            />
          )}
        </div>
      </div>
    );
  }

  return (
    <main className="welcome-page">
      <nav className="welcome-nav">
        <a className="brand-logo" href="#home">
          <span className="brand-mark">FD</span>
          <span>
            <strong>FarmDirect</strong>
            <small>FRESH FROM THE FARM</small>
          </span>
        </a>

        <span className="nav-note">A marketplace for local produce</span>
      </nav>

      <section className="welcome-hero" id="home">
        <div className="welcome-copy">
          <span className="welcome-eyebrow">
            GOOD FOOD · FAIR PRICES · LOCAL FARMERS
          </span>

          <h1>
            Fresh from the farm,
            <br />
            <em>straight to you.</em>
          </h1>

          <p>
            Discover seasonal produce, support local growers, and place
            orders directly through FarmDirect.
          </p>

          <div className="welcome-highlights">
            <span>Verified farmers</span>
            <span>Fresh listings</span>
            <span>Order tracking</span>
          </div>
        </div>

        <div className="role-panel">
          <div className="role-panel-heading">
            <span>WELCOME TO FARMDIRECT</span>
            <h2>Choose your portal</h2>
            <p>Select how you want to use the marketplace.</p>
          </div>

          <button
            className="role-card customer-role"
            onClick={() => {
              setError("");
              setPage("customer-login");
            }}
          >
            <span className="role-icon">SHOP</span>
            <span className="role-copy">
              <strong>Customer</strong>
              <small>Browse produce and manage your orders</small>
            </span>
            <span className="role-arrow">→</span>
          </button>

          <button
            className="role-card"
            onClick={() => {
              setError("");
              setPage("farmer-login");
            }}
          >
            <span className="role-icon">GROW</span>
            <span className="role-copy">
              <strong>Farmer</strong>
              <small>List products and view incoming orders</small>
            </span>
            <span className="role-arrow">→</span>
          </button>

          <button
            className="role-card admin-role"
            onClick={() => {
              setError("");
              setPage("admin-login");
            }}
          >
            <span className="role-icon">ADMIN</span>
            <span className="role-copy">
              <strong>Administrator</strong>
              <small>Manage accounts, products, and orders</small>
            </span>
            <span className="role-arrow">→</span>
          </button>

          <p className="role-panel-foot">
            Accounts and orders are saved in the FarmDirect database.
          </p>
        </div>
      </section>

      <footer className="welcome-footer">
        <span>FarmDirect</span>
        <span>Local produce, directly from growers.</span>
      </footer>
    </main>
  );
}

export default App;