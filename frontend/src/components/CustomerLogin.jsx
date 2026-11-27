import { useState } from "react";

function CustomerLogin({ role = "customer", onLogin, onRegister, error, onBack }) {
  const [registering, setRegistering] = useState(false);
  const [showPassword, setShowPassword] = useState(false);
  const [name, setName] = useState("");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [address, setAddress] = useState("");
  const [phone, setPhone] = useState("");
  const [farmName, setFarmName] = useState("");
  const [location, setLocation] = useState("");

  function handleSubmit(event) {
    event.preventDefault();

    if (registering) {
      const details = {
        role,
        name,
        email,
        password,
        ...(role === "farmer"
          ? { farm_name: farmName, location }
          : { address, phone }),
      };

      onRegister(details);
      return;
    }

    onLogin(email, password);
  }

  const heading = registering
    ? role === "farmer"
      ? "Register your farm"
      : "Create a customer account"
    : role === "farmer"
      ? "Farmer sign in"
      : "Customer sign in";

  return (
    <div className="login-form-container">
      <div className="login-heading">
        <button type="button" className="back-link" onClick={onBack}>
          ← Back to portal selection
        </button>

        <span className="login-monogram">
          {role === "farmer" ? "FARM" : "FD"}
        </span>

        <h2>{heading}</h2>

        <p>
          {registering && role === "farmer"
            ? "Register your farm. An admin must approve it before customers can see your products."
            : registering
              ? "Create an account to shop from verified local farms."
              : role === "farmer"
                ? "Sign in to manage your products and orders."
                : "Sign in to browse produce and manage your orders."}
        </p>
      </div>

      <form onSubmit={handleSubmit}>
        {registering && (
          <div className="form-group">
            <label htmlFor="account-name">Your name</label>
            <input
              id="account-name"
              autoComplete="name"
              value={name}
              onChange={(event) => setName(event.target.value)}
              required
            />
          </div>
        )}

        {registering && role === "farmer" && (
          <>
            <div className="form-group">
              <label htmlFor="farm-name">Farm name</label>
              <input
                id="farm-name"
                value={farmName}
                onChange={(event) => setFarmName(event.target.value)}
                required
              />
            </div>

            <div className="form-group">
              <label htmlFor="farm-location">Farm location</label>
              <input
                id="farm-location"
                value={location}
                onChange={(event) => setLocation(event.target.value)}
                required
              />
            </div>
          </>
        )}

        <div className="form-group">
          <label htmlFor="account-email">Email address</label>
          <input
            id="account-email"
            type="email"
            autoComplete="email"
            value={email}
            onChange={(event) => setEmail(event.target.value)}
            required
          />
        </div>

        {registering && role === "customer" && (
          <>
            <div className="form-group">
              <label htmlFor="customer-address">Delivery address</label>
              <input
                id="customer-address"
                autoComplete="street-address"
                value={address}
                onChange={(event) => setAddress(event.target.value)}
                required
              />
            </div>

            <div className="form-group">
              <label htmlFor="customer-phone">Phone number</label>
              <input
                id="customer-phone"
                type="tel"
                autoComplete="tel"
                value={phone}
                onChange={(event) => setPhone(event.target.value)}
                required
              />
            </div>
          </>
        )}

        <div className="form-group">
          <label htmlFor="account-password">Password</label>
          <div className="password-wrapper">
            <input
              id="account-password"
              type={showPassword ? "text" : "password"}
              autoComplete={registering ? "new-password" : "current-password"}
              minLength={registering ? 8 : undefined}
              value={password}
              onChange={(event) => setPassword(event.target.value)}
              required
            />

            <button
              type="button"
              className="show-password"
              onClick={() => setShowPassword(!showPassword)}
            >
              {showPassword ? "Hide" : "Show"}
            </button>
          </div>
          {registering && <small>Use at least 8 characters.</small>}
        </div>

        {error && (
          <p className="error-message" role="alert">
            {error}
          </p>
        )}

        <button className="login-button" type="submit">
          {registering ? "Create account" : "Sign in"}
        </button>
      </form>

      <button
        type="button"
        className="account-switch"
        onClick={() => setRegistering(!registering)}
      >
        {registering
          ? "Already registered? Sign in"
          : role === "farmer"
            ? "New farmer? Register your farm"
            : "New customer? Create an account"}
      </button>
    </div>
  );
}

export default CustomerLogin;