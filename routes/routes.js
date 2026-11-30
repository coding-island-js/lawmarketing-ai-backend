require("dotenv").config();
const express = require("express");
const app = express();
const got = require("got");
const User = require("../models/User");
const GPT3Ad = require("../models/GPT3Ad");

const verifyToken = require("./functions/verifyToken");

app.use(express.json());

app.post("/generate-gad", verifyToken, (req, res) => {
  (async () => {
    const promptUserText = req.body.googleTitle;
    const userEmail = req.body.userEmail;
    console.log("User Text from " + userEmail + ": " + promptUserText);

    const promptText =
      "Write an ad for a law firm to run on Google:\n###\nAd Title: Orange County Dog Bite Attorney\nAd Description: No Recovery, No Fee. Hablamos Español. Get Samer on Your Side! More than 30 Years of Experience Combined. No Fee Unless We Win. Call 24/7. Se Habla Español.\n###\nAd Title: " +
      promptUserText +
      "\nAd Description:";
    const url =
      "https://api.openai.com/v1/engines/davinci-instruct-beta/completions";
    const params = {
      prompt: promptText, //add adjectives; make it random; add a content filter
      temperature: 0.5, //do a random number
      max_tokens: 40,
      top_p: 1,
      n: 3,
      frequency_penalty: 0.5,
      presence_penalty: 0.5,
      stop: ["###", "Ad Title:"],
    };
    const headers = {
      Authorization: "Bearer " + process.env.OPEN_AI_API_KEY,
    };

    try {
      const response = await got
        .post(url, { json: params, headers: headers })
        .json();
      // deduct 1 token from user's token count
      const updateUser = await User.findOneAndUpdate(
        { email: userEmail },
        { $inc: { tokenCredits: -1 } },
        {
          new: true, // this returns the User object with the updated value
        }
      );

      // save GPT3 results from OpenAI to DB
      const gptResponseArray = [
        {
          gpt3ToolSelection: "Google Ads Description",
          gpt3Input: promptUserText,
          gpt3Output: response.choices[0].text,
          user: updateUser._id,
        },
        {
          gpt3ToolSelection: "Google Ads Description",
          gpt3Input: promptUserText,
          gpt3Output: response.choices[1].text,
          user: updateUser._id,
        },
        {
          gpt3ToolSelection: "Google Ads Description",
          gpt3Input: promptUserText,
          gpt3Output: response.choices[2].text,
          user: updateUser._id,
        },
      ];

      await GPT3Ad.insertMany(gptResponseArray)
        .then(function (docs) {
          //    console.log("saved results: " + docs);
          const sendJSON = {
            docs: docs,
            user: updateUser,
          };
          res.send(sendJSON);
        })
        .catch(function (err) {
          response.status(500).send(err);
        });
    } catch (err) {
      console.log(err);
    }
  })();
});

//update gpt3 ads to favorite

app.patch("/save-results", async (req, res) => {
  try {
    await GPT3Ad.findByIdAndUpdate(req.body.resultsID, {
      gpt3Saved: req.body.saveResults,
      gpt3Output: req.body.updatedResults,
    });
    console.log("gpt3 results have been updated...i think");
    res.send("results have been updated");
  } catch (error) {
    res.status(500).send(error);
  }
});

//  get user saved results
app.get("/get-user-saved-results/:userId", async (req, res) => {
  try {
    const getUserSavedResults = await GPT3Ad.find({
      user: req.params.userId,
      gpt3Saved: "saved",
    });
    res.send(getUserSavedResults);
  } catch (error) {
    res.status(500).send(error);
  }
});

// * ============================================ functions

module.exports = app;
