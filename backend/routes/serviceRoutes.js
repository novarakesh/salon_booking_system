const express = require("express");
const mongoose = require("mongoose");
const Service = require("../models/Service");
const { protect, adminOnly } = require("../middleware/auth");

const router = express.Router();

function buildServicePayload(body) {
  return {
    name: typeof body.name === "string" ? body.name.trim() : "",
    description: typeof body.description === "string" ? body.description.trim() : "",
    price: Number(body.price),
    duration: Number(body.duration),
    image: typeof body.image === "string" ? body.image.trim() : ""
  };
}

function validateServicePayload(payload) {
  if (!payload.name) return "Service name is required";
  if (!Number.isFinite(payload.price) || payload.price < 0) return "Valid price is required";
  if (!Number.isFinite(payload.duration) || payload.duration < 1) return "Valid duration (at least 1 min) is required";
  return "";
}

router.get("/", async (req, res) => {
  try {
    const services = await Service.find().sort({ createdAt: -1 });
    res.json(services);
  } catch (error) {
    res.status(500).json({ message: "Could not load services" });
  }
});

router.post("/", protect, adminOnly, async (req, res) => {
  try {
    const payload = buildServicePayload(req.body);
    const errorMessage = validateServicePayload(payload);
    if (errorMessage) {
      return res.status(400).json({ message: errorMessage });
    }
    const service = await Service.create(payload);
    res.status(201).json(service);
  } catch (error) {
    res.status(500).json({ message: "Could not add service" });
  }
});

router.put("/:id", protect, adminOnly, async (req, res) => {
  try {
    if (!mongoose.Types.ObjectId.isValid(req.params.id)) {
      return res.status(400).json({ message: "Invalid service ID" });
    }
    const payload = buildServicePayload(req.body);
    const errorMessage = validateServicePayload(payload);
    if (errorMessage) {
      return res.status(400).json({ message: errorMessage });
    }
    const service = await Service.findByIdAndUpdate(req.params.id, payload, { new: true, runValidators: true });
    if (!service) return res.status(404).json({ message: "Service not found" });
    res.json(service);
  } catch (error) {
    res.status(500).json({ message: "Could not update service" });
  }
});

router.delete("/:id", protect, adminOnly, async (req, res) => {
  try {
    if (!mongoose.Types.ObjectId.isValid(req.params.id)) {
      return res.status(400).json({ message: "Invalid service ID" });
    }
    const service = await Service.findByIdAndDelete(req.params.id);
    if (!service) return res.status(404).json({ message: "Service not found" });
    res.json({ message: "Service deleted" });
  } catch (error) {
    res.status(500).json({ message: "Could not delete service" });
  }
});

module.exports = router;
