async function checkTokenCredits(req, res, next) {
  // check token credits if <= 0 (zero) then send message that they are out of tokens.
  const userEmail = req.body.userEmail;

  const User = require("../../models/User");

  try {
    const getUser = await User.findOne({ email: userEmail });
    if (getUser.tokenCredits <= 0) {
      console.log("out of tokens " + getUser.tokenCredits);
      res.sendStatus(402);
      console.log("sent status of test");
      //  return error;
    }
    if (getUser.tokenCredits > 0) {
      console.log("tokens: " + getUser.tokenCredits);
      next();
    }
  } catch (error) {
    res.status(500).send(error);
  }
}

module.exports = checkTokenCredits;
