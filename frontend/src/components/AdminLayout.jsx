import { NavLink, Outlet } from "react-router-dom";
import { LayoutDashboard, CalendarDays, Scissors, Users, LogOut } from "lucide-react";
import { useAuth } from "../context/AuthContext";
import { useNavigate, Link } from "react-router-dom";

export default function AdminLayout() {
  const { user, logout } = useAuth();
  const navigate = useNavigate();

  function signOut() {
    logout();
    navigate("/");
  }

  return (
    <div className="admin-shell">
      <aside className="admin-sidebar">
        <Link to="/" className="brand sidebar-brand"><Scissors size={22} /> Nova Salon</Link>
        <p className="sidebar-label">MENU</p>
        <NavLink end to="/admin"><LayoutDashboard size={17}/> Dashboard</NavLink>
        <NavLink to="/admin/appointments"><CalendarDays size={17}/> Appointments</NavLink>
        <NavLink to="/admin/services"><Scissors size={17}/> Services</NavLink>
        <NavLink to="/admin/customers"><Users size={17}/> Customers</NavLink>
        <button className="sidebar-logout" onClick={signOut}><LogOut size={17}/> Logout</button>
      </aside>
      <main className="admin-main">
        <div className="admin-topbar"><span>Admin Panel</span><span className="admin-user">{user?.name || "Admin"}</span></div>
        <Outlet />
      </main>
    </div>
  );
}
