const mongoose = require("mongoose");

const UserSchema = new mongoose.Schema(
  {
    email: {
      type: String,
      required: true,
      unique: true,
    },
    dateCreated: {
      type: Date,
      default: Date.now,
    },
    displayName: {
      type: String,
      required: false,
    },
    tokenCredits: {
      type: Number,
      required: false,
    },
    tokenMaxCredits: {
      type: Number,
      required: false,
    },
    customerLevel: {
      type: String,
      required: false,
    },
    stripeCustomerId: {
      type: String,
      required: false,
    },
    stripeBillingEmail: {
      type: String,
      required: false,
    },
    stripeSessionId: {
      type: String,
      required: false,
    },
    stripeSubscriptionId: {
      type: String,
      required: false,
    },
    stripeCurrentSubscriptionStart: {
      type: String,
      required: false,
    },
    stripeCurrentSubscriptionEnd: {
      type: String,
      required: false,
    },
    stripePaymentStatus: {
      type: String,
      required: false,
    },
    stripeProduct: {
      type: String,
      required: false,
    },
  },
  { timestamps: true }
);

mongoose.pluralize(null);

const User = mongoose.model("User", UserSchema);
module.exports = User;
