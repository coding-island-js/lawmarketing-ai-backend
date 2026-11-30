// server setup
require("dotenv").config();
const express = require("express");
const cors = require("cors");
const mongoose = require("mongoose");
const schedule = require("node-schedule");
const GPT3Ad = require("./models/GPT3Ad");

// create router
const router = require("./routes/routes.js");

// create generateGoogleAdTitleRouter
const generateGoogleAdTitleRouter = require("./routes/openAI/generate-gad-title.js");

const generateGoogleAdDescriptionRouter = require("./routes/openAI/generate-gad-description.js");

const generateBlogTitlesRouter = require("./routes/openAI/generate-blog-titles.js");

// create stripe router
const stripe = require("./routes/stripe.js");

// create database router for database CRUD apis
const database = require("./routes/database.js");

const app = express();

// Parse JSON, but keep the exact raw bytes for the Stripe webhook.
// Stripe signs the raw body, so the signature check needs it unchanged.
app.use(
  express.json({
    verify: (req, res, buf) => {
      if (req.originalUrl.startsWith("/webhook")) {
        req.rawBody = buf;
      }
    },
  })
);

/*
app.use(
  cors({
    origin: [
     // "http://localhost:5501", // comment out when in production
    //  "http://localhost:5500", // comment out when in production
      "https://lawmarketingai.netlify.app/",
      "https://app-lawmarketingai.netlify.app/",
      "https://api.stripe.com/",
      "https://dashboard.stripe.com/",
      "https://files.stripe.com/",
      "https://js.stripe.com/",
      "https://m.stripe.com/",
      "https://m.stripe.network/",
      "https://q.stripe.com/",
      "https://verify.stripe.com/",
      "https://stripe.com/",
      "https://checkout.stripe.com/",
    ],
  })
);

*/

app.use(
  cors({
    origin: "*",
  })
);

app.use(router);

app.use(generateGoogleAdTitleRouter);

app.use(generateGoogleAdDescriptionRouter);

app.use(generateBlogTitlesRouter);

app.use(stripe);

app.use(database);

// connect to mongoDB atlas

const dbURL = process.env.DATABASE_URL;

mongoose
  .connect(dbURL, {
    useUnifiedTopology: true,
    useNewUrlParser: true,
    useFindAndModify: false,
    useCreateIndex: true,
  })
  .then(() => console.log("mongoDB atlas connected..."))
  .catch((err) => console.log(err));

//cron job schedule
const rule = new schedule.RecurrenceRule();
rule.dayOfWeek = 4; // 0 (sunday) - 6 (saturday)
rule.hour = 13; // delete at the hour; ex: 14 is delete at 2pm local time
rule.minute = 04; // delete at the min; ex: 30 is delete at 30 min at the hour
//rule.tz = "Etc/UTC";

const job = schedule.scheduleJob(rule, function () {
  console.log("The answer to life, the universe, and everything!");
  GPT3Ad.deleteMany({ gpt3Saved: "un-save" })
    .then(function () {
      console.log("Data deleted"); // Success
    })
    .catch(function (error) {
      console.log(error); // Failure
    });
});

// start server

const port = process.env.PORT;

app.listen(port || 8080, () => {
  console.log("all systems are a go on port " + port);
});
