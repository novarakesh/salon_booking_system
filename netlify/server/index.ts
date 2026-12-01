import crypto from "node:crypto";
import express, { type NextFunction, type Request, type Response } from "express";
import bcrypt from "bcryptjs";
import jwt from "jsonwebtoken";
import { and, count, desc, eq, inArray, ne, asc } from "drizzle-orm";
import { db } from "../../db/index.ts";
import { appSettings, bookings, services, users } from "../../db/schema.ts";

type AuthUser = { id: number; role: string };
type AuthedRequest = Request & { user?: AuthUser };

const ACTIVE_STATUSES = ["Pending", "Confirmed"];
const ALL_STATUSES = ["Pending", "Confirmed", "Rejected", "Cancelled"];

// ---------- JWT secret ----------
// Uses JWT_SECRET if it is configured; otherwise a random secret is generated once
// and stored in the database so every server instance signs tokens the same way.
let cachedSecret: string | null = process.env.JWT_SECRET || null;

async function getJwtSecret(): Promise<string> {
  if (cachedSecret) return cachedSecret;
  await db
    .insert(appSettings)
    .values({ key: "jwt_secret", value: crypto.randomBytes(48).toString("hex") })
    .onConflictDoNothing();
  const [row] = await db.select().from(appSettings).where(eq(appSettings.key, "jwt_secret"));
  cachedSecret = row.value;
  return cachedSecret;
}

async function makeToken(user: { id: number; role: string }) {
  return jwt.sign({ id: user.id, role: user.role }, await getJwtSecret(), { expiresIn: "7d" });
}

// ---------- helpers ----------
const str = (v: unknown) => (typeof v === "string" ? v.trim() : "");
const toId = (v: unknown) => {
  const n = Number(v);
  return Number.isInteger(n) && n > 0 ? n : null;
};
const isValidDateString = (d: unknown): d is string =>
  typeof d === "string" && /^\d{4}-\d{2}-\d{2}$/.test(d);
const getLocalTodayString = () => new Date().toLocaleDateString("en-CA");

function publicUser(u: { id: number; name: string; email: string; role: string }) {
  return { id: u.id, _id: u.id, name: u.name, email: u.email, role: u.role };
}

function serviceDto(s: typeof services.$inferSelect) {
  return { ...s, _id: s.id };
}

const asyncRoute =
  (fn: (req: AuthedRequest, res: Response) => Promise<unknown>, failMessage: string) =>
  async (req: AuthedRequest, res: Response) => {
    try {
      await fn(req, res);
    } catch (error) {
      console.error(failMessage, error);
      if (!res.headersSent) res.status(500).json({ message: failMessage });
    }
  };

async function protect(req: AuthedRequest, res: Response, next: NextFunction) {
  const token = req.headers.authorization?.split(" ")[1];
  if (!token) return res.status(401).json({ message: "Please log in first" });
  try {
    const decoded = jwt.verify(token, await getJwtSecret()) as AuthUser;
    req.user = { id: Number(decoded.id), role: decoded.role };
    next();
  } catch {
    return res.status(401).json({ message: "Invalid or expired token" });
  }
}

function adminOnly(req: AuthedRequest, res: Response, next: NextFunction) {
  if (req.user?.role === "admin") return next();
  return res.status(403).json({ message: "Admin access only" });
}

// Bookings joined with their customer and service, shaped like the original API.
async function loadBookings(where?: ReturnType<typeof eq>, order: "newest" | "schedule" = "newest") {
  const rows = await db
    .select({
      booking: bookings,
      customer: { id: users.id, name: users.name, email: users.email },
      service: { id: services.id, name: services.name, price: services.price, duration: services.duration },
    })
    .from(bookings)
    .leftJoin(users, eq(bookings.customerId, users.id))
    .leftJoin(services, eq(bookings.serviceId, services.id))
    .where(where)
    .orderBy(
      ...(order === "newest"
        ? [desc(bookings.createdAt)]
        : [asc(bookings.date), asc(bookings.time)])
    );

  return rows.map(({ booking, customer, service }) => ({
    _id: booking.id,
    date: booking.date,
    time: booking.time,
    status: booking.status,
    createdAt: booking.createdAt,
    customer: customer?.id ? { _id: customer.id, name: customer.name, email: customer.email } : null,
    service: service?.id
      ? { _id: service.id, name: service.name, price: service.price, duration: service.duration }
      : null,
  }));
}

// ---------- app ----------
const app = express();
app.use(express.json());

app.get("/api/health", (_req, res) => {
  res.json({ message: "Nova Salon API is running" });
});

