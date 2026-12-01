import { useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import { Scissors } from "lucide-react";
import { useAuth } from "../context/AuthContext";

const demoAccounts = [
  { label: "Admin", email: "admin@novasalon.com", password: "admin123" },
  { label: "Customer", email: "customer@novasalon.com", password: "customer123" }
];

export default function Login() {
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(false);
  const { login } = useAuth();
  const navigate = useNavigate();

  async function handleSubmit(event) {
    event.preventDefault();
    setError("");
    setLoading(true);
    try {
      const user = await login(email, password);
      navigate(user.role === "admin" ? "/admin" : "/");
    } catch (err) {
      setError(err.message);
    } finally {
      setLoading(false);
    }
  }

  function fillDemoAccount(account) {
    setEmail(account.email);
    setPassword(account.password);
    setError("");
  }

  return (
    <main className="auth-page">
      <div className="auth-brand"><Scissors size={48} /><h1>Nova Salon</h1><p>Beauty Beyond Imagination</p></div>
      <div className="auth-form-side">
        <Link to="/" className="back-home">← Back to home</Link>
        <form className="auth-form" onSubmit={handleSubmit}>
          <p className="eyebrow">WELCOME BACK</p><h2>Login</h2><p className="muted">Please log in to continue.</p>
          <label>Email Address<input type="email" placeholder="Enter your email" value={email} onChange={e => setEmail(e.target.value)} required /></label>
          <label>Password<input type="password" placeholder="Enter your password" value={password} onChange={e => setPassword(e.target.value)} required /></label>
          {error && <p className="error-message">{error}</p>}
          <button className="gold-button full-button" disabled={loading}>{loading ? "Logging in..." : "Login"}</button>
          <div className="demo-accounts">
            <p className="demo-title">Demo Accounts</p>
            {demoAccounts.map(account => (
              <div className="demo-row" key={account.label}>
                <div>
                  <strong>{account.label}</strong>
                  <span>{account.email} · {account.password}</span>
                </div>
                <button type="button" className="mini-action" onClick={() => fillDemoAccount(account)}>Use</button>
              </div>
            ))}
          </div>
          <p className="auth-switch">Don't have an account? <Link to="/signup">Sign Up</Link></p>
        </form>
      </div>
    </main>
  );
}
