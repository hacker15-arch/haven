import { Router, type IRouter } from "express";
import { eq, sql as drizzleSql } from "drizzle-orm";
import { db, usersTable } from "@workspace/db";
import {
  ListPaymentPlansResponse,
  CreateCheckoutSessionBody,
  CreateCheckoutSessionResponse,
  CreatePortalSessionResponse,
  GetPaymentStatusResponse,
  GetPaymentHistoryResponse,
} from "@workspace/api-zod";
import { requireAuth } from "../lib/auth";
import { getUncachableStripeClient } from "../lib/stripeClient";
import { stripeStorage } from "../lib/stripeStorage";

const router: IRouter = Router();

const getBaseUrl = (req: any) => {
  const domain = process.env.REPLIT_DOMAINS?.split(",")[0];
  return domain ? `https://${domain}` : `${req.protocol}://${req.get("host")}`;
};

router.get("/payments/plans", requireAuth, async (req, res): Promise<void> => {
  try {
    const rows = await stripeStorage.listProductsWithPrices();
    const plansMap = new Map<string, any>();
    for (const row of rows as any[]) {
      if (!plansMap.has(row.product_id) && row.price_id) {
        plansMap.set(row.product_id, {
          id: row.product_id as string,
          priceId: row.price_id as string,
          name: row.product_name as string,
          description: (row.product_description as string | null) ?? null,
          amount: row.unit_amount as number,
          currency: row.currency as string,
          interval: (row.recurring as any)?.interval ?? "month",
        });
      }
    }
    const plans = Array.from(plansMap.values());
    res.json(ListPaymentPlansResponse.parse(plans));
  } catch {
    res.json([]);
  }
});

router.post("/payments/checkout", requireAuth, async (req, res): Promise<void> => {
  const parsed = CreateCheckoutSessionBody.safeParse(req.body);
  if (!parsed.success) { res.status(400).json({ error: parsed.error.message }); return; }

  const userId = req.auth!.userId;
  const [user] = await db.select().from(usersTable).where(eq(usersTable.id, userId));
  if (!user) { res.status(404).json({ error: "User not found" }); return; }

  const stripe = await getUncachableStripeClient();
  const base = getBaseUrl(req);

  let customerId = user.stripeCustomerId;
  if (!customerId) {
    const customer = await stripe.customers.create({ email: user.email, metadata: { userId: String(userId) } });
    await db.update(usersTable).set({ stripeCustomerId: customer.id }).where(eq(usersTable.id, userId));
    customerId = customer.id;
  }

  const session = await stripe.checkout.sessions.create({
    customer: customerId,
    payment_method_types: ["card"],
    line_items: [{ price: parsed.data.priceId, quantity: 1 }],
    mode: "subscription",
    success_url: `${base}/payments?success=true`,
    cancel_url: `${base}/payments?cancelled=true`,
  });

  res.json(CreateCheckoutSessionResponse.parse({ url: session.url! }));
});

router.post("/payments/portal", requireAuth, async (req, res): Promise<void> => {
  const userId = req.auth!.userId;
  const [user] = await db.select().from(usersTable).where(eq(usersTable.id, userId));
  if (!user?.stripeCustomerId) { res.status(400).json({ error: "No Stripe customer found. Pay rent first." }); return; }

  const stripe = await getUncachableStripeClient();
  const base = getBaseUrl(req);
  const session = await stripe.billingPortal.sessions.create({
    customer: user.stripeCustomerId,
    return_url: `${base}/payments`,
  });

  res.json(CreatePortalSessionResponse.parse({ url: session.url }));
});

router.get("/payments/status", requireAuth, async (req, res): Promise<void> => {
  const userId = req.auth!.userId;
  const [user] = await db.select().from(usersTable).where(eq(usersTable.id, userId));
  if (!user?.stripeCustomerId) {
    res.json(GetPaymentStatusResponse.parse({ hasActiveSubscription: false, subscriptionId: null, status: null, currentPeriodEnd: null, planName: null, amount: null, currency: null }));
    return;
  }

  try {
    const sub = await stripeStorage.getSubscriptionByCustomer(user.stripeCustomerId);
    if (!sub) {
      res.json(GetPaymentStatusResponse.parse({ hasActiveSubscription: false, subscriptionId: null, status: null, currentPeriodEnd: null, planName: null, amount: null, currency: null }));
      return;
    }

    const priceId = (sub as any).items?.data?.[0]?.price?.id ?? null;
    let planName: string | null = null;
    let amount: number | null = null;
    let currency: string | null = null;

    if (priceId) {
      const price = await stripeStorage.getPrice(priceId);
      if (price) {
        amount = (price as any).unit_amount as number;
        currency = (price as any).currency as string;
        const productId = (price as any).product as string;
        if (productId) {
          const rows = await db.execute(drizzleSql`SELECT name FROM stripe.products WHERE id = ${productId}`);
          planName = (rows.rows[0] as any)?.name ?? null;
        }
      }
    }

    res.json(GetPaymentStatusResponse.parse({
      hasActiveSubscription: (sub as any).status === "active",
      subscriptionId: (sub as any).id as string,
      status: (sub as any).status as string,
      currentPeriodEnd: (sub as any).current_period_end ? new Date(Number((sub as any).current_period_end) * 1000).toISOString() : null,
      planName,
      amount,
      currency,
    }));
  } catch {
    res.json(GetPaymentStatusResponse.parse({ hasActiveSubscription: false, subscriptionId: null, status: null, currentPeriodEnd: null, planName: null, amount: null, currency: null }));
  }
});

router.get("/payments/history", requireAuth, async (req, res): Promise<void> => {
  const userId = req.auth!.userId;
  const isOwner = req.auth!.role === "owner";

  try {
    if (isOwner) {
      const rows = await stripeStorage.listAllPayments();
      const payments = (rows as any[]).map((r) => ({
        id: r.id as string,
        tenantId: null,
        tenantName: null,
        amount: r.amount as number,
        currency: r.currency as string,
        status: r.status as string,
        createdAt: new Date(Number(r.created) * 1000).toISOString(),
      }));
      res.json(GetPaymentHistoryResponse.parse({ payments }));
    } else {
      const [user] = await db.select().from(usersTable).where(eq(usersTable.id, userId));
      if (!user?.stripeCustomerId) { res.json(GetPaymentHistoryResponse.parse({ payments: [] })); return; }
      const rows = await stripeStorage.listPaymentsByCustomer(user.stripeCustomerId);
      const payments = (rows as any[]).map((r) => ({
        id: r.id as string,
        tenantId: userId,
        tenantName: user.name,
        amount: r.amount as number,
        currency: r.currency as string,
        status: r.status as string,
        createdAt: new Date(Number(r.created) * 1000).toISOString(),
      }));
      res.json(GetPaymentHistoryResponse.parse({ payments }));
    }
  } catch {
    res.json(GetPaymentHistoryResponse.parse({ payments: [] }));
  }
});

export default router;
