import { useEffect, useState } from "react";
import { useAuth } from "../context/AuthContext";

const API_URL = import.meta.env.VITE_API_URL || "http://localhost:5000/api";
const emptyForm = { name: "", description: "", price: "", duration: "", image: "" };

export default function AdminServices() {
  const { token } = useAuth();
  const [services, setServices] = useState([]);
  const [form, setForm] = useState(emptyForm);
  const [editingId, setEditingId] = useState("");
  const [message, setMessage] = useState("");

  async function loadServices() {
    const response = await fetch(`${API_URL}/services`);
    const data = await response.json();
    setServices(Array.isArray(data) ? data : []);
  }

  useEffect(() => { loadServices(); }, []);

  function updateField(event) {
    setForm({ ...form, [event.target.name]: event.target.value });
  }

  async function saveService(event) {
    event.preventDefault();
    const url = editingId ? `${API_URL}/services/${editingId}` : `${API_URL}/services`;
    const response = await fetch(url, {
      method: editingId ? "PUT" : "POST",
      headers: { "Content-Type": "application/json", Authorization: `Bearer ${token}` },
      body: JSON.stringify({ ...form, price: Number(form.price), duration: Number(form.duration) })
    });
    const data = await response.json();
    if (!response.ok) return setMessage(data.message || "Could not save service");
    setForm(emptyForm);
    setEditingId("");
    setMessage("Service saved");
    loadServices();
  }

  function startEdit(service) {
    setEditingId(service._id);
    setForm({ name: service.name, description: service.description || "", price: service.price, duration: service.duration, image: service.image || "" });
    window.scrollTo({ top: 0, behavior: "smooth" });
  }

  async function deleteService(id) {
    if (!window.confirm("Delete this service?")) return;
    try {
      const response = await fetch(`${API_URL}/services/${id}`, { method: "DELETE", headers: { Authorization: `Bearer ${token}` } });
      const data = await response.json();
      if (!response.ok) return setMessage(data.message || "Could not delete service");
      if (editingId === id) {
        setEditingId("");
        setForm(emptyForm);
      }
      loadServices();
    } catch {
      setMessage("Could not delete service");
    }
  }

  return (
    <div className="admin-content">
      <div className="admin-heading"><p className="eyebrow">YOUR SALON MENU</p><h1>Manage Services</h1><p className="muted">Add, edit or remove salon services.</p></div>
      <form className="service-editor" onSubmit={saveService}>
        <h2>{editingId ? "Edit Service" : "Add New Service"}</h2>
        <div className="editor-grid">
          <label>Service Name<input name="name" value={form.name} onChange={updateField} required /></label>
          <label>Price (₹)<input name="price" type="number" min="0" value={form.price} onChange={updateField} required /></label>
          <label>Duration (minutes)<input name="duration" type="number" min="1" value={form.duration} onChange={updateField} required /></label>
          <label>Image URL<input name="image" value={form.image} onChange={updateField} placeholder="Optional image URL" /></label>
          <label className="wide-field">Description<input name="description" value={form.description} onChange={updateField} /></label>
        </div>
        {message && <p className="muted">{message}</p>}
        <div className="editor-actions"><button className="gold-button">{editingId ? "Update Service" : "+ Add Service"}</button>{editingId && <button type="button" className="outline-button" onClick={() => { setEditingId(""); setForm(emptyForm); }}>Cancel</button>}</div>
      </form>
      <div className="admin-service-list">{services.map(service => <article className="admin-service-row" key={service._id}>
        <div className="service-thumb">{service.image ? <img src={service.image} alt={service.name} /> : "✦"}</div><div className="service-row-info"><strong>{service.name}</strong><span>₹{service.price} · {service.duration} min</span></div>
        <button className="mini-action" onClick={() => startEdit(service)}>Edit</button><button className="mini-action reject" onClick={() => deleteService(service._id)}>Delete</button>
      </article>)}</div>
    </div>
  );
}
