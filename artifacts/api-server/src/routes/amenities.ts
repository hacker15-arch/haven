import { Router, type IRouter } from "express";
import { eq, and, lte, gte, ne } from "drizzle-orm";
import { db, amenitiesTable, bookingsTable } from "@workspace/db";
import {
  ListAmenitiesQueryParams,
  ListAmenitiesResponse,
  CreateAmenityBody,
  GetAmenityParams,
  GetAmenityResponse,
  UpdateAmenityParams,
  UpdateAmenityBody,
  UpdateAmenityResponse,
  GetAmenityAvailabilityQueryParams,
  GetAmenityAvailabilityResponse,
} from "@workspace/api-zod";
import { requireAuth, requireOwner } from "../lib/auth";
import { serialize } from "../lib/serialize";

const router: IRouter = Router();

router.get("/amenities", requireAuth, async (req, res): Promise<void> => {
  const qp = ListAmenitiesQueryParams.safeParse(req.query);
  if (!qp.success) { res.status(400).json({ error: qp.error.message }); return; }

  const conditions = [];
  if (qp.data.propertyId) conditions.push(eq(amenitiesTable.propertyId, qp.data.propertyId));

  const rows = await db.select().from(amenitiesTable)
    .where(conditions.length ? and(...conditions) : undefined)
    .orderBy(amenitiesTable.name);

  res.json(ListAmenitiesResponse.parse(serialize(rows)));
});

router.post("/amenities", requireAuth, requireOwner, async (req, res): Promise<void> => {
  const parsed = CreateAmenityBody.safeParse(req.body);
  if (!parsed.success) { res.status(400).json({ error: parsed.error.message }); return; }
  const [row] = await db.insert(amenitiesTable).values(parsed.data).returning();
  res.status(201).json(GetAmenityResponse.parse(serialize(row)));
});

router.get("/amenities/availability", requireAuth, async (req, res): Promise<void> => {
  const qp = GetAmenityAvailabilityQueryParams.safeParse(req.query);
  if (!qp.success) { res.status(400).json({ error: qp.error.message }); return; }

  const date = new Date(qp.data.date);
  const dayStart = new Date(date); dayStart.setUTCHours(0, 0, 0, 0);
  const dayEnd = new Date(date); dayEnd.setUTCHours(23, 59, 59, 999);

  const bookings = await db
    .select({ startTime: bookingsTable.startTime, endTime: bookingsTable.endTime, status: bookingsTable.status })
    .from(bookingsTable)
    .where(and(
      eq(bookingsTable.amenityId, qp.data.amenityId),
      ne(bookingsTable.status, "cancelled"),
      lte(bookingsTable.startTime, dayEnd),
      gte(bookingsTable.endTime, dayStart)
    ));

  res.json(GetAmenityAvailabilityResponse.parse(serialize(bookings)));
});

router.get("/amenities/:id", requireAuth, async (req, res): Promise<void> => {
  const rawId = Array.isArray(req.params.id) ? req.params.id[0] : req.params.id;
  const params = GetAmenityParams.safeParse({ id: parseInt(rawId, 10) });
  if (!params.success) { res.status(400).json({ error: params.error.message }); return; }

  const [row] = await db.select().from(amenitiesTable).where(eq(amenitiesTable.id, params.data.id));
  if (!row) { res.status(404).json({ error: "Amenity not found" }); return; }
  res.json(GetAmenityResponse.parse(serialize(row)));
});

router.patch("/amenities/:id", requireAuth, requireOwner, async (req, res): Promise<void> => {
  const rawId = Array.isArray(req.params.id) ? req.params.id[0] : req.params.id;
  const params = UpdateAmenityParams.safeParse({ id: parseInt(rawId, 10) });
  if (!params.success) { res.status(400).json({ error: params.error.message }); return; }

  const parsed = UpdateAmenityBody.safeParse(req.body);
  if (!parsed.success) { res.status(400).json({ error: parsed.error.message }); return; }

  const [updated] = await db.update(amenitiesTable).set(parsed.data).where(eq(amenitiesTable.id, params.data.id)).returning();
  if (!updated) { res.status(404).json({ error: "Amenity not found" }); return; }
  res.json(UpdateAmenityResponse.parse(serialize(updated)));
});

export default router;
