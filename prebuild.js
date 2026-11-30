require("dotenv").config();
const fs = require("fs");

// create directory
const configDir = "./config";

if (!fs.existsSync(configDir)) {
  fs.mkdirSync(configDir);
}

const buff = Buffer.from(process.env.GOOGLE_CREDENTIALS_ENCODED, "base64");

const googleCredentialsJSON = buff.toString("utf-8");

fs.writeFileSync(configDir + "/google-credentials.json", googleCredentialsJSON);