// Auth
app.post(
  "/api/auth/signup",
  asyncRoute(async (req, res) => {
    const name = str(req.body?.name);
    const email = str(req.body?.email).toLowerCase();
    const password = typeof req.body?.password === "string" ? req.body.password : "";

    if (!name || !email || !password) return res.status(400).json({ message: "Please fill in all fields" });
    if (password.length < 6) return res.status(400).json({ message: "Password must have at least 6 characters" });

    const [existing] = await db.select({ id: users.id }).from(users).where(eq(users.email, email));
    if (existing) return res.status(400).json({ message: "Email is already registered" });

    // The very first account becomes the salon admin so the dashboard is usable right away.
    const [{ value: adminCount }] = await db.select({ value: count() }).from(users).where(eq(users.role, "admin"));
    const role = adminCount === 0 ? "admin" : "customer";

    const hashedPassword = await bcrypt.hash(password, 10);
    const [user] = await db.insert(users).values({ name, email, password: hashedPassword, role }).returning();

    res.status(201).json({
      message: "Account created successfully",
      token: await makeToken(user),
      user: publicUser(user),
    });
  }, "Could not create account")
);

app.post(
  "/api/auth/login",
  asyncRoute(async (req, res) => {
    const email = str(req.body?.email).toLowerCase();
    const password = typeof req.body?.password === "string" ? req.body.password : "";
    if (!email || !password) return res.status(400).json({ message: "Please enter email and password" });

    const [account] = await db.select().from(users).where(eq(users.email, email));
    if (!account || !(await bcrypt.compare(password, account.password))) {
      return res.status(400).json({ message: "Email or password is incorrect" });
    }

    res.json({ message: "Login successful", token: await makeToken(account), user: publicUser(account) });
  }, "Could not log in")
);

app.get(
  "/api/auth/me",
  protect,
  asyncRoute(async (req, res) => {
    const [account] = await db.select().from(users).where(eq(users.id, req.user!.id));
    if (!account) return res.status(404).json({ message: "User not found" });
    res.json(publicUser(account));
  }, "Could not load user profile")
);

// Services
function buildServicePayload(body: any) {
  return {
    name: str(body?.name),
    description: str(body?.description),
    price: Math.round(Number(body?.price)),
    duration: Math.round(Number(body?.duration)),
    image: str(body?.image),
  };
}

function validateServicePayload(p: ReturnType<typeof buildServicePayload>) {
  if (!p.name) return "Service name is required";
  if (!Number.isFinite(p.price) || p.price < 0) return "Valid price is required";
  if (!Number.isFinite(p.duration) || p.duration < 1) return "Valid duration (at least 1 min) is required";
  return "";
}

app.get(
  "/api/services",
  asyncRoute(async (_req, res) => {
    const rows = await db.select().from(services).orderBy(desc(services.createdAt), desc(services.id));
    res.json(rows.map(serviceDto));
  }, "Could not load services")
);

app.post(
  "/api/services",
  protect,
  adminOnly,
  asyncRoute(async (req, res) => {
    const payload = buildServicePayload(req.body);
    const error = validateServicePayload(payload);
    if (error) return res.status(400).json({ message: error });
    const [service] = await db.insert(services).values(payload).returning();
    res.status(201).json(serviceDto(service));
  }, "Could not add service")
);

app.put(
  "/api/services/:id",
  protect,
  adminOnly,
  asyncRoute(async (req, res) => {
    const id = toId(req.params.id);
    if (!id) return res.status(400).json({ message: "Invalid service ID" });
    const payload = buildServicePayload(req.body);
    const error = validateServicePayload(payload);
    if (error) return res.status(400).json({ message: error });
    const [service] = await db.update(services).set(payload).where(eq(services.id, id)).returning();
    if (!service) return res.status(404).json({ message: "Service not found" });
    res.json(serviceDto(service));
  }, "Could not update service")
);

app.delete(
  "/api/services/:id",
  protect,
  adminOnly,
  asyncRoute(async (req, res) => {
    const id = toId(req.params.id);
    if (!id) return res.status(400).json({ message: "Invalid service ID" });
    const [service] = await db.delete(services).where(eq(services.id, id)).returning();
    if (!service) return res.status(404).json({ message: "Service not found" });
    res.json({ message: "Service deleted" });
  }, "Could not delete service")
);

// Bookings
app.get(
  "/api/bookings/booked-slots",
  protect,
  asyncRoute(async (req, res) => {
    const { date } = req.query;
    if (!isValidDateString(date)) return res.status(400).json({ message: "Valid date (YYYY-MM-DD) is required" });
    const rows = await db
      .select({ time: bookings.time })
      .from(bookings)
      .where(and(eq(bookings.date, date), inArray(bookings.status, ACTIVE_STATUSES)));
    res.json(rows.map((r) => r.time));
  }, "Could not load booked slots")
);

