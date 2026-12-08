import "../src/config/env.js";
import { sendMail } from "../src/services/mailService.js";

await sendMail({
  to: "estharstephen@gmail.com",
  subject: "TAM test email",
  text: "If you can read this, email sending works.",
});

console.log("Test email sent. Check the inbox and spam folder.");
process.exit(0);