const express = require("express");
const bcrypt = require("bcryptjs");
const jwt = require("jsonwebtoken");
const User = require("../models/User");
const Admin = require("../models/Admin");
const { protect } = require("../middleware/auth");

const router = express.Router();

router.post("/signup", async (req, res) => {
  try {
    const name = typeof req.body.name === "string" ? req.body.name.trim() : "";
    const email = typeof req.body.email === "string" ? req.body.email.trim().toLowerCase() : "";
    const password = typeof req.body.password === "string" ? req.body.password : "";

    if (!name || !email || !password) {
      return res.status(400).json({ message: "Please fill in all fields" });
    }
    if (password.length < 6) {
      return res.status(400).json({ message: "Password must have at least 6 characters" });
    }

    const [oldUser, oldAdmin] = await Promise.all([
      User.findOne({ email }),
      Admin.findOne({ email })
    ]);
    if (oldUser || oldAdmin) {
      return res.status(400).json({ message: "Email is already registered" });
    }

    const hashedPassword = await bcrypt.hash(password, 10);
    const user = await User.create({ name, email, password: hashedPassword });

    res.status(201).json({
      message: "Account created successfully",
      token: makeToken(user),
      user: { id: user._id, name: user.name, email: user.email, role: user.role }
    });
  } catch (error) {
    res.status(500).json({ message: "Could not create account" });
  }
});

router.post("/login", async (req, res) => {
  try {
    const email = typeof req.body.email === "string" ? req.body.email.trim().toLowerCase() : "";
    const password = typeof req.body.password === "string" ? req.body.password : "";

    if (!email || !password) {
      return res.status(400).json({ message: "Please enter email and password" });
    }

    const account = (await Admin.findOne({ email })) || (await User.findOne({ email }));
    if (!account) return res.status(400).json({ message: "Email or password is incorrect" });

    const passwordMatch = await bcrypt.compare(password, account.password);
    if (!passwordMatch) {
      return res.status(400).json({ message: "Email or password is incorrect" });
    }

    const role = account.role || "customer";
    res.json({
      message: "Login successful",
      token: makeToken({ _id: account._id, role }),
      user: { id: account._id, name: account.name, email: account.email, role }
    });
  } catch (error) {
    res.status(500).json({ message: "Could not log in" });
  }
});

router.get("/me", protect, async (req, res) => {
  try {
    const account =
      (await Admin.findById(req.user.id).select("-password")) ||
      (await User.findById(req.user.id).select("-password"));
    if (!account) return res.status(404).json({ message: "User not found" });
    res.json({ id: account._id, name: account.name, email: account.email, role: account.role });
  } catch (error) {
    res.status(500).json({ message: "Could not load user profile" });
  }
});

function makeToken(user) {
  return jwt.sign(
    { id: user._id, role: user.role },
    process.env.JWT_SECRET,
    { expiresIn: "7d" }
  );
}

module.exports = router;
