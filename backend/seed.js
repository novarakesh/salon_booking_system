const path = require("path");
const mongoose = require("mongoose");
const dotenv = require("dotenv");
const bcrypt = require("bcryptjs");
const Service = require("./models/Service");
const User = require("./models/User");
const Admin = require("./models/Admin");

dotenv.config({ path: path.join(__dirname, ".env") });

async function seedDatabase() {
  try {
    if (!process.env.MONGODB_URI) {
      throw new Error("MONGODB_URI is missing in backend/.env");
    }

    await mongoose.connect(process.env.MONGODB_URI);
    const dbName = mongoose.connection.name;

    const services = [
      { name: "Haircut", description: "A fresh look, made just for you.", price: 599, duration: 30, image: "https://images.unsplash.com/photo-1562322140-8baeececf3df?w=700" },
      { name: "Hair Styling", description: "Style your hair for every occasion.", price: 799, duration: 45, image: "https://images.unsplash.com/photo-1522337360788-8b13dee7a37e?w=700" },
      { name: "Facial", description: "A relaxing refresh for your skin.", price: 999, duration: 60, image: "https://images.unsplash.com/photo-1570172619644-dfd03ed5d881?w=700" },
      { name: "Manicure", description: "Simple care for beautiful nails.", price: 499, duration: 30, image: "https://images.unsplash.com/photo-1604654894610-df63bc536371?w=700" }
    ];

    const existing = await Service.find({ name: { $in: services.map(s => s.name) } }).select("name");
    const existingNames = new Set(existing.map(s => s.name));
    const missingServices = services.filter(s => !existingNames.has(s.name));

    if (missingServices.length > 0) {
      await Service.insertMany(missingServices);
      console.log(`Added ${missingServices.length} sample service(s) to "${dbName}.services"`);
    } else {
      console.log(`All sample services already exist in "${dbName}.services".`);
    }

    const adminEmail = (process.env.SEED_ADMIN_EMAIL || "admin@novasalon.com").trim().toLowerCase();
    const adminPassword = process.env.SEED_ADMIN_PASSWORD || "admin123";
    const existingAdmin = await Admin.findOne({ email: adminEmail });
    if (!existingAdmin) {
      const hashedPassword = await bcrypt.hash(adminPassword, 10);
      await Admin.create({
        name: "Admin",
        email: adminEmail,
        password: hashedPassword,
        role: "admin"
      });
      console.log(`Added default admin "${adminEmail}" to "${dbName}.admins"`);
    } else {
      console.log(`Default admin already exists in "${dbName}.admins".`);
    }

    const legacyAdmins = await User.find({ role: "admin" });
    for (const legacyAdmin of legacyAdmins) {
      const alreadyInAdmins = await Admin.findOne({ email: legacyAdmin.email });
      if (!alreadyInAdmins) {
        await Admin.create({
          name: legacyAdmin.name,
          email: legacyAdmin.email,
          password: legacyAdmin.password,
          role: "admin"
        });
        console.log(`Synced admin "${legacyAdmin.email}" to "${dbName}.admins"`);
      }
    }

    const customerEmail = (process.env.SEED_USER_EMAIL || "customer@novasalon.com").trim().toLowerCase();
    const customerPassword = process.env.SEED_USER_PASSWORD || "customer123";
    const existingCustomer = await User.findOne({ email: customerEmail });
    if (!existingCustomer) {
      const hashedPassword = await bcrypt.hash(customerPassword, 10);
      await User.create({
        name: "Demo Customer",
        email: customerEmail,
        password: hashedPassword,
        role: "customer"
      });
      console.log(`Added default customer "${customerEmail}" to "${dbName}.users"`);
    } else {
      console.log(`Default customer already exists in "${dbName}.users".`);
    }

    await mongoose.disconnect();
  } catch (error) {
    console.log("Could not seed database:", error.message);
    process.exit(1);
  }
}

seedDatabase();
