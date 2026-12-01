import { useEffect, useState } from "react";
import { useAuth } from "../context/AuthContext";

const API_URL = import.meta.env.VITE_API_URL || "http://localhost:5000/api";

export default function AdminCustomers() {
  const { token } = useAuth();
  const [customers, setCustomers] = useState([]);

  useEffect(() => {
    fetch(`${API_URL}/bookings/admin/all`, { headers: { Authorization: `Bearer ${token}` } })
      .then(res => res.json())
      .then(data => {
        if (!Array.isArray(data)) return;
        const uniqueCustomers = [];
        data.forEach(item => {
          if (item.customer && !uniqueCustomers.some(person => person._id === item.customer._id)) {
            uniqueCustomers.push(item.customer);
          }
        });
        setCustomers(uniqueCustomers);
      }).catch(() => {});
  }, [token]);

  return (
    <div className="admin-content">
      <div className="admin-heading"><p className="eyebrow">PEOPLE WHO VISIT NOVA</p><h1>Customers</h1><p className="muted">Customers who have made an appointment.</p></div>
      <section className="admin-table-card"><div className="table-scroll"><table><thead><tr><th>Name</th><th>Email</th></tr></thead><tbody>
        {customers.map(person => <tr key={person._id}><td>{person.name}</td><td>{person.email}</td></tr>)}
        {customers.length === 0 && <tr><td colSpan="2">No customers to show yet.</td></tr>}
      </tbody></table></div></section>
    </div>
  );
}
