require("dotenv").config();
const express = require("express");
const app = express();
const User = require("../models/User");
const ProcessedStripeEvent = require("../models/ProcessedStripeEvent");
//const path = require("path");
const stripe = require("stripe")(process.env.STRIPE_SECRET_KEY);

app.use(express.json());

// * Fetch the Checkout Session to display the JSON result on the success page

app.post("/create-checkout-session", async (req, res) => {
  console.log("stripe.js - create-checkout-session");
  const domainURL = process.env.DOMAIN;
  const priceId = req.body.priceId;

  // Create new Checkout Session for the order
  // Other optional params include:
  // [billing_address_collection] - to display billing address details on the page
  // [customer] - if you have an existing Stripe Customer ID
  // [customer_email] - lets you prefill the email input in the form
  // For full details see https://stripe.com/docs/api/checkout/sessions/create
  try {
    const session = await stripe.checkout.sessions.create({
      mode: "subscription",
      customer_email: req.body.userEmail,
      payment_method_types: ["card"],
      line_items: [
        {
          price: priceId,
          quantity: 1,
        },
      ],
      // ?session_id={CHECKOUT_SESSION_ID} means the redirect will have the session ID set as a query param
      success_url: `${domainURL}/index.html?session_id={CHECKOUT_SESSION_ID}`,
      cancel_url: `${domainURL}/index.html`,
    });

    res.send({
      sessionId: session.id,
    });
  } catch (e) {
    res.status(400);
    return res.send({
      error: {
        message: e.message,
      },
    });
  }
});

// * Stripe Setup -> this API gets accessed on every html load. sends res JSON to client browser
app.get("/setup", (req, res) => {
  res.send({
    publishableKey: process.env.STRIPE_PUBLISHABLE_KEY,
    basicPrice: process.env.BASIC_PRICE_ID,
    proPrice: process.env.PRO_PRICE_ID,
    productID: process.env.PRODUCT_ID,
  });
});

// * Stripe customer portal
app.post("/customer-portal/", async (req, res) => {
  // For demonstration purposes, we're using the Checkout session to retrieve the customer ID.
  // Typically this is stored alongside the authenticated user in your database.
  // const { sessionId } = req.body;
  //  const checkoutsession = await stripe.checkout.sessions.retrieve(sessionId);
  // # get customerID from database;
  const getUser = await User.findOne({ email: req.body.email });
  console.log("customer stripe id: " + getUser.stripeCustomerId);

  // This is the url to which the customer will be redirected when they are done
  // managing their billing with the portal.
  const returnUrl = process.env.DOMAIN + "/myaccount.html";
  const portalsession = await stripe.billingPortal.sessions.create({
    customer: getUser.stripeCustomerId,
    return_url: returnUrl,
  });
  res.send({
    url: portalsession.url,
  });
});

// * Webhook handler for asynchronous events.
// Every event must carry a valid Stripe signature, and each event is handled only once.
app.post("/webhook", async (req, res) => {
  if (!process.env.STRIPE_WEBHOOK_SECRET) {
    console.log("STRIPE_WEBHOOK_SECRET is not set. Refusing webhook.");
    return res.sendStatus(500);
  }

  // Verify the signature against the raw body (kept in server.js).
  let event;
  try {
    event = stripe.webhooks.constructEvent(
      req.rawBody,
      req.headers["stripe-signature"],
      process.env.STRIPE_WEBHOOK_SECRET
    );
  } catch (err) {
    console.log(`Webhook signature verification failed: ${err.message}`);
    return res.sendStatus(400);
  }

  const eventType = event.type;
  const obj = event.data.object;
  console.log("event type: " + eventType + ", id: " + event.id);

  // Claim the event. If it is already in the table, we handled it before: skip it.
  try {
    await ProcessedStripeEvent.create({ eventId: event.id, type: eventType });
  } catch (err) {
    if (err.code === 11000) {
      console.log("Already processed " + event.id + ", skipping.");
      return res.sendStatus(200);
    }
    console.log(err);
    return res.sendStatus(500);
  }

  try {
    if (eventType === "customer.subscription.deleted") {
      // find user by stripe customer ID; update status to canceled
      await User.findOneAndUpdate(
        { stripeCustomerId: obj.customer },
        {
          stripePaymentStatus: obj.status,
          tokenCredits: 0,
          tokenMaxCredits: 0,
        }
      );
    }

    if (eventType === "invoice.finalized") {
      const subscription = await stripe.subscriptions.retrieve(obj.subscription);
      await User.findOneAndUpdate(
        { email: obj.customer_email },
        {
          stripeCustomerId: obj.customer,
          stripeSubscriptionId: obj.subscription,
          stripeCurrentSubscriptionStart: new Date(subscription.current_period_start * 1000),
          stripeCurrentSubscriptionEnd: new Date(subscription.current_period_end * 1000),
        }
      );
    }

    if (eventType === "checkout.session.completed") {
      console.log("Payment received: " + obj.id + ", amount " + obj.amount_subtotal);

      let tokenCredits;
      let tokenMaxCredits;
      let productID;

      if (obj.amount_subtotal === 5000) {
        tokenCredits = 500;
        tokenMaxCredits = 500;
        productID = process.env.PRODUCT_ID;
      }

      await User.findOneAndUpdate(
        { email: obj.customer_details.email },
        {
          stripeSessionId: obj.id,
          stripePaymentStatus: obj.payment_status,
          customerLevel: "early user",
          tokenCredits: tokenCredits,
          tokenMaxCredits: tokenMaxCredits,
          stripeProduct: productID,
        }
      );
    }
  } catch (err) {
    // Handling failed: release the claim so Stripe's retry can process it.
    console.log(err);
    await ProcessedStripeEvent.deleteOne({ eventId: event.id });
    return res.sendStatus(500);
  }

  res.sendStatus(200);
});

// * Module Export - keep at bottom

module.exports = app;
