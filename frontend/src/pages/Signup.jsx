import { useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import { Scissors } from "lucide-react";
import { useAuth } from "../context/AuthContext";

export default function Signup() {
  const [name, setName] = useState("");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [error, setError] = useState("");
  const { signup } = useAuth();
  const navigate = useNavigate();

  async function handleSubmit(event) {
    event.preventDefault();
    setError("");
    try {
      await signup(name, email, password);
      navigate("/");
    } catch (err) {
      setError(err.message);
    }
  }

  return (
    <main className="auth-page">
      <div className="auth-brand"><Scissors size={48}/><h1>Nova Salon</h1><p>Beauty Beyond Imagination</p></div>
      <div className="auth-form-side">
        <Link to="/" className="back-home">← Back to home</Link>
        <form className="auth-form" onSubmit={handleSubmit}>
          <p className="eyebrow">JOIN NOVA SALON</p><h2>Create Account</h2><p className="muted">Your time for self-care starts here.</p>
          <label>Full Name<input value={name} onChange={e => setName(e.target.value)} placeholder="Enter your name" required/></label>
          <label>Email Address<input type="email" value={email} onChange={e => setEmail(e.target.value)} placeholder="Enter your email" required/></label>
          <label>Password<input type="password" minLength="6" value={password} onChange={e => setPassword(e.target.value)} placeholder="At least 6 characters" required/></label>
          {error && <p className="error-message">{error}</p>}
          <button className="gold-button full-button">Sign Up</button>
          <p className="auth-switch">Already have an account? <Link to="/login">Login</Link></p>
        </form>
      </div>
    </main>
  );
}
