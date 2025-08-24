"use strict";
var __importDefault = (this && this.__importDefault) || function (mod) {
    return (mod && mod.__esModule) ? mod : { "default": mod };
};
Object.defineProperty(exports, "__esModule", { value: true });
exports.sendEmail = sendEmail;
exports.sendSms = sendSms;
const mail_1 = __importDefault(require("@sendgrid/mail"));
const twilio_1 = require("twilio");
const sendgridApiKey = process.env.SENDGRID_API_KEY;
if (sendgridApiKey)
    mail_1.default.setApiKey(sendgridApiKey);
const twilioSid = process.env.TWILIO_SID;
const twilioToken = process.env.TWILIO_TOKEN;
let twilioClient;
if (twilioSid && twilioToken)
    twilioClient = new twilio_1.Twilio(twilioSid, twilioToken);
async function sendEmail(to, subject, text) {
    if (!sendgridApiKey)
        return; // noop in dev
    await mail_1.default.send({ to, from: process.env.SENDGRID_FROM || "no-reply@example.com", subject, text });
}
async function sendSms(to, body) {
    if (!twilioClient)
        return; // noop in dev
    await twilioClient.messages.create({ to, from: process.env.TWILIO_FROM || "", body });
}
//# sourceMappingURL=notifications.js.map