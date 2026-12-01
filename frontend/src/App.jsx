import { Routes, Route } from "react-router-dom";
import Home from "./pages/Home";
import Services from "./pages/Services";
import Book from "./pages/Book";
import MyBookings from "./pages/MyBookings";
import Login from "./pages/Login";
import Signup from "./pages/Signup";
import AdminDashboard from "./pages/AdminDashboard";
import AdminAppointments from "./pages/AdminAppointments";
import AdminServices from "./pages/AdminServices";
import AdminCustomers from "./pages/AdminCustomers";
import NotFound from "./pages/NotFound";
import ProtectedRoute from "./components/ProtectedRoute";
import AdminLayout from "./components/AdminLayout";

export default function App() {
  return (
    <Routes>
      <Route path="/" element={<Home/>}/>
      <Route path="/services" element={<Services/>}/>
      <Route path="/book" element={<ProtectedRoute><Book/></ProtectedRoute>}/>
      <Route path="/my-bookings" element={<ProtectedRoute><MyBookings/></ProtectedRoute>}/>
      <Route path="/login" element={<Login/>}/>
      <Route path="/signup" element={<Signup/>}/>
      <Route path="/admin" element={<ProtectedRoute adminOnly><AdminLayout/></ProtectedRoute>}>
        <Route index element={<AdminDashboard/>}/>
        <Route path="appointments" element={<AdminAppointments/>}/>
        <Route path="services" element={<AdminServices/>}/>
        <Route path="customers" element={<AdminCustomers/>}/>
      </Route>
      <Route path="*" element={<NotFound/>}/>
    </Routes>
  );
}
