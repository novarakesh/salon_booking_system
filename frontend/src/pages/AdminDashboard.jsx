import { useEffect, useState } from "react";
import { CalendarDays, Users, Clock } from "lucide-react";
import { useAuth } from "../context/AuthContext";

const API_URL = import.meta.env.VITE_API_URL || "http://localhost:5000/api";

export default function AdminDashboard() {
  const { token } = useAuth();
  const [stats, setStats] = useState({ totalBookings: 0, totalCustomers: 0, pendingBookings: 0 });
  const [bookings, setBookings] = useState([]);
  const [error, setError] = useState("");

  useEffect(() => {
    if (!token) return;
    const headers = { Authorization: `Bearer ${token}` };

    Promise.all([
      fetch(`${API_URL}/bookings/admin/stats`, { headers }).then(async (res) => {
        const data = await res.json();
        if (!res.ok) throw new Error(data.message || "Could not load dashboard stats");
        return data;
      }),
      fetch(`${API_URL}/bookings/admin/all`, { headers }).then(async (res) => {
        const data = await res.json();
        if (!res.ok) throw new Error(data.message || "Could not load appointments");
        return data;
      })
    ])
      .then(([statsData, bookingsData]) => {
        setStats(statsData);
        setBookings(Array.isArray(bookingsData) ? bookingsData.slice(0, 5) : []);
        setError("");
      })
      .catch((err) => setError(err.message || "Could not load dashboard"));
  }, [token]);

  return (
    <div className="admin-content">
      <div className="admin-heading"><p className="eyebrow">YOUR SALON AT A GLANCE</p><h1>Dashboard</h1><p className="muted">Overview of your salon activity.</p></div>
      {error && <p className="error-message">{error}</p>}
      <div className="stats-grid">
        <div className="stat-card"><CalendarDays/><span>Total Bookings</span><strong>{stats.totalBookings}</strong></div>
        <div className="stat-card"><Users/><span>Total Customers</span><strong>{stats.totalCustomers}</strong></div>
        <div className="stat-card"><Clock/><span>Pending Appointments</span><strong>{stats.pendingBookings}</strong></div>
      </div>
      <section className="admin-table-card">
        <div className="table-heading"><h2>Recent Appointments</h2><span>Latest 5</span></div>
        <div className="table-scroll"><table><thead><tr><th>Customer</th><th>Service</th><th>Date</th><th>Time</th><th>Status</th></tr></thead>
          <tbody>{bookings.map(item => <tr key={item._id}><td>{item.customer?.name || "Unknown customer"}</td><td>{item.service?.name || "Deleted service"}</td><td>{item.date}</td><td>{item.time}</td><td><span className={`status status-${item.status.toLowerCase()}`}>{item.status}</span></td></tr>)}
          {bookings.length === 0 && <tr><td colSpan="5">No appointments yet.</td></tr>}</tbody></table></div>
      </section>
    </div>
  );
}
