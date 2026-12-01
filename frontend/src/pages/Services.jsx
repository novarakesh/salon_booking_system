import { useEffect, useState } from "react";
import Navbar from "../components/Navbar";
import ServiceCard from "../components/ServiceCard";

const API_URL = import.meta.env.VITE_API_URL || "http://localhost:5000/api";

export default function Services() {
  const [services, setServices] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  useEffect(() => {
    fetch(`${API_URL}/services`)
      .then(async (res) => {
        const data = await res.json();
        if (!res.ok || !Array.isArray(data)) {
          throw new Error(data?.message || "Could not load services");
        }
        setServices(data);
      })
      .catch((err) => {
        setServices([]);
        setError(err.message || "Could not load services");
      })
      .finally(() => setLoading(false));
  }, []);

  return (
    <>
      <Navbar />
      <main className="page-wrap">
        <div className="page-heading">
          <p className="eyebrow">OUR SIGNATURE TREATMENTS</p>
          <h1>Our Services</h1>
          <p>Pamper yourself with our premium salon services.</p>
          <div className="gold-divider">✦</div>
        </div>
        {error && <p className="error-message center">{error}</p>}
        {loading ? <p className="center">Loading services...</p> : services.length === 0 ? (
          <div className="empty-state"><h3>Services are being prepared</h3><p>Please check back soon.</p></div>
        ) : (
          <div className="service-grid">
            {services.map((service, index) => <ServiceCard key={service._id} service={service} index={index} />)}
          </div>
        )}
      </main>
      <footer className="footer"><span>✦ Nova Salon</span><span>Beauty Beyond Imagination</span></footer>
    </>
  );
}
