import { Router, type IRouter } from "express";
import { eq, and, count, avg, sql } from "drizzle-orm";
import { db, maintenanceRequestsTable, usersTable } from "@workspace/db";
import {
  ListMaintenanceRequestsQueryParams,
  ListMaintenanceRequestsResponse,
  CreateMaintenanceRequestBody,
  GetMaintenanceRequestParams,
  GetMaintenanceRequestResponse,
  UpdateMaintenanceRequestParams,
  UpdateMaintenanceRequestBody,
  UpdateMaintenanceRequestResponse,
  GetMaintenanceStatsResponse,
} from "@workspace/api-zod";
import { requireAuth, requireOwner } from "../lib/auth";
import { serialize } from "../lib/serialize";

const router: IRouter = Router();

router.get("/maintenance", requireAuth, async (req, res): Promise<void> => {
  const qp = ListMaintenanceRequestsQueryParams.safeParse(req.query);
  if (!qp.success) {
    res.status(400).json({ error: qp.error.message });
    return;
  }

  const conditions = [];
  if (req.auth!.role === "tenant") {
    conditions.push(eq(maintenanceRequestsTable.userId, req.auth!.userId));
  }
  if (qp.data.status) {
    conditions.push(eq(maintenanceRequestsTable.status, qp.data.status));
  }
  if (qp.data.propertyId) {
    conditions.push(eq(maintenanceRequestsTable.propertyId, qp.data.propertyId));
  }

  const rows = await db
    .select({
      id: maintenanceRequestsTable.id,
      propertyId: maintenanceRequestsTable.propertyId,
      userId: maintenanceRequestsTable.userId,
      userName: usersTable.name,
      issue: maintenanceRequestsTable.issue,
      description: maintenanceRequestsTable.description,
      status: maintenanceRequestsTable.status,
      priority: maintenanceRequestsTable.priority,
      photoUrl: maintenanceRequestsTable.photoUrl,
      createdAt: maintenanceRequestsTable.createdAt,
      resolvedAt: maintenanceRequestsTable.resolvedAt,
    })
    .from(maintenanceRequestsTable)
    .leftJoin(usersTable, eq(maintenanceRequestsTable.userId, usersTable.id))
    .where(conditions.length ? and(...conditions) : undefined)
    .orderBy(maintenanceRequestsTable.createdAt);

  res.json(ListMaintenanceRequestsResponse.parse(serialize(rows)));
});

router.post("/maintenance", requireAuth, async (req, res): Promise<void> => {
  const parsed = CreateMaintenanceRequestBody.safeParse(req.body);
  if (!parsed.success) {
    res.status(400).json({ error: parsed.error.message });
    return;
  }

  if (!parsed.data.propertyId) {
    res.status(400).json({ error: "propertyId is required" });
    return;
  }

  const [row] = await db
    .insert(maintenanceRequestsTable)
    .values({
      propertyId: parsed.data.propertyId,
      userId: req.auth!.userId,
      issue: parsed.data.issue,
      description: parsed.data.description,
      priority: parsed.data.priority,
      photoUrl: parsed.data.photoUrl,
    })
    .returning();

  const [user] = await db.select({ name: usersTable.name }).from(usersTable).where(eq(usersTable.id, row.userId));

  res.status(201).json(GetMaintenanceRequestResponse.parse(serialize({ ...row, userName: user?.name ?? "" })));
});

