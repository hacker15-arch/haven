import { getUncachableStripeClient } from "./stripeClient";

/**
 * Creates rent payment plans in Stripe.
 * Run with: pnpm --filter @workspace/scripts exec tsx src/seed-rent-products.ts
 *
 * This script is idempotent — it checks if plans exist before creating them.
 */
async function seedRentProducts() {
  const stripe = await getUncachableStripeClient();
  console.log("Creating rent payment plans in Stripe...\n");

  const plans = [
    { name: "Studio Rent", description: "Monthly rent for studio units", amount: 120000 },
    { name: "1-Bedroom Rent", description: "Monthly rent for 1-bedroom units", amount: 150000 },
    { name: "2-Bedroom Rent", description: "Monthly rent for 2-bedroom units", amount: 185000 },
  ];

  for (const plan of plans) {
    const existing = await stripe.products.search({ query: `name:'${plan.name}' AND active:'true'` });
    if (existing.data.length > 0) {
      console.log(`✓ ${plan.name} already exists (${existing.data[0].id})`);
      continue;
    }

    const product = await stripe.products.create({ name: plan.name, description: plan.description });
    const price = await stripe.prices.create({
      product: product.id,
      unit_amount: plan.amount,
      currency: "usd",
      recurring: { interval: "month" },
    });

    console.log(`✓ Created: ${plan.name}`);
    console.log(`  Product ID: ${product.id}`);
    console.log(`  Price ID:   ${price.id} ($${plan.amount / 100}/month)\n`);
  }

  console.log("Done! Stripe webhooks will sync these products to your database.");
}

seedRentProducts().catch((err) => {
  console.error("Error:", err.message);
  process.exit(1);
});
