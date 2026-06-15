import { sql } from "drizzle-orm";
import { db } from "@workspace/db";

export class StripeStorage {
  async listProductsWithPrices() {
    const result = await db.execute(sql`
      WITH paginated_products AS (
        SELECT id, name, description, metadata, active
        FROM stripe.products
        WHERE active = true
        ORDER BY id
        LIMIT 20
      )
      SELECT
        p.id as product_id,
        p.name as product_name,
        p.description as product_description,
        p.active as product_active,
        pr.id as price_id,
        pr.unit_amount,
        pr.currency,
        pr.recurring,
        pr.active as price_active
      FROM paginated_products p
      LEFT JOIN stripe.prices pr ON pr.product = p.id AND pr.active = true
      ORDER BY p.id, pr.unit_amount
    `);
    return result.rows;
  }

  async getCustomer(stripeCustomerId: string) {
    const result = await db.execute(sql`SELECT * FROM stripe.customers WHERE id = ${stripeCustomerId}`);
    return result.rows[0] ?? null;
  }

  async getSubscription(subscriptionId: string) {
    const result = await db.execute(sql`SELECT * FROM stripe.subscriptions WHERE id = ${subscriptionId}`);
    return result.rows[0] ?? null;
  }

  async getSubscriptionByCustomer(stripeCustomerId: string) {
    const result = await db.execute(
      sql`SELECT * FROM stripe.subscriptions WHERE customer = ${stripeCustomerId} ORDER BY created DESC LIMIT 1`
    );
    return result.rows[0] ?? null;
  }

  async listPaymentsByCustomer(stripeCustomerId: string, limit = 20) {
    const result = await db.execute(sql`
      SELECT pi.id, pi.amount, pi.currency, pi.status, pi.created
      FROM stripe.payment_intents pi
      WHERE pi.customer = ${stripeCustomerId}
      ORDER BY pi.created DESC
      LIMIT ${limit}
    `);
    return result.rows;
  }

  async listAllPayments(limit = 50) {
    const result = await db.execute(sql`
      SELECT pi.id, pi.amount, pi.currency, pi.status, pi.created, pi.customer
      FROM stripe.payment_intents pi
      ORDER BY pi.created DESC
      LIMIT ${limit}
    `);
    return result.rows;
  }

  async getPrice(priceId: string) {
    const result = await db.execute(sql`SELECT * FROM stripe.prices WHERE id = ${priceId}`);
    return result.rows[0] ?? null;
  }
}

export const stripeStorage = new StripeStorage();
