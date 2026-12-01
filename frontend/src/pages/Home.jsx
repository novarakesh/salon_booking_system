import { useEffect } from "react";
import { Link, useLocation } from "react-router-dom";
import { ArrowRight, Sparkles, Flower2, Scissors, Heart } from "lucide-react";
import Navbar from "../components/Navbar";

export default function Home() {
  const { hash } = useLocation();

  useEffect(() => {
    if (hash === "#about") {
      document.getElementById("about")?.scrollIntoView({ behavior: "smooth" });
    }
  }, [hash]);

  return (
    <div className="home-shell">
      <Navbar />
      <main>
        <section className="hero">
          <div className="hero-copy">
            <p className="eyebrow">WELCOME TO NOVA SALON</p>
            <h1>Look Beautiful.<br /><em>Feel Confident.</em></h1>
            <p>Premium salon services for your beauty and wellness. Take a moment for yourself and leave feeling your best.</p>
            <div className="hero-actions">
              <Link to="/book" className="gold-button hero-button">Book Appointment <ArrowRight size={17} /></Link>
              <Link to="/services" className="outline-button">Explore Services</Link>
            </div>
          </div>
          <div className="hero-photo">
            <img src="https://images.unsplash.com/photo-1524504388940-b1c1722653e1?w=1200" alt="Salon beauty portrait" />
          </div>
        </section>

        <section className="category-strip">
          <div><Scissors /><span>Haircuts</span></div>
          <div><Flower2 /><span>Facials</span></div>
          <div><Sparkles /><span>Hair Styling</span></div>
          <div><Heart /><span>Nail Care</span></div>
        </section>

        <section className="section-block" id="about">
          <p className="eyebrow center">A LITTLE TIME FOR YOU</p>
          <h2 className="section-title">Beauty Beyond Imagination</h2>
          <p className="section-intro">At Nova Salon, every visit is a chance to relax, refresh and feel confident. Our team is here to make your salon experience simple and special.</p>
          <div className="about-highlight">
            <div><strong>01</strong><h3>Thoughtful care</h3><p>Services planned around your needs.</p></div>
            <div><strong>02</strong><h3>Skilled hands</h3><p>Careful attention to every detail.</p></div>
            <div><strong>03</strong><h3>Easy booking</h3><p>Choose a service and time in minutes.</p></div>
          </div>
        </section>
      </main>
      <footer className="footer"><span>✦ Nova Salon</span><span>Beauty Beyond Imagination</span><span>© 2026 Nova Salon</span></footer>
    </div>
  );
}
