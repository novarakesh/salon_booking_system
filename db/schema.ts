import { pgTable, serial, text, integer, timestamp, index } from "drizzle-orm/pg-core";

export const users = pgTable("users", {
  id: serial().primaryKey(),
  name: text().notNull(),
  email: text().notNull().unique(),
  password: text().notNull(),
  role: text().notNull().default("customer"),
  createdAt: timestamp("created_at").defaultNow().notNull(),
});

export const services = pgTable("services", {
  id: serial().primaryKey(),
  name: text().notNull(),
  description: text().notNull().default(""),
  price: integer().notNull(),
  duration: integer().notNull(),
  image: text().notNull().default(""),
  createdAt: timestamp("created_at").defaultNow().notNull(),
});

export const bookings = pgTable(
  "bookings",
  {
    id: serial().primaryKey(),
    customerId: integer("customer_id").notNull().references(() => users.id, { onDelete: "cascade" }),
    serviceId: integer("service_id").references(() => services.id, { onDelete: "set null" }),
    date: text().notNull(),
    time: text().notNull(),
    status: text().notNull().default("Pending"),
    createdAt: timestamp("created_at").defaultNow().notNull(),
  },
  (t) => [index("bookings_date_time_idx").on(t.date, t.time)]
);

export const appSettings = pgTable("app_settings", {
  key: text().primaryKey(),
  value: text().notNull(),
});
