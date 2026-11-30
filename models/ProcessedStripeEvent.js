const mongoose = require("mongoose");

// One row per Stripe webhook event we have handled.
// The unique eventId stops the same event (Stripe retries, replays) from adding credits twice.
const ProcessedStripeEventSchema = new mongoose.Schema({
  eventId: {
    type: String,
    required: true,
    unique: true,
  },
  type: {
    type: String,
    required: true,
  },
  processedAt: {
    type: Date,
    default: Date.now,
  },
});

module.exports = mongoose.model("ProcessedStripeEvent", ProcessedStripeEventSchema);
