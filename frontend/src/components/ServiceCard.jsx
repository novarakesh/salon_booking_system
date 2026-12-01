import { Link } from "react-router-dom";
import { Clock } from "lucide-react";

const fallbackImages = [
  "https://images.unsplash.com/photo-1562322140-8baeececf3df?w=700",
  "https://images.unsplash.com/photo-1522337360788-8b13dee7a37e?w=700",
  "https://images.unsplash.com/photo-1570172619644-dfd03ed5d881?w=700",
  "https://images.unsplash.com/photo-1604654894610-df63bc536371?w=700"
];

export default function ServiceCard({ service, index = 0 }) {
  return (
    <article className="service-card">
      <img src={service.image || fallbackImages[index % fallbackImages.length]} alt={service.name} />
      <div className="service-card-body">
        <h3>{service.name}</h3>
        <p className="muted">{service.description || "A little time just for you."}</p>
        <div className="service-meta"><strong>₹{service.price}</strong><span><Clock size={14}/> {service.duration} min</span></div>
        <Link className="gold-button card-button" to={`/book?service=${service._id}`}>Book Now</Link>
      </div>
    </article>
  );
}
