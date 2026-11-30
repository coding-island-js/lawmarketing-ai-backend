// * Firebase Google Account for verifying Firebase Auth Token for server side API calls
const admin = require("firebase-admin");
const serviceAccount = require("../../config/google-credentials.json");

admin.initializeApp({ credential: admin.credential.cert(serviceAccount) });

// # firebase verify auth token
async function verifyToken(req, res, next) {
  // Token comes from the client app
  admin
    .auth()
    .verifyIdToken(req.body.accessFirebaseToken)
    .then((decodedToken) => {
      console.log("before error");
      const uid = decodedToken.uid;
      console.log("uid: " + uid);
      // ...
      next();
    })
    .catch((error) => {
      // Handle error
      console.log("verify token error: " + error);
      //return false;
      return res.sendStatus(403);
    });
}

module.exports = verifyToken;
