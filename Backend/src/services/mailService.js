import nodemailer from "nodemailer";

const port = Number(process.env.MAIL_PORT || 465);

// Only set up a real mail sender if MAIL_HOST is filled in in .env
const transporter = process.env.MAIL_HOST
  ? nodemailer.createTransport({
      host: process.env.MAIL_HOST,
      port,
      secure: port === 465,
      auth: { user: process.env.MAIL_USER, pass: process.env.MAIL_PASS },
    })
  : null;

// Without a mail host, the message prints in the terminal instead of being sent
export async function sendMail({ to, subject, text }) {
  if (!transporter) {
    console.log(`\n[DEV EMAIL] To: ${to}\nSubject: ${subject}\n${text}\n`);
    return;
  }

  await transporter.sendMail({
    from: process.env.MAIL_FROM,
    to,
    subject,
    text,
  });
}