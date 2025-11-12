import twilio from "twilio";

const client = twilio(
  process.env.TWILIO_ACCOUNT_SID,
  process.env.TWILIO_AUTH_TOKEN
);

export const sendSmsAlert = async (imageUrl) => {
  try {
    const to = process.env.CLIENT_PHONE_NUMBER;

    // Shortened alert body (under 160 chars for trial limit)
    let body = `⚠️ Metal Detected!
Check image: ${imageUrl}`;

    // Trim if message too long for Twilio trial (safe limit: ~150 chars)
    if (body.length > 150) {
      body = body.slice(0, 147) + "...";
    }

    // Use messaging service SID (auto-selects correct route)
    const message = await client.messages.create({
      body,
      messagingServiceSid: process.env.TWILIO_MESSAGING_SERVICE_SID,
      to,
    });

    console.log(`✅ SMS sent successfully to ${to}. SID: ${message.sid}`);
  } catch (error) {
    console.error("❌ Failed to send SMS alert:", error.message);
  }
};
