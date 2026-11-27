import { useState } from "react";

function LoginForm({ onLogin, error, onBack }) {
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [showPassword, setShowPassword] = useState(false);

  function handleSubmit(event) {
    event.preventDefault();
    onLogin(email, password);
  }

  return (
    <div className="login-form-container">
      <div className="login-heading">
        <button type="button" className="back-link" onClick={onBack}>
          ← Back to portal selection
        </button>

        <span className="login-monogram">ADMIN</span>
        <h2>Admin sign in</h2>
        <p>Use your administrator account to manage FarmDirect.</p>
      </div>

      <form onSubmit={handleSubmit}>
        <div className="form-group">
          <label htmlFor="admin-email">Email address</label>
          <input
            id="admin-email"
            type="email"
            autoComplete="username"
            value={email}
            onChange={(event) => setEmail(event.target.value)}
            required
          />
        </div>

        <div className="form-group">
          <label htmlFor="admin-password">Password</label>

          <div className="password-wrapper">
            <input
              id="admin-password"
              type={showPassword ? "text" : "password"}
              autoComplete="current-password"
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
        </div>

        {error && (
          <p className="error-message" role="alert">
            {error}
          </p>
        )}

        <button className="login-button" type="submit">
          Sign in to admin dashboard
        </button>
      </form>

      <p className="login-footer">Authorized administrator access only.</p>
    </div>
  );
}

export default LoginForm;