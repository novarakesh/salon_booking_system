const express = require("express");
const mongoose = require("mongoose");
const Booking = require("../models/Booking");
const Service = require("../models/Service");
const User = require("../models/User");
const { protect, adminOnly } = require("../middleware/auth");

const router = express.Router();

function isValidDateString(dateStr) {
  return typeof dateStr === "string" && /^\d{4}-\d{2}-\d{2}$/.test(dateStr);
}

function getLocalTodayString() {
  return new Date().toLocaleDateString("en-CA");
}

router.get("/booked-slots", protect, async (req, res) => {
  try {
    const { date } = req.query;
    if (!isValidDateString(date)) {
      return res.status(400).json({ message: "Valid date (YYYY-MM-DD) is required" });
    }
    const bookings = await Booking.find({
      date,
      status: { $in: ["Pending", "Confirmed"] }
    }).select("time");
    res.json(bookings.map(b => b.time));
  } catch (error) {
    res.status(500).json({ message: "Could not load booked slots" });
  }
});

router.post("/", protect, async (req, res) => {
  try {
    const { serviceId, date, time } = req.body;
    if (!serviceId || !date || !time) {
      return res.status(400).json({ message: "Choose a service, date and time" });
    }
    if (!mongoose.Types.ObjectId.isValid(serviceId)) {
      return res.status(400).json({ message: "Invalid service selected" });
    }
    if (!isValidDateString(date) || date < getLocalTodayString()) {
      return res.status(400).json({ message: "Please choose today or a future date" });
    }

    const service = await Service.findById(serviceId);
    if (!service) return res.status(404).json({ message: "Service not found" });

    const existingBooking = await Booking.findOne({
      date,
      time,
      status: { $in: ["Pending", "Confirmed"] }
    });

    if (existingBooking) {
      return res.status(400).json({ message: "This time slot is already booked" });
    }

    const booking = await Booking.create({
      customer: req.user.id,
      service: serviceId,
      date,
      time
    });

    const fullBooking = await Booking.findById(booking._id).populate("service", "name price duration");
    res.status(201).json(fullBooking);
  } catch (error) {
    res.status(500).json({ message: "Could not create booking" });
  }
});

router.get("/mine", protect, async (req, res) => {
  try {
    const bookings = await Booking.find({ customer: req.user.id })
      .populate("service", "name price duration")
      .sort({ date: 1, time: 1 });
    res.json(bookings);
  } catch (error) {
    res.status(500).json({ message: "Could not load your bookings" });
  }
});

router.patch("/:id/cancel", protect, async (req, res) => {
  try {
    if (!mongoose.Types.ObjectId.isValid(req.params.id)) {
      return res.status(400).json({ message: "Invalid booking ID" });
    }
    const booking = await Booking.findOne({ _id: req.params.id, customer: req.user.id });
    if (!booking) return res.status(404).json({ message: "Booking not found" });
    if (!["Pending", "Confirmed"].includes(booking.status)) {
      return res.status(400).json({ message: `Cannot cancel a ${booking.status.toLowerCase()} booking` });
    }
    booking.status = "Cancelled";
    await booking.save();
    res.json({ message: "Booking cancelled" });
  } catch (error) {
    res.status(500).json({ message: "Could not cancel booking" });
  }
});

router.get("/admin/all", protect, adminOnly, async (req, res) => {
  try {
    const bookings = await Booking.find()
      .populate("customer", "name email")
      .populate("service", "name price")
      .sort({ createdAt: -1 });
    res.json(bookings);
  } catch (error) {
    res.status(500).json({ message: "Could not load appointments" });
  }
});

router.patch("/admin/:id/status", protect, adminOnly, async (req, res) => {
  try {
    if (!mongoose.Types.ObjectId.isValid(req.params.id)) {
      return res.status(400).json({ message: "Invalid booking ID" });
    }
    const { status } = req.body;
    const allowed = ["Pending", "Confirmed", "Rejected", "Cancelled"];
    if (!allowed.includes(status)) {
      return res.status(400).json({ message: "Invalid appointment status" });
    }

    const existing = await Booking.findById(req.params.id);
    if (!existing) return res.status(404).json({ message: "Booking not found" });

    if (existing.status === "Cancelled" && status !== "Cancelled") {
      return res.status(400).json({ message: "Cannot change status of a customer-cancelled booking" });
    }

    if (["Pending", "Confirmed"].includes(status)) {
      const conflict = await Booking.findOne({
        _id: { $ne: existing._id },
        date: existing.date,
        time: existing.time,
        status: { $in: ["Pending", "Confirmed"] }
      });
      if (conflict) {
        return res.status(400).json({ message: "Another active booking already exists for this date and time" });
      }
    }

    existing.status = status;
    await existing.save();

    const booking = await Booking.findById(existing._id)
      .populate("customer", "name email")
      .populate("service", "name price");
    res.json(booking);
  } catch (error) {
    res.status(500).json({ message: "Could not update appointment" });
  }
});

router.get("/admin/stats", protect, adminOnly, async (req, res) => {
  try {
    const totalBookings = await Booking.countDocuments();
    const totalCustomers = await User.countDocuments({ role: "customer" });
    const pendingBookings = await Booking.countDocuments({ status: "Pending" });
    res.json({ totalBookings, totalCustomers, pendingBookings });
  } catch (error) {
    res.status(500).json({ message: "Could not load dashboard stats" });
  }
});

module.exports = router;
