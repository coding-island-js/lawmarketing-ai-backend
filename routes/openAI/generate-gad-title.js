require("dotenv").config();
const express = require("express");
const app = express();
const got = require("got");
const User = require("../../models/User");
const GPT3Ad = require("../../models/GPT3Ad");

const checkTokenCredits = require("../functions/checkTokenCredits");

const verifyToken = require("../functions/verifyToken.js");

app.use(express.json());

app.post("/generate-gad-title", verifyToken, checkTokenCredits, (req, res) => {
  // console.log("back to post function");
  (async () => {
    const lawFirmInput = req.body.lawFirmInput;
    const practiceInput = req.body.practiceInput;
    const cityInput = req.body.cityInput;
    //    const stateInput = req.body.stateInput;
    const consultationInput = req.body.consultationInput;
    const paymentInput = req.body.paymentInput;
    //    const phoneInput = req.body.phoneInput;
    const additionalInfoInput = req.body.additionalInfoInput;

    const userEmail = req.body.userEmail;
    // console.log("User Text from " + userEmail + ": " + promptUserText);

    const promptText =
      "Write an ad title based on the description for a law firm to run on Google:\n###\nLaw Firm: Smith and Jones\nPractice Areas: Dog Bite\nPayment: No Fees Until We Win\nCity or State: Los Angeles\nConsultation: Free\n###\nGoogle Ad Title: Los Angeles Dog Bite Attorney - If We Don't Win, You Don't Pay\n###\nLaw Firm: " +
      lawFirmInput +
      "\nPractice Areas: " +
      practiceInput +
      "\nCity: " +
      cityInput +
      "\nConsultation: " +
      consultationInput +
      "\nNo Fees Until We Win: " +
      paymentInput +
      "\nAdditional Info: " +
      additionalInfoInput +
      "\n###\nGoogle Ad Title:";

    const url =
      "https://api.openai.com/v1/engines/davinci-instruct-beta/completions";

    const randomTemperatureNumber = Math.random() * (0.75 - 0.5) + 0.5;

    const params = {
      prompt: promptText, //add adjectives; make it random; add a content filter
      temperature: randomTemperatureNumber,
      max_tokens: 40,
      top_p: 1,
      n: 3,
      frequency_penalty: 0.7,
      presence_penalty: 0.7,
      stop: ["###", "Write"],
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
          gpt3ToolSelection: "Google Ads Title",
          gpt3Input: promptText,
          gpt3Output: response.choices[0].text,
          user: updateUser._id,
        },
        {
          gpt3ToolSelection: "Google Ads Title",
          gpt3Input: promptText,
          gpt3Output: response.choices[1].text,
          user: updateUser._id,
        },
        {
          gpt3ToolSelection: "Google Ads Title",
          gpt3Input: promptText,
          gpt3Output: response.choices[2].text,
          user: updateUser._id,
        },
      ];

      await GPT3Ad.insertMany(gptResponseArray)
        .then(function (docs) {
          //  console.log("saved results: " + docs);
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

// * ============================================ functions

module.exports = app;

/*


*/
