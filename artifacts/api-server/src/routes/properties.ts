import { Router, type IRouter } from "express";
import { eq } from "drizzle-orm";
import { db, propertiesTable } from "@workspace/db";
import {
  CreatePropertyBody,
  GetPropertyParams,
  ListPropertiesResponse,
  GetPropertyResponse,
} from "@workspace/api-zod";
import { requireAuth, requireOwner } from "../lib/auth";
import { serialize } from "../lib/serialize";

const router: IRouter = Router();

router.get("/properties", requireAuth, async (req, res): Promise<void> => {
  let rows;
  if (req.auth!.role === "owner") {
    rows = await db.select().from(propertiesTable).where(eq(propertiesTable.ownerId, req.auth!.userId)).orderBy(propertiesTable.createdAt);
  } else {
    rows = await db.select().from(propertiesTable).orderBy(propertiesTable.createdAt);
  }
  res.json(ListPropertiesResponse.parse(serialize(rows)));
});

router.post("/properties", requireAuth, requireOwner, async (req, res): Promise<void> => {
  const parsed = CreatePropertyBody.safeParse(req.body);
  if (!parsed.success) {
    res.status(400).json({ error: parsed.error.message });
    return;
  }
  const [property] = await db
    .insert(propertiesTable)
    .values({ ...parsed.data, ownerId: req.auth!.userId })
    .returning();
  res.status(201).json(GetPropertyResponse.parse(serialize(property)));
});

router.get("/properties/:id", requireAuth, async (req, res): Promise<void> => {
  const rawId = Array.isArray(req.params.id) ? req.params.id[0] : req.params.id;
  const params = GetPropertyParams.safeParse({ id: parseInt(rawId, 10) });
  if (!params.success) {
    res.status(400).json({ error: params.error.message });
    return;
  }
  const [property] = await db.select().from(propertiesTable).where(eq(propertiesTable.id, params.data.id));
  if (!property) {
    res.status(404).json({ error: "Property not found" });
    return;
  }
  res.json(GetPropertyResponse.parse(serialize(property)));
});

export default router;
