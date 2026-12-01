import { useEffect, useState } from "react";
import { useNavigate, useSearchParams } from "react-router-dom";
import Navbar from "../components/Navbar";
import { useAuth } from "../context/AuthContext";
import { CalendarDays, Clock } from "lucide-react";

const API_URL = import.meta.env.VITE_API_URL || "http://localhost:5000/api";
const timeSlots = ["09:00 AM", "10:00 AM", "11:00 AM", "12:00 PM", "01:00 PM", "02:00 PM", "03:00 PM", "04:00 PM"];

export default function Book() {
  const [searchParams] = useSearchParams();
  const [services, setServices] = useState([]);
  const [serviceId, setServiceId] = useState(searchParams.get("service") || "");
  const [date, setDate] = useState("");
  const [time, setTime] = useState("10:00 AM");
  const [bookedSlots, setBookedSlots] = useState([]);
  const [message, setMessage] = useState("");
  const [loading, setLoading] = useState(false);
  const { token, user } = useAuth();
  const navigate = useNavigate();

  useEffect(() => {
    fetch(`${API_URL}/services`)
      .then(async (res) => {
        const data = await res.json();
        if (res.ok && Array.isArray(data)) setServices(data);
        else setServices([]);
      })
      .catch(() => setServices([]));
  }, []);

  useEffect(() => {
    if (!date || !token) {
      setBookedSlots([]);
      return;
    }
    fetch(`${API_URL}/bookings/booked-slots?date=${encodeURIComponent(date)}`, {
      headers: { Authorization: `Bearer ${token}` }
    })
      .then(async (res) => {
        const data = await res.json();
        if (res.ok && Array.isArray(data)) {
          setBookedSlots(data);
          if (data.includes(time)) {
            const firstFree = timeSlots.find(slot => !data.includes(slot));
            setTime(firstFree || "");
          }
        }
      })
      .catch(() => setBookedSlots([]));
  }, [date, token]);

  async function submitBooking(event) {
    event.preventDefault();
    if (!user) return navigate("/login");
    if (!time) return setMessage("No available time slots left on this date");
    setLoading(true);
    setMessage("");
    try {
      const response = await fetch(`${API_URL}/bookings`, {
        method: "POST",
        headers: { "Content-Type": "application/json", Authorization: `Bearer ${token}` },
        body: JSON.stringify({ serviceId, date, time })
      });
      const data = await response.json();
      if (!response.ok) throw new Error(data.message);
      navigate("/my-bookings");
    } catch (error) {
      setMessage(error.message);
    } finally {
      setLoading(false);
    }
  }

  return (
    <>
      <Navbar />
      <main className="booking-page">
        <div className="booking-image"><div><p className="eyebrow">YOUR MOMENT OF CARE</p><h2>Make time<br/>for yourself.</h2></div></div>
        <div className="booking-panel">
          <p className="eyebrow">WE LOOK FORWARD TO SEEING YOU</p>
          <h1>Book Appointment</h1>
          <p className="muted">Choose your preferred service and time.</p>
          <form onSubmit={submitBooking} className="booking-form">
            <label>Select Service
              <select value={serviceId} onChange={e => setServiceId(e.target.value)} required>
                <option value="">Choose a service</option>
                {services.map(service => <option key={service._id} value={service._id}>{service.name} – ₹{service.price}</option>)}
              </select>
            </label>
            <label><span className="label-with-icon"><CalendarDays size={15}/> Select Date</span>
              <input type="date" min={new Date().toLocaleDateString("en-CA")} value={date} onChange={e => setDate(e.target.value)} required/>
            </label>
            <div>
              <span className="label-with-icon"><Clock size={15}/> Select Time Slot</span>
              <div className="time-grid">
                {timeSlots.map(slot => {
                  const isBooked = bookedSlots.includes(slot);
                  return (
                    <button
                      type="button"
                      key={slot}
                      disabled={isBooked}
                      onClick={() => setTime(slot)}
                      className={time === slot ? "time-slot selected" : "time-slot"}
                      title={isBooked ? "Already booked" : slot}
                    >
                      {slot}
                    </button>
                  );
                })}
              </div>
            </div>
            {message && <p className="error-message">{message}</p>}
            <button className="gold-button full-button" disabled={loading}>{loading ? "Booking..." : "Confirm Booking"}</button>
          </form>
          <p className="tiny-note">You can view your appointment details in My Bookings.</p>
        </div>
      </main>
    </>
  );
}
