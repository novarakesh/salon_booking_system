import { useEffect, useState } from "react";
import Navbar from "../components/Navbar";
import { useAuth } from "../context/AuthContext";
import { CalendarDays, Clock, Scissors } from "lucide-react";

const API_URL = import.meta.env.VITE_API_URL || "http://localhost:5000/api";

export default function MyBookings() {
  const { token } = useAuth();
  const [bookings, setBookings] = useState([]);
  const [loading, setLoading] = useState(true);
  const [message, setMessage] = useState("");

  async function loadBookings() {
    setLoading(true);
    try {
      const response = await fetch(`${API_URL}/bookings/mine`, {
        headers: { Authorization: `Bearer ${token}` }
      });
      const data = await response.json();
      if (response.ok && Array.isArray(data)) {
        setBookings(data);
        setMessage("");
      } else {
        setMessage(data.message || "Could not load bookings");
      }
    } catch {
      setMessage("Could not load bookings");
    } finally {
      setLoading(false);
    }
  }

  useEffect(() => {
    if (token) loadBookings();
  }, [token]);

  async function cancelBooking(id) {
    try {
      const response = await fetch(`${API_URL}/bookings/${id}/cancel`, {
        method: "PATCH",
        headers: { Authorization: `Bearer ${token}` }
      });
      const data = await response.json();
      if (!response.ok) return setMessage(data.message);
      loadBookings();
    } catch {
      setMessage("Could not cancel booking");
    }
  }

  return (
    <>
      <Navbar />
      <main className="page-wrap">
        <div className="page-heading left-heading"><p className="eyebrow">YOUR SALON VISITS</p><h1>My Bookings</h1><p>Track and manage your appointments.</p></div>
        {message && <p className="error-message">{message}</p>}
        {loading ? (
          <p className="center">Loading your bookings...</p>
        ) : bookings.length === 0 ? (
          <div className="empty-state"><CalendarDays size={34} /><h3>No appointments yet</h3><p>Your next little refresh is just a booking away.</p></div>
        ) : (
          <div className="booking-list">
            {bookings.map(booking => (
              <article className="booking-card" key={booking._id}>
                <div className="booking-card-icon"><Scissors size={28} /></div>
                <div className="booking-card-info">
                  <h3>{booking.service?.name || "Salon service"}</h3>
                  <p><CalendarDays size={15} /> {booking.date}</p>
                  <p><Clock size={15} /> {booking.time}</p>
                  <strong>₹{booking.service?.price ?? "—"}</strong>
                </div>
                <div className="booking-card-actions">
                  <span className={`status status-${booking.status.toLowerCase()}`}>{booking.status}</span>
                  {["Pending", "Confirmed"].includes(booking.status) && <button className="outline-button cancel-button" onClick={() => cancelBooking(booking._id)}>Cancel</button>}
                </div>
              </article>
            ))}
          </div>
        )}
      </main>
    </>
  );
}
