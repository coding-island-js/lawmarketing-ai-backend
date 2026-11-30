require("dotenv").config();
const express = require("express");
const app = express();
const got = require("got");
const User = require("../../models/User");
const GPT3Ad = require("../../models/GPT3Ad");

const verifyToken = require("../functions/verifyToken.js");

app.use(express.json());

app.post("/generate-blog-titles", verifyToken, (req, res) => {
  (async () => {
    const practiceInput = req.body.practiceInput;
  //  const additionalInfoInput = req.body.additionalInfoInput;

    const userEmail = req.body.userEmail;

    const promptText =
      "Write some blog title for this firm based on the Practice Areas:\n###\nPractice Areas: Pedestrian Accident\nblog title:Pedestrian Problems: What to Do When You Get Hit by a Car as a Pedestrian?\n###\nPractice Areas: Car Accident\nblog title:How To Choose The Best Lawyer For A Car Accident Injury Claim?\n###\nPractice Areas: Slip and Fall\nblog title:7 Ways to Prevent Slip and Fall Accidents at Work.\n###\nPractice Areas: Slip and Fall\nblog title:Top 5 Questions You Should Ask Your Slip & Fall Lawyer.\n###\nPractice Areas: Wrongful Death\nblog title:What Do Wrongful Death Lawyers Do? Your Complete Guide?\n###\nPractice Areas: " +
      practiceInput + 
      "\nblog title:";

    const url =
      "https://api.openai.com/v1/engines/davinci-instruct-beta/completions";

    const randomTemperatureNumber = Math.random() * (0.75 - 0.5) + 0.5;

    const params = {
      prompt: promptText, //add adjectives; make it random; add a content filter
      temperature: randomTemperatureNumber,
      max_tokens: 30,
      top_p: 1,
      n: 3,
      frequency_penalty: 0.7,
      presence_penalty: 0.7,
      stop: ["###", ".", "?", "Practice Areas"],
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
          gpt3ToolSelection: "Blog Titles",
          gpt3Input: promptText,
          gpt3Output: response.choices[0].text,
          user: updateUser._id,
        },
        {
          gpt3ToolSelection: "Blog Titles",
          gpt3Input: promptText,
          gpt3Output: response.choices[1].text,
          user: updateUser._id,
        },
        {
          gpt3ToolSelection: "Blog Titles",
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
