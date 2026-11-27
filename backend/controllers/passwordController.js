const crypto = require("crypto");
const bcrypt = require("bcryptjs");
const User = require("../models/User");
const sendResetCode = require("../config/mailer");

// Réponse générique pour ne pas révéler si l'e-mail existe
const genericMessage =
  "Si un compte correspond à cette adresse, un code de réinitialisation vient d'être envoyé.";

// Demander un code de réinitialisation
exports.forgotPassword = async (req, res) => {
  try {
    const email = String(req.body.email || "").trim().toLowerCase();

    if (!email) {
      return res.status(400).json({
        message: "Veuillez saisir votre adresse e-mail.",
      });
    }

    const user = await User.findOne({ email });

    if (!user) {
      return res.status(200).json({ message: genericMessage });
    }

    // Code aléatoire de 6 chiffres
    const code = crypto.randomInt(100000, 1000000).toString();

    // On ne stocke jamais le code en clair
    const codeHash = crypto
      .createHash("sha256")
      .update(code)
      .digest("hex");

    user.resetPasswordCodeHash = codeHash;
    user.resetPasswordExpires = new Date(Date.now() + 15 * 60 * 1000);

    await user.save();

    try {
      await sendResetCode(email, code);
    } catch (emailError) {
      console.error("Erreur envoi e-mail :", emailError);

      // Invalider le code si l'envoi échoue
      user.resetPasswordCodeHash = null;
      user.resetPasswordExpires = null;
      await user.save();
    }

    return res.status(200).json({ message: genericMessage });
  } catch (error) {
    console.error("FORGOT PASSWORD ERROR:", error);

    return res.status(500).json({
      message: "Une erreur est survenue. Veuillez réessayer.",
    });
  }
};

// Vérifier le code et modifier le mot de passe
exports.resetPassword = async (req, res) => {
  try {
    const email = String(req.body.email || "").trim().toLowerCase();
    const code = String(req.body.code || "").trim();
    const newPassword = req.body.newPassword;

    if (!email || !code || !newPassword) {
      return res.status(400).json({
        message: "Tous les champs sont obligatoires.",
      });
    }

    if (!/^\d{6}$/.test(code)) {
      return res.status(400).json({
        message: "Le code doit contenir exactement 6 chiffres.",
      });
    }

    if (typeof newPassword !== "string" || newPassword.length < 8) {
      return res.status(400).json({
        message: "Le mot de passe doit contenir au moins 8 caractères.",
      });
    }

    const codeHash = crypto
      .createHash("sha256")
      .update(code)
      .digest("hex");

    // Hachage du nouveau mot de passe
    const hashedPassword = await bcrypt.hash(newPassword, 10);

    // La mise à jour est conditionnée à la validité du code.
    // Elle invalide aussi le code : il ne peut servir qu'une fois.
    const updatedUser = await User.findOneAndUpdate(
      {
        email,
        resetPasswordCodeHash: codeHash,
        resetPasswordExpires: { $gt: new Date() },
      },
      {
        $set: { password: hashedPassword },
        $unset: {
          resetPasswordCodeHash: "",
          resetPasswordExpires: "",
        },
      },
      { new: true }
    );

    if (!updatedUser) {
      return res.status(400).json({
        message: "Code incorrect ou expiré. Veuillez recommencer.",
      });
    }

    return res.status(200).json({
      message: "Votre mot de passe a été modifié avec succès.",
    });
  } catch (error) {
    console.error("RESET PASSWORD ERROR:", error);

    return res.status(500).json({
      message: "Une erreur est survenue. Veuillez réessayer.",
    });
  }
};