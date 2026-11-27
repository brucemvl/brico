const nodemailer = require("nodemailer");

const transporter = nodemailer.createTransport({
  service: "gmail",
  auth: {
    user: process.env.EMAIL_USER,
    pass: process.env.EMAIL_PASS,
  },
});

const sendResetCode = async (email, code) => {
  await transporter.sendMail({
    from: `"Briconnect" <${process.env.EMAIL_USER}>`,
    to: email,
    subject: "Réinitialisation de votre mot de passe Briconnect",
    text: `Votre code de réinitialisation est : ${code}. Il est valable pendant 15 minutes.`,
    html: `
      <div style="font-family:Arial,sans-serif;max-width:500px;margin:auto;padding:25px;">
        <h2 style="color:#0D9488;">Briconnect</h2>
        <h3>Réinitialisation de votre mot de passe</h3>
        <p>Vous avez demandé à réinitialiser votre mot de passe.</p>
        <p>Voici votre code de vérification :</p>
        <div style="font-size:32px;font-weight:bold;letter-spacing:8px;
                    color:#0D9488;padding:15px 0;">
          ${code}
        </div>
        <p>Ce code est valable pendant <strong>15 minutes</strong>.</p>
        <p>Si vous n'êtes pas à l'origine de cette demande, ignorez cet e-mail.</p>
        <p style="color:#777;font-size:12px;">L'équipe Briconnect</p>
      </div>
    `,
  });
};

module.exports = sendResetCode;