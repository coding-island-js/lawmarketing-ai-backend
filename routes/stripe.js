require("dotenv").config();
const express = require("express");
const app = express();
const User = require("../models/User");
//const path = require("path");
const stripe = require("stripe")(process.env.STRIPE_SECRET_KEY);

/*
app.use(
  express.json({
    // We need the raw body to verify webhook signatures.
    // Let's compute it only when hitting the Stripe webhook endpoint.
    verify: function (req, res, buf) {
      if (req.originalUrl.startsWith("/webhook")) {
        req.rawBody = buf.toString();
      }
    },
  })
);
*/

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
app.post("/webhook", async (req, res) => {
  let data;
  let eventType;

  data = req.body.data;
  eventType = req.body.type;
  console.log("event type: " + eventType);
  // Check if webhook signing is configured.
  /*
  if (process.env.STRIPE_WEBHOOK_SECRET) {
    // Retrieve the event by verifying the signature using the raw body and secret.
    let event;
    let signature = req.headers["stripe-signature"];
    try {
      event = stripe.webhooks.constructEvent(
        req.rawBody,
        signature,
        process.env.STRIPE_WEBHOOK_SECRET
      );
    } catch (err) {
      console.log(`⚠️  Webhook signature verification failed.`);
      return res.sendStatus(400);
    }
    // Extract the object from the event.
    data = event.data;
    eventType = event.type;
  } else {
    // Webhook signing is recommended, but if the secret is not configured in `config.js`,
    // retrieve the event data directly from the request body.
    data = req.body.data;
    eventType = req.body.type;
  }
  */

  if (eventType === "customer.subscription.deleted") {
    console.log("customer subscription updated!!!");
    console.log("customer id: " + req.body.data.object.customer);
    console.log("status: " + req.body.data.object.status);

    //find user by stripe customer ID; update status to canceled
    const updateUser = await User.findOneAndUpdate(
      { stripeCustomerId: req.body.data.object.customer },
      {
        stripePaymentStatus: req.body.data.object.status,
        tokenCredits: 0,
        tokenMaxCredits: 0,
      }
    );
    if (updateUser != null) {
      await updateUser.save();
    }
  }

  if (eventType === "invoice.finalized") {
    console.log("invoice finalized!!!!");
    console.log("customer email: " + req.body.data.object.customer_email);
    console.log("customer id: " + req.body.data.object.customer);
    console.log("subscription id: " + req.body.data.object.subscription);

    const subscription = await stripe.subscriptions.retrieve(
      req.body.data.object.subscription
    );

    let newStartDate = new Date(subscription.current_period_start * 1000);
    let newEndDate = new Date(subscription.current_period_end * 1000);
    console.log("subscription start: " + newStartDate);
    console.log("subscription end: " + newEndDate);

    const updateUser = await User.findOneAndUpdate(
      { email: req.body.data.object.customer_email },
      {
        stripeCustomerId: req.body.data.object.customer,
        stripeSubscriptionId: req.body.data.object.subscription,
        stripeCurrentSubscriptionStart: newStartDate,
        stripeCurrentSubscriptionEnd: newEndDate,
      }
    );
    if (updateUser != null) {
      await updateUser.save();
    }
  }

  if (eventType === "checkout.session.completed") {
    console.log("🔔  Payment received!");
    console.log("event: " + req.body.type);
    console.log("email: " + req.body.data.object.customer_details.email);
    console.log("id: " + req.body.data.object.id);
    console.log("payment status: " + req.body.data.object.payment_status);
    console.log("amount: " + req.body.data.object.amount_subtotal);

    let tokenCredits;
    let tokenMaxCredits;
    let productID;

    if (req.body.data.object.amount_subtotal === 5000) {
      tokenCredits = 500;
      tokenMaxCredits = 500;
      productID = process.env.PRODUCT_ID;
    }

    const updateUser = await User.findOneAndUpdate(
      { email: req.body.data.object.customer_details.email },
      {
        stripeSessionId: req.body.data.object.id,
        stripePaymentStatus: req.body.data.object.payment_status,
        customerLevel: "early user",
        tokenCredits: tokenCredits,
        tokenMaxCredits: tokenMaxCredits,
        stripeProduct: productID,
      }
    );
    if (updateUser != null) {
      await updateUser.save();
    }
  }
  res.sendStatus(200);
});

// * Module Export - keep at bottom

module.exports = app;
