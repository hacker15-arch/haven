import { Router, type IRouter } from "express";
import { eq, and, lte, gte, ne, or } from "drizzle-orm";
import { db, bookingsTable, amenitiesTable, usersTable } from "@workspace/db";
import {
  ListBookingsQueryParams,
  ListBookingsResponse,
  CreateBookingBody,
  GetBookingParams,
  GetBookingResponse,
  UpdateBookingParams,
  UpdateBookingBody,
  UpdateBookingResponse,
} from "@workspace/api-zod";
import { requireAuth } from "../lib/auth";
import { serialize } from "../lib/serialize";

const router: IRouter = Router();

const bookingSelect = {
  id: bookingsTable.id,
  amenityId: bookingsTable.amenityId,
  amenityName: amenitiesTable.name,
  userId: bookingsTable.userId,
  userName: usersTable.name,
  startTime: bookingsTable.startTime,
  endTime: bookingsTable.endTime,
  status: bookingsTable.status,
  checkedInAt: bookingsTable.checkedInAt,
  checkedOutAt: bookingsTable.checkedOutAt,
  createdAt: bookingsTable.createdAt,
} as const;

router.get("/bookings", requireAuth, async (req, res): Promise<void> => {
  const qp = ListBookingsQueryParams.safeParse(req.query);
  if (!qp.success) {
    res.status(400).json({ error: qp.error.message });
    return;
  }

  const conditions = [];
  if (req.auth!.role === "tenant") {
    conditions.push(eq(bookingsTable.userId, req.auth!.userId));
  }
  if (qp.data.amenityId) {
    conditions.push(eq(bookingsTable.amenityId, qp.data.amenityId));
  }
  if (qp.data.status) {
    conditions.push(eq(bookingsTable.status, qp.data.status));
  }

  const rows = await db
    .select(bookingSelect)
    .from(bookingsTable)
    .leftJoin(amenitiesTable, eq(bookingsTable.amenityId, amenitiesTable.id))
    .leftJoin(usersTable, eq(bookingsTable.userId, usersTable.id))
    .where(conditions.length ? and(...conditions) : undefined)
    .orderBy(bookingsTable.startTime);

  res.json(ListBookingsResponse.parse(serialize(rows)));
});

router.post("/bookings", requireAuth, async (req, res): Promise<void> => {
  const parsed = CreateBookingBody.safeParse(req.body);
  if (!parsed.success) {
    res.status(400).json({ error: parsed.error.message });
    return;
  }

  const { amenityId, startTime, endTime } = parsed.data;
  const start = new Date(startTime);
  const end = new Date(endTime);

  const conflicts = await db
    .select()
    .from(bookingsTable)
    .where(
      and(
        eq(bookingsTable.amenityId, amenityId),
        ne(bookingsTable.status, "cancelled"),
        or(
          and(lte(bookingsTable.startTime, start), gte(bookingsTable.endTime, start)),
          and(lte(bookingsTable.startTime, end), gte(bookingsTable.endTime, end)),
          and(gte(bookingsTable.startTime, start), lte(bookingsTable.endTime, end))
        )
      )
    );

  if (conflicts.length > 0) {
    res.status(409).json({ error: "Time slot already booked" });
    return;
  }

  const [booking] = await db
    .insert(bookingsTable)
    .values({ amenityId, userId: req.auth!.userId, startTime: start, endTime: end, status: "confirmed" })
    .returning();

  const [amenity] = await db.select({ name: amenitiesTable.name }).from(amenitiesTable).where(eq(amenitiesTable.id, booking.amenityId));
  const [user] = await db.select({ name: usersTable.name }).from(usersTable).where(eq(usersTable.id, booking.userId));

  res.status(201).json(
    GetBookingResponse.parse(serialize({ ...booking, amenityName: amenity?.name ?? "", userName: user?.name ?? "" }))
  );
});

router.get("/bookings/:id", requireAuth, async (req, res): Promise<void> => {
  const rawId = Array.isArray(req.params.id) ? req.params.id[0] : req.params.id;
  const params = GetBookingParams.safeParse({ id: parseInt(rawId, 10) });
  if (!params.success) { res.status(400).json({ error: params.error.message }); return; }

  const [row] = await db.select(bookingSelect).from(bookingsTable)
    .leftJoin(amenitiesTable, eq(bookingsTable.amenityId, amenitiesTable.id))
    .leftJoin(usersTable, eq(bookingsTable.userId, usersTable.id))
    .where(eq(bookingsTable.id, params.data.id));

  if (!row) { res.status(404).json({ error: "Booking not found" }); return; }
  if (req.auth!.role === "tenant" && row.userId !== req.auth!.userId) { res.status(403).json({ error: "Forbidden" }); return; }

  res.json(GetBookingResponse.parse(serialize(row)));
});

router.patch("/bookings/:id", requireAuth, async (req, res): Promise<void> => {
  const rawId = Array.isArray(req.params.id) ? req.params.id[0] : req.params.id;
  const params = UpdateBookingParams.safeParse({ id: parseInt(rawId, 10) });
  if (!params.success) { res.status(400).json({ error: params.error.message }); return; }

  const parsed = UpdateBookingBody.safeParse(req.body);
  if (!parsed.success) { res.status(400).json({ error: parsed.error.message }); return; }

  const [existing] = await db.select().from(bookingsTable).where(eq(bookingsTable.id, params.data.id));
  if (!existing) { res.status(404).json({ error: "Booking not found" }); return; }
  if (req.auth!.role === "tenant" && existing.userId !== req.auth!.userId) { res.status(403).json({ error: "Forbidden" }); return; }

  const updateData: Record<string, unknown> = {};
  if (parsed.data.status !== undefined) updateData["status"] = parsed.data.status;
  if (parsed.data.checkedInAt !== undefined) updateData["checkedInAt"] = new Date(parsed.data.checkedInAt);
  if (parsed.data.checkedOutAt !== undefined) updateData["checkedOutAt"] = new Date(parsed.data.checkedOutAt);

  const [updated] = await db.update(bookingsTable).set(updateData).where(eq(bookingsTable.id, params.data.id)).returning();
  const [amenity] = await db.select({ name: amenitiesTable.name }).from(amenitiesTable).where(eq(amenitiesTable.id, updated.amenityId));
  const [user] = await db.select({ name: usersTable.name }).from(usersTable).where(eq(usersTable.id, updated.userId));

  res.json(UpdateBookingResponse.parse(serialize({ ...updated, amenityName: amenity?.name ?? "", userName: user?.name ?? "" })));
});

export default router;
