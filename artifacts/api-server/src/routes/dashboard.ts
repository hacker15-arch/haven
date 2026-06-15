import { Router, type IRouter } from "express";
import { eq, and, count, gte, isNotNull } from "drizzle-orm";
import { db, maintenanceRequestsTable, bookingsTable, amenitiesTable, propertiesTable } from "@workspace/db";
import {
  GetDashboardStatsResponse,
  GetDashboardActivityResponse,
  GetDashboardAmenityUsageResponse,
} from "@workspace/api-zod";
import { requireAuth } from "../lib/auth";
import { serialize } from "../lib/serialize";

const router: IRouter = Router();

router.get("/dashboard/stats", requireAuth, async (req, res): Promise<void> => {
  const isOwner = req.auth!.role === "owner";
  const userId = req.auth!.userId;
  const mCond = isOwner ? [] : [eq(maintenanceRequestsTable.userId, userId)];
  const bCond = isOwner ? [] : [eq(bookingsTable.userId, userId)];

  const [totalRequests] = await db.select({ cnt: count() }).from(maintenanceRequestsTable).where(mCond.length ? and(...mCond) : undefined);
  const [pendingRequests] = await db.select({ cnt: count() }).from(maintenanceRequestsTable).where(and(...mCond, eq(maintenanceRequestsTable.status, "pending")));
  const [inProgressRequests] = await db.select({ cnt: count() }).from(maintenanceRequestsTable).where(and(...mCond, eq(maintenanceRequestsTable.status, "in_progress")));
  const [completedRequests] = await db.select({ cnt: count() }).from(maintenanceRequestsTable).where(and(...mCond, eq(maintenanceRequestsTable.status, "completed")));
  const [totalBookings] = await db.select({ cnt: count() }).from(bookingsTable).where(bCond.length ? and(...bCond) : undefined);
  const [upcomingBookings] = await db.select({ cnt: count() }).from(bookingsTable).where(and(...bCond, gte(bookingsTable.startTime, new Date())));
  const [totalAmenities] = await db.select({ cnt: count() }).from(amenitiesTable);
  const [activeAmenities] = await db.select({ cnt: count() }).from(amenitiesTable).where(eq(amenitiesTable.isActive, true));
  const [totalProperties] = await db.select({ cnt: count() }).from(propertiesTable);

  res.json(GetDashboardStatsResponse.parse({
    totalRequests: totalRequests?.cnt ?? 0,
    pendingRequests: pendingRequests?.cnt ?? 0,
    inProgressRequests: inProgressRequests?.cnt ?? 0,
    completedRequests: completedRequests?.cnt ?? 0,
    totalBookings: totalBookings?.cnt ?? 0,
    upcomingBookings: upcomingBookings?.cnt ?? 0,
    totalAmenities: totalAmenities?.cnt ?? 0,
    activeAmenities: activeAmenities?.cnt ?? 0,
    totalProperties: totalProperties?.cnt ?? 0,
  }));
});

router.get("/dashboard/activity", requireAuth, async (req, res): Promise<void> => {
  const isOwner = req.auth!.role === "owner";
  const userId = req.auth!.userId;
  const mCond = isOwner ? [] : [eq(maintenanceRequestsTable.userId, userId)];
  const bCond = isOwner ? [] : [eq(bookingsTable.userId, userId)];

  const maintenanceItems = await db
    .select({ id: maintenanceRequestsTable.id, title: maintenanceRequestsTable.issue, description: maintenanceRequestsTable.description, status: maintenanceRequestsTable.status, createdAt: maintenanceRequestsTable.createdAt })
    .from(maintenanceRequestsTable)
    .where(mCond.length ? and(...mCond) : undefined)
    .orderBy(maintenanceRequestsTable.createdAt)
    .limit(10);

  const bookingItems = await db
    .select({ id: bookingsTable.id, amenityName: amenitiesTable.name, startTime: bookingsTable.startTime, status: bookingsTable.status, createdAt: bookingsTable.createdAt })
    .from(bookingsTable)
    .leftJoin(amenitiesTable, eq(bookingsTable.amenityId, amenitiesTable.id))
    .where(bCond.length ? and(...bCond) : undefined)
    .orderBy(bookingsTable.createdAt)
    .limit(10);

  const activity = [
    ...maintenanceItems.map((m) => ({ id: `m-${m.id}`, type: "maintenance" as const, title: m.title, description: m.description ?? "Maintenance request submitted", status: m.status, createdAt: m.createdAt })),
    ...bookingItems.map((b) => ({ id: `b-${b.id}`, type: "booking" as const, title: `Booking: ${b.amenityName ?? "Amenity"}`, description: `Booked for ${new Date(b.startTime).toLocaleString()}`, status: b.status, createdAt: b.createdAt })),
  ].sort((a, b) => new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime()).slice(0, 20);

  res.json(GetDashboardActivityResponse.parse(serialize(activity)));
});

router.get("/dashboard/amenity-usage", requireAuth, async (req, res): Promise<void> => {
  const amenities = await db.select().from(amenitiesTable).orderBy(amenitiesTable.name);

  const usageStats = await Promise.all(amenities.map(async (amenity) => {
    const [total] = await db.select({ cnt: count() }).from(bookingsTable).where(eq(bookingsTable.amenityId, amenity.id));
    const [confirmed] = await db.select({ cnt: count() }).from(bookingsTable).where(and(eq(bookingsTable.amenityId, amenity.id), eq(bookingsTable.status, "confirmed")));
    const [cancelled] = await db.select({ cnt: count() }).from(bookingsTable).where(and(eq(bookingsTable.amenityId, amenity.id), eq(bookingsTable.status, "cancelled")));
    const [checkedIn] = await db.select({ cnt: count() }).from(bookingsTable).where(and(eq(bookingsTable.amenityId, amenity.id), isNotNull(bookingsTable.checkedInAt)));

    return {
      amenityId: amenity.id,
      amenityName: amenity.name,
      isActive: amenity.isActive,
      totalBookings: total?.cnt ?? 0,
      confirmedBookings: confirmed?.cnt ?? 0,
      cancelledBookings: cancelled?.cnt ?? 0,
      checkedInCount: checkedIn?.cnt ?? 0,
    };
  }));

  res.json(GetDashboardAmenityUsageResponse.parse(usageStats));
});

export default router;