app.post(
  "/api/bookings",
  protect,
  asyncRoute(async (req, res) => {
    const { date } = req.body ?? {};
    const time = str(req.body?.time);
    if (!req.body?.serviceId || !date || !time) {
      return res.status(400).json({ message: "Choose a service, date and time" });
    }
    const serviceId = toId(req.body.serviceId);
    if (!serviceId) return res.status(400).json({ message: "Invalid service selected" });
    if (!isValidDateString(date) || date < getLocalTodayString()) {
      return res.status(400).json({ message: "Please choose today or a future date" });
    }

    const [service] = await db.select({ id: services.id }).from(services).where(eq(services.id, serviceId));
    if (!service) return res.status(404).json({ message: "Service not found" });

    const [conflict] = await db
      .select({ id: bookings.id })
      .from(bookings)
      .where(and(eq(bookings.date, date), eq(bookings.time, time), inArray(bookings.status, ACTIVE_STATUSES)));
    if (conflict) return res.status(400).json({ message: "This time slot is already booked" });

    const [booking] = await db
      .insert(bookings)
      .values({ customerId: req.user!.id, serviceId, date, time })
      .returning();
    const [full] = await loadBookings(eq(bookings.id, booking.id));
    res.status(201).json(full);
  }, "Could not create booking")
);

app.get(
  "/api/bookings/mine",
  protect,
  asyncRoute(async (req, res) => {
    res.json(await loadBookings(eq(bookings.customerId, req.user!.id), "schedule"));
  }, "Could not load your bookings")
);

app.patch(
  "/api/bookings/:id/cancel",
  protect,
  asyncRoute(async (req, res) => {
    const id = toId(req.params.id);
    if (!id) return res.status(400).json({ message: "Invalid booking ID" });
    const [booking] = await db
      .select()
      .from(bookings)
      .where(and(eq(bookings.id, id), eq(bookings.customerId, req.user!.id)));
    if (!booking) return res.status(404).json({ message: "Booking not found" });
    if (!ACTIVE_STATUSES.includes(booking.status)) {
      return res.status(400).json({ message: `Cannot cancel a ${booking.status.toLowerCase()} booking` });
    }
    await db.update(bookings).set({ status: "Cancelled" }).where(eq(bookings.id, id));
    res.json({ message: "Booking cancelled" });
  }, "Could not cancel booking")
);

app.get(
  "/api/bookings/admin/all",
  protect,
  adminOnly,
  asyncRoute(async (_req, res) => {
    res.json(await loadBookings());
  }, "Could not load appointments")
);

app.patch(
  "/api/bookings/admin/:id/status",
  protect,
  adminOnly,
  asyncRoute(async (req, res) => {
    const id = toId(req.params.id);
    if (!id) return res.status(400).json({ message: "Invalid booking ID" });
    const status = req.body?.status;
    if (!ALL_STATUSES.includes(status)) return res.status(400).json({ message: "Invalid appointment status" });

    const [existing] = await db.select().from(bookings).where(eq(bookings.id, id));
    if (!existing) return res.status(404).json({ message: "Booking not found" });
    if (existing.status === "Cancelled" && status !== "Cancelled") {
      return res.status(400).json({ message: "Cannot change status of a customer-cancelled booking" });
    }

    if (ACTIVE_STATUSES.includes(status)) {
      const [conflict] = await db
        .select({ id: bookings.id })
        .from(bookings)
        .where(
          and(
            ne(bookings.id, existing.id),
            eq(bookings.date, existing.date),
            eq(bookings.time, existing.time),
            inArray(bookings.status, ACTIVE_STATUSES)
          )
        );
      if (conflict) {
        return res.status(400).json({ message: "Another active booking already exists for this date and time" });
      }
    }

    await db.update(bookings).set({ status }).where(eq(bookings.id, id));
    const [full] = await loadBookings(eq(bookings.id, id));
    res.json(full);
  }, "Could not update appointment")
);

app.get(
  "/api/bookings/admin/stats",
  protect,
  adminOnly,
  asyncRoute(async (_req, res) => {
    const [[total], [customers], [pending]] = await Promise.all([
      db.select({ value: count() }).from(bookings),
      db.select({ value: count() }).from(users).where(eq(users.role, "customer")),
      db.select({ value: count() }).from(bookings).where(eq(bookings.status, "Pending")),
    ]);
    res.json({ totalBookings: total.value, totalCustomers: customers.value, pendingBookings: pending.value });
  }, "Could not load dashboard stats")
);

app.use("/api", (_req, res) => {
  res.status(404).json({ message: "Not found" });
});

// Malformed JSON bodies and other unexpected errors return JSON, not an HTML error page.
app.use((err: any, _req: Request, res: Response, _next: NextFunction) => {
  const status = Number(err?.status) || 500;
  res.status(status).json({ message: status === 400 ? "Invalid request body" : "Something went wrong" });
});

app.listen(Number(process.env.PORT) || 3000);

export const config = { path: "/api/*" };
