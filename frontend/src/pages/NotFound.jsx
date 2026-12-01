import { Link } from "react-router-dom";
import Navbar from "../components/Navbar";

export default function NotFound() {
  return <><Navbar/><main className="not-found"><span>✦</span><h1>404</h1><h2>Page Not Found</h2><p>The page you are looking for doesn't exist.</p><Link to="/" className="gold-button">Go Home</Link></main></>;
}
