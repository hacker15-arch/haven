import { Router, type IRouter } from "express";
import { sql, eq, count } from "drizzle-orm";
import { db, maintenanceRequestsTable, bookingsTable, amenitiesTable, usersTable } from "@workspace/db";
import { GetAnalyticsOverviewResponse } from "@workspace/api-zod";
import { requireAuth, requireOwner } from "../lib/auth";
import { serialize } from "../lib/serialize";

const router: IRouter = Router();

router.get("/analytics/overview", requireAuth, requireOwner, async (req, res): Promise<void> => {
  const [
    maintenanceByStatus,
    maintenanceByPriority,
    bookingsByAmenity,
    monthlyBookingsRows,
    monthlyMaintenanceRows,
    tenantActivityRows,
  ] = await Promise.all([
    db.execute(sql`
      SELECT status, COUNT(*)::int as count
      FROM maintenance_requests
      GROUP BY status
      ORDER BY status
    `),
    db.execute(sql`
      SELECT priority, COUNT(*)::int as count
      FROM maintenance_requests
      GROUP BY priority
      ORDER BY priority
    `),
    db.execute(sql`
      SELECT a.name as amenity_name, COUNT(b.id)::int as count
      FROM amenities a
      LEFT JOIN bookings b ON b.amenity_id = a.id
      GROUP BY a.id, a.name
      ORDER BY count DESC
    `),
    db.execute(sql`
      SELECT TO_CHAR(DATE_TRUNC('month', start_time), 'YYYY-MM') as month, COUNT(*)::int as count
      FROM bookings
      WHERE start_time >= NOW() - INTERVAL '6 months'
      GROUP BY month
      ORDER BY month
    `),
    db.execute(sql`
      SELECT TO_CHAR(DATE_TRUNC('month', created_at), 'YYYY-MM') as month, COUNT(*)::int as count
      FROM maintenance_requests
      WHERE created_at >= NOW() - INTERVAL '6 months'
      GROUP BY month
      ORDER BY month
    `),
    db.execute(sql`
      SELECT
        u.id as tenant_id,
        u.name as tenant_name,
        COUNT(DISTINCT b.id)::int as bookings,
        COUNT(DISTINCT m.id)::int as requests
      FROM users u
      LEFT JOIN bookings b ON b.user_id = u.id
      LEFT JOIN maintenance_requests m ON m.user_id = u.id
      WHERE u.role = 'tenant'
      GROUP BY u.id, u.name
      ORDER BY (COUNT(DISTINCT b.id) + COUNT(DISTINCT m.id)) DESC
    `),
  ]);

  const overview = {
    maintenanceByStatus: maintenanceByStatus.rows.map((r: any) => ({ status: r.status as string, count: r.count as number })),
    maintenanceByPriority: maintenanceByPriority.rows.map((r: any) => ({ priority: r.priority as string, count: r.count as number })),
    bookingsByAmenity: bookingsByAmenity.rows.map((r: any) => ({ amenityName: r.amenity_name as string, count: r.count as number })),
    monthlyBookings: monthlyBookingsRows.rows.map((r: any) => ({ month: r.month as string, count: r.count as number })),
    monthlyMaintenance: monthlyMaintenanceRows.rows.map((r: any) => ({ month: r.month as string, count: r.count as number })),
    tenantActivity: tenantActivityRows.rows.map((r: any) => ({
      tenantId: r.tenant_id as number,
      tenantName: r.tenant_name as string,
      bookings: r.bookings as number,
      requests: r.requests as number,
    })),
  };

  res.json(GetAnalyticsOverviewResponse.parse(overview));
});

export default router;
