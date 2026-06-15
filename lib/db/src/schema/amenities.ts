import { pgTable, text, serial, timestamp, integer, boolean } from "drizzle-orm/pg-core";
import { createInsertSchema } from "drizzle-zod";
import { z } from "zod/v4";
import { propertiesTable } from "./properties";

export const amenitiesTable = pgTable("amenities", {
  id: serial("id").primaryKey(),
  name: text("name").notNull(),
  description: text("description"),
  propertyId: integer("property_id").notNull().references(() => propertiesTable.id),
  openTime: text("open_time").notNull(),
  closeTime: text("close_time").notNull(),
  isActive: boolean("is_active").notNull().default(true),
  createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
  updatedAt: timestamp("updated_at", { withTimezone: true }).notNull().defaultNow().$onUpdate(() => new Date()),
});

export const insertAmenitySchema = createInsertSchema(amenitiesTable).omit({ id: true, createdAt: true, updatedAt: true });
export type InsertAmenity = z.infer<typeof insertAmenitySchema>;
export type Amenity = typeof amenitiesTable.$inferSelect;
