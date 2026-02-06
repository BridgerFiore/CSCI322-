/**
 * Import function triggers from their respective submodules:
 *
 * const {onCall} = require("firebase-functions/v2/https");
 * const {onDocumentWritten} = require("firebase-functions/v2/firestore");
 *
 * See a full list of supported triggers at https://firebase.google.com/docs/functions
 */

import axios from 'axios';

const {setGlobalOptions} = require("firebase-functions");
const {onRequest} = require("firebase-functions/https");
const logger = require("firebase-functions/logger");
const Alexa = require('ask-sdk-core');
require('dotenv').config();


// For cost control, you can set the maximum number of containers that can be
// running at the same time. This helps mitigate the impact of unexpected
// traffic spikes by instead downgrading performance. This limit is a
// per-function limit. You can override the limit for each function using the
// `maxInstances` option in the function's options, e.g.
// `onRequest({ maxInstances: 5 }, (req, res) => { ... })`.
// NOTE: setGlobalOptions does not apply to functions using the v1 API. V1
// functions should each use functions.runWith({ maxInstances: 10 }) instead.
// In the v1 API, each function can only serve one request per container, so
// this will be the maximum concurrent request count.
setGlobalOptions({ maxInstances: 10 });

// Create and deploy your first functions
// https://firebase.google.com/docs/functions/get-started

exports.helloWorld = onRequest((request, response) => {
  logger.info("Hello logs!", {structuredData: true});
  response.send("Hello from Firebase!");
});

exports.alexaSkill = onRequest(async (request, response) => {
try {
// Alexa sends a POST request. The SDK processes the request body and returns the JSON response.
const responseEnvelope = await skillBuilder.invoke(request.body);
response.send(responseEnvelope);
} catch (error) {
console.error(error);
response.status(500).send('Error processing the Alexa request');
}
});


const LaunchRequestHandler = {
canHandle(handlerInput) {
return Alexa.getRequestType(handlerInput.requestEnvelope) === 'LaunchRequest';
},
handle(handlerInput) {
const speakOutput = 'Welcome to My Skill. Ask me for a fact.';
return handlerInput.responseBuilder
.speak(speakOutput)
.reprompt(speakOutput)
.getResponse();
}
}

const GetFactIntentHandler = {
canHandle(handlerInput) {
return Alexa.getRequestType(handlerInput.requestEnvelope) === 'IntentRequest'
&& Alexa.getIntentName(handlerInput.requestEnvelope) === 'GetFactIntent';
},
handle(handlerInput) {
const facts = [
'A bolt of lightning contains enough energy to toast 100,000 slices of bread.',
'You can’t hum while holding your nose.',
'The total weight of ants on Earth once equaled the total weight of all humans.',
'Wombat poop is cube-shaped.'
];
const randomFact = facts[Math.floor(Math.random() * facts.length)];
return handlerInput.responseBuilder
.speak(randomFact)
.getResponse();
}
};

const CancelAndStopIntentHandler = {
canHandle(handlerInput) {
return Alexa.getRequestType(handlerInput.requestEnvelope) === 'IntentRequest'
&& (Alexa.getIntentName(handlerInput.requestEnvelope) === 'AMAZON.CancelIntent'
|| Alexa.getIntentName(handlerInput.requestEnvelope) === 'AMAZON.StopIntent');
},
handle(handlerInput) {
return handlerInput.responseBuilder
.speak('Goodbye!')
.getResponse();
}
};

const ErrorHandler = {
canHandle() { return true; },
handle(handlerInput, error) {
console.error(`Error: ${error.message}`);
return handlerInput.responseBuilder
.speak('Sorry, I had trouble connecting to my Firebase brain.')
.getResponse();
}
};

// Create the SDK instance
const skillBuilder = Alexa.SkillBuilders.custom()
.addRequestHandlers(
LaunchRequestHandler,
GetFactIntentHandler,
CancelAndStopIntentHandler
)
.addErrorHandlers(ErrorHandler)
.create();

const axios = require("axios");
const admin = require("firebase-admin");
const { onSchedule } = require("firebase-functions/v2/scheduler");

admin.initializeApp({
  apiKey: process.env.APIKEY,
  authDomain: process.env.AUTHDOMAIN,
  projectId: process.env.PROJECTID,
  storageBucket: process.env.STORAGEBUCKET,
  messagingSenderId: process.env.MESSAGINGSENDERID,
  appId: process.env.APPID,
});

const db = admin.firestore();

// Firestore document
const docRef = db.collection("Weather").doc("Missoula");

// Scheduled every hour
exports.pubsub = onSchedule("0 * * * *", async (event) => {

  try {

    const response = await axios.get(
      "https://api.weatherstack.com/current",
      {
        params: {
          access_key: process.env.WEATHERAPIKEY,
          query: "Missoula"
        }
      }
    );

    const apiResponse = response.data;

    await docRef.set({
      current: apiResponse,
      updatedAt: admin.firestore.FieldValue.serverTimestamp()
    });

    console.log("Weather updated");

  } catch (error) {
    console.error(error);
  }

});
