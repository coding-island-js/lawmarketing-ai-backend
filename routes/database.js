require("dotenv").config();
const express = require("express");
const app = express();
const User = require("../models/User");

const verifyToken = require("./functions/verifyToken.js");

app.use(express.json());

// * add new user
app.post("/new-user", verifyToken, async (req, res) => {
  console.log("after verify");
  User.exists({ email: req.body.email }, function (err, result) {
    if (result === false) {
      // * user not in DB; create new user
      let newUserBody = req.body; // * create variable to hold the email and access token from client browser
      newUserBody["tokenCredits"] = 10;
      newUserBody["tokenMaxCredits"] = 10;
      newUserBody["stripeProduct"] = "Free Plan";
      newUserBody["stripePaymentStatus"] = "no paid plan";
      newUserBody["customerLevel"] = "no plan";
      console.log(
        "database.js(ln 19): post api new user to DB: " +
          JSON.stringify(newUserBody)
      );
      const user = new User(newUserBody); // * save to user constant variable
      console.log("user object: " + user);
      try {
        user.save(); // * save to mongoDB
        res.status(200).send(user);
      } catch (error) {
        res.status(500).send(error);
      }
    } else if (result === true) {
      // * if user exists then do nothing and treat it like a normal login
      // * send user stripeStatus to see if user paid or not. it is being sent to client from server/DB
      console.log("user exists: " + result);
      console.log("access token: " + req.body.accessFirebaseToken);
      User.findOne({ email: req.body.email }, function (err, docs) {
        if (err) {
          res.status(500).send(error);
        } else {
          console.log(req.body.email + " " + docs.stripePaymentStatus);
          res.status(200).send(docs);
        }
      });
    } else if (err) {
      console.log("database.js(ln 41): error happened in user exists function");
      res.send(err);
    }
  });
});

// # update user
app.patch("/save-user-payment-status/:id", async (req, res) => {
  try {
    req.body["tokenCredits"] = 300; // # adding 300 tokens for user paid plan
    req.body["customerLevel"] = "plan-OG"; // # customer level to "plan-OG" = means that the customer was an early customer in the first year
    const saveUser = await User.findByIdAndUpdate(req.params.id, req.body);
    await saveUser.save();
    res.send(saveUser);
  } catch (error) {
    res.status(500).send(error);
  }
});

// # get user from DB and send to client. using email to find
app.get("/get-user/:email", async (req, res) => {
  try {
    const getUser = await User.findOne({ email: req.params.email });
    res.send(getUser);
  } catch (error) {
    res.status(500).send(error);
  }
});

// * ============================================ functions

module.exports = app;
