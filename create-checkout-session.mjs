import Stripe from "stripe";

const cors = {
  "Access-Control-Allow-Origin": process.env.SITE_URL || "*",
  "Access-Control-Allow-Headers": "Content-Type",
  "Access-Control-Allow-Methods": "POST, OPTIONS",
};

export default async (request) => {
  if (request.method === "OPTIONS") return new Response("", { status: 204, headers: cors });
  if (request.method !== "POST") return Response.json({ error: "Method not allowed" }, { status: 405, headers: cors });

  try {
    if (!process.env.STRIPE_SECRET_KEY || !process.env.SITE_URL) {
      throw new Error("إعداد الدفع غير مكتمل. أضف STRIPE_SECRET_KEY و SITE_URL في Netlify.");
    }
    const { plan } = await request.json();
    const priceId = plan === "pro"
      ? process.env.STRIPE_PRICE_PRO
      : plan === "business"
        ? process.env.STRIPE_PRICE_BUSINESS
        : null;

    if (!priceId) throw new Error("الخطة غير صحيحة أو لم يتم إعداد سعرها في Stripe.");

    const stripe = new Stripe(process.env.STRIPE_SECRET_KEY);
    const session = await stripe.checkout.sessions.create({
      mode: "subscription",
      line_items: [{ price: priceId, quantity: 1 }],
      success_url: `${process.env.SITE_URL}/?payment=success`,
      cancel_url: `${process.env.SITE_URL}/?payment=cancelled`,
      billing_address_collection: "auto",
      allow_promotion_codes: true
    });
    return Response.json({ url: session.url }, { status: 200, headers: cors });
  } catch (error) {
    return Response.json({ error: error.message || "تعذر إنشاء جلسة الدفع" }, { status: 400, headers: cors });
  }
};

export const config = { path: "/.netlify/functions/create-checkout-session" };
