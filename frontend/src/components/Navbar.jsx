import { Link, useNavigate } from "react-router-dom";
import { LogOut, Scissors } from "lucide-react";
import { useAuth } from "../context/AuthContext";

export default function Navbar() {
  const { user, logout } = useAuth();
  const navigate = useNavigate();

  function handleLogout() {
    logout();
    navigate("/");
  }

  return (
    <header className="navbar">
      <Link to="/" className="brand"><Scissors size={23} /> <span>Nova Salon</span></Link>
      <nav>
        <Link to="/">Home</Link>
        <Link to="/services">Services</Link>
        {user?.role === "admin" ? (
          <Link to="/admin">Admin</Link>
        ) : user ? (
          <Link to="/my-bookings">Bookings</Link>
        ) : null}
        <Link to="/#about">About</Link>
      </nav>
      <div className="nav-actions">
        {user ? (
          <>
            <span className="nav-name">{user.name?.split(" ")[0] || "Account"}</span>
            <button type="button" className="icon-button" onClick={handleLogout} title="Logout">
              <LogOut size={15} /> Logout
            </button>
          </>
        ) : (
          <Link className="gold-button small-button" to="/login">Login / Sign Up</Link>
        )}
      </div>
    </header>
  );
}
