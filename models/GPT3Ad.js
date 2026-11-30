const mongoose = require("mongoose");

const gpt3AdSchema = new mongoose.Schema(
  {
    gpt3ToolSelection: {
      type: String,
      required: true,
    },
    gpt3Input: {
      type: String,
      required: true,
    },
    gpt3Output: {
      type: String,
      required: true,
    },
    gpt3Saved: {
      type: String,
      default: "un-save",
      required: true,
    },
    user: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "User",
      required: true,
    },
  },
  { timestamps: true }
);

mongoose.pluralize(null);

const gpt3Ad = mongoose.model("GPT3Ad", gpt3AdSchema);
module.exports = gpt3Ad;
