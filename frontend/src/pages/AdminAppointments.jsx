import { useEffect, useState } from "react";
import { useAuth } from "../context/AuthContext";

const API_URL = import.meta.env.VITE_API_URL || "http://localhost:5000/api";

export default function AdminAppointments() {
  const { token } = useAuth();
  const [bookings, setBookings] = useState([]);
  const [message, setMessage] = useState("");

  async function loadBookings() {
    try {
      const response = await fetch(`${API_URL}/bookings/admin/all`, { headers: { Authorization: `Bearer ${token}` } });
      const data = await response.json();
      if (response.ok && Array.isArray(data)) {
        setBookings(data);
        setMessage("");
      } else {
        setMessage(data.message || "Could not load appointments");
      }
    } catch {
      setMessage("Could not load appointments");
    }
  }

  useEffect(() => {
    if (token) loadBookings();
  }, [token]);

  async function changeStatus(id, status) {
    try {
      const response = await fetch(`${API_URL}/bookings/admin/${id}/status`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json", Authorization: `Bearer ${token}` },
        body: JSON.stringify({ status })
      });
      const data = await response.json();
      if (!response.ok) setMessage(data.message);
      else loadBookings();
    } catch {
      setMessage("Could not update appointment");
    }
  }

  return (
    <div className="admin-content">
      <div className="admin-heading"><p className="eyebrow">KEEP EVERYTHING IN ORDER</p><h1>Manage Appointments</h1><p className="muted">Approve, reject or update customer bookings.</p></div>
      {message && <p className="error-message">{message}</p>}
      <section className="admin-table-card"><div className="table-scroll"><table>
        <thead><tr><th>Customer</th><th>Service</th><th>Date & Time</th><th>Status</th><th>Actions</th></tr></thead>
        <tbody>{bookings.map(item => <tr key={item._id}>
          <td><strong>{item.customer?.name || "Unknown customer"}</strong><small>{item.customer?.email || "—"}</small></td>
          <td>{item.service?.name || "Deleted service"}</td><td>{item.date}<small>{item.time}</small></td>
          <td><span className={`status status-${item.status.toLowerCase()}`}>{item.status}</span></td>
          <td className="action-cell">
            {item.status !== "Cancelled" ? (
              <>
                {item.status !== "Confirmed" && <button className="mini-action approve" onClick={() => changeStatus(item._id, "Confirmed")}>Approve</button>}
                {item.status !== "Rejected" && <button className="mini-action reject" onClick={() => changeStatus(item._id, "Rejected")}>Reject</button>}
              </>
            ) : (
              <span className="muted">Cancelled by customer</span>
            )}
          </td>
        </tr>)}
          {bookings.length === 0 && <tr><td colSpan="5">No appointments found.</td></tr>}</tbody>
      </table></div></section>
    </div>
  );
}
