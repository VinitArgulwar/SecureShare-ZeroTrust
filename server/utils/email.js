const nodemailer = require("nodemailer");

let transporter = null;

/**
 * Initializes and returns the Nodemailer transporter.
 * If SMTP credentials are not found in .env, generates a new Ethereal test account.
 */
const getTransporter = async () => {
    if (transporter) return transporter;

    const host = process.env.SMTP_HOST || "smtp.ethereal.email";
    const port = parseInt(process.env.SMTP_PORT) || 587;
    const user = process.env.SMTP_USER;
    const pass = process.env.SMTP_PASS;

    if (user && pass) {
        console.log(`[SMTP] Email service configured using custom host: ${host}:${port}`);
        transporter = nodemailer.createTransport({
            host,
            port,
            secure: port === 465,
            auth: {
                user,
                pass
            }
        });
    } else {
        console.log("[SMTP] No SMTP credentials found in .env. Generating Ethereal Test Account...");
        const testAccount = await nodemailer.createTestAccount();
        console.log(`[SMTP] Ethereal account generated: User: ${testAccount.user}`);
        transporter = nodemailer.createTransport({
            host: "smtp.ethereal.email",
            port: 587,
            secure: false,
            auth: {
                user: testAccount.user,
                pass: testAccount.pass
            }
        });
    }

    return transporter;
};

/**
 * Helper function to send email notifications.
 * @param {Object} options - Email options (to, subject, text, html).
 */
const sendMail = async ({ to, subject, text, html }) => {
    try {
        const mailTransporter = await getTransporter();
        const from = process.env.SMTP_USER || "noreply@secureshare.com";

        const info = await mailTransporter.sendMail({
            from: `"SecureShare Security" <${from}>`,
            to,
            subject,
            text,
            html
        });

        console.log(`[SMTP] Mail sent successfully. Message ID: ${info.messageId}`);
        const previewUrl = nodemailer.getTestMessageUrl(info);
        if (previewUrl) {
            console.log("\n=========================================");
            console.log(`📩 EMAIL PREVIEW URL: ${previewUrl}`);
            console.log("=========================================\n");
        }
        return info;
    } catch (error) {
        console.error("[SMTP] Error sending email:", error);
        throw error;
    }
};

module.exports = {
    sendMail
};