router.get("/maintenance/stats", requireAuth, async (req, res): Promise<void> => {
  const conditions = req.auth!.role === "tenant"
    ? [eq(maintenanceRequestsTable.userId, req.auth!.userId)]
    : [];

  const where = conditions.length ? and(...conditions) : undefined;

  const [totals] = await db
    .select({ total: count() })
    .from(maintenanceRequestsTable)
    .where(where);

  const [pending] = await db
    .select({ cnt: count() })
    .from(maintenanceRequestsTable)
    .where(and(...conditions, eq(maintenanceRequestsTable.status, "pending")));

  const [inProgress] = await db
    .select({ cnt: count() })
    .from(maintenanceRequestsTable)
    .where(and(...conditions, eq(maintenanceRequestsTable.status, "in_progress")));

  const [completed] = await db
    .select({ cnt: count() })
    .from(maintenanceRequestsTable)
    .where(and(...conditions, eq(maintenanceRequestsTable.status, "completed")));

  const [avgRes] = await db
    .select({
      hours: avg(
        sql<number>`EXTRACT(EPOCH FROM (${maintenanceRequestsTable.resolvedAt} - ${maintenanceRequestsTable.createdAt})) / 3600`
      ),
    })
    .from(maintenanceRequestsTable)
    .where(and(...conditions, eq(maintenanceRequestsTable.status, "completed")));

  res.json(
    GetMaintenanceStatsResponse.parse({
      total: totals?.total ?? 0,
      pending: pending?.cnt ?? 0,
      inProgress: inProgress?.cnt ?? 0,
      completed: completed?.cnt ?? 0,
      avgResolutionHours: avgRes?.hours ? parseFloat(String(avgRes.hours)) : null,
    })
  );
});

router.get("/maintenance/:id", requireAuth, async (req, res): Promise<void> => {
  const rawId = Array.isArray(req.params.id) ? req.params.id[0] : req.params.id;
  const params = GetMaintenanceRequestParams.safeParse({ id: parseInt(rawId, 10) });
  if (!params.success) {
    res.status(400).json({ error: params.error.message });
    return;
  }

  const [row] = await db
    .select({
      id: maintenanceRequestsTable.id,
      propertyId: maintenanceRequestsTable.propertyId,
      userId: maintenanceRequestsTable.userId,
      userName: usersTable.name,
      issue: maintenanceRequestsTable.issue,
      description: maintenanceRequestsTable.description,
      status: maintenanceRequestsTable.status,
      priority: maintenanceRequestsTable.priority,
      photoUrl: maintenanceRequestsTable.photoUrl,
      createdAt: maintenanceRequestsTable.createdAt,
      resolvedAt: maintenanceRequestsTable.resolvedAt,
    })
    .from(maintenanceRequestsTable)
    .leftJoin(usersTable, eq(maintenanceRequestsTable.userId, usersTable.id))
    .where(eq(maintenanceRequestsTable.id, params.data.id));

  if (!row) {
    res.status(404).json({ error: "Maintenance request not found" });
    return;
  }

  if (req.auth!.role === "tenant" && row.userId !== req.auth!.userId) {
    res.status(403).json({ error: "Forbidden" });
    return;
  }

  res.json(GetMaintenanceRequestResponse.parse(serialize(row)));
});

router.patch("/maintenance/:id", requireAuth, async (req, res): Promise<void> => {
  const rawId = Array.isArray(req.params.id) ? req.params.id[0] : req.params.id;
  const params = UpdateMaintenanceRequestParams.safeParse({ id: parseInt(rawId, 10) });
  if (!params.success) {
    res.status(400).json({ error: params.error.message });
    return;
  }

  const parsed = UpdateMaintenanceRequestBody.safeParse(req.body);
  if (!parsed.success) {
    res.status(400).json({ error: parsed.error.message });
    return;
  }

  const [existing] = await db.select().from(maintenanceRequestsTable).where(eq(maintenanceRequestsTable.id, params.data.id));
  if (!existing) {
    res.status(404).json({ error: "Maintenance request not found" });
    return;
  }

  if (req.auth!.role === "tenant" && existing.userId !== req.auth!.userId) {
    res.status(403).json({ error: "Forbidden" });
    return;
  }

  const updateData: Record<string, unknown> = { ...parsed.data };
  if (parsed.data.status === "completed" && existing.status !== "completed") {
    updateData["resolvedAt"] = new Date();
  }

  const [updated] = await db
    .update(maintenanceRequestsTable)
    .set(updateData)
    .where(eq(maintenanceRequestsTable.id, params.data.id))
    .returning();

  const [user] = await db.select({ name: usersTable.name }).from(usersTable).where(eq(usersTable.id, updated.userId));

  res.json(UpdateMaintenanceRequestResponse.parse(serialize({ ...updated, userName: user?.name ?? "" })));
});

export default router;
