# LawMarketing.ai backend (2021)

The backend for LawMarketing.ai, an app I built in 2021. A law firm fills in a short form, and the app writes Google ad titles, ad descriptions and blog titles for it with OpenAI's GPT-3. Firms sign in with Firebase and pay with Stripe.

## What's in it

- `server.js`: the Express server, plus a weekly job that deletes ads users didn't save.
- `routes/openAI/` and `routes/routes.js`: the ad and blog title generators (GPT-3, `davinci-instruct-beta`).
- `routes/functions/checkTokenCredits.js`: checks a firm has credits left before it generates.
- `routes/stripe.js`: checkout, the customer portal and the Stripe webhook.
- `routes/database.js` and `models/`: MongoDB with Mongoose (users and saved ads).
- `routes/functions/verifyToken.js`: checks the Firebase login on each request.
- `prebuild.js`: sets up the Google login key before the server starts (see the last section).

## Run it

```sh
npm install
cp .env.example .env    # fill in your own keys
npm start               # runs prebuild.js first, then the server
```

The Google login key goes in as one base64 setting. See the last section.

This is the 2021 code as I built it. It uses the GPT-3 era OpenAI API and older package versions.

## One detail: the Google key

Firebase needs a Google service account key. That's a JSON file with a private key inside. When I pasted it into Heroku's settings, the line breaks and quotes in it broke the value.

So I turned the whole file into one base64 string and saved it as one setting, `GOOGLE_CREDENTIALS_ENCODED`. Before the server starts, `prebuild.js` decodes it back into `config/google-credentials.json`. That file is in `.gitignore`, so it never gets committed.

To make the setting from your key file:

```sh
base64 -w0 google-credentials.json        # Linux
base64 -i google-credentials.json          # Mac
```

## License

MIT
