/**
 * Firebase Cloud Functions — TetouanBrand
 *
 * Déploiement (après `npm i -g firebase-tools` et `firebase login`) :
 *   cd automations/functions
 *   npm init -y
 *   npm i firebase-admin firebase-functions nodemailer
 *   firebase deploy --only functions
 *
 * Variables à configurer :
 *   GERANT_EMAIL, SMTP_HOST, SMTP_USER, SMTP_PASS
 *
 * Ces fonctions couvrent les 2 automatisations obligatoires du projet :
 * 1) alerte stock < 5
 * 2) confirmation client à chaque nouvelle commande
 * Bonus : marquage déjà fait côté boutique si montant >= 400 MAD ou commande de nuit.
 */

const { onDocumentUpdated, onDocumentCreated } = require("firebase-functions/v2/firestore");
const { initializeApp } = require("firebase-admin/app");
const nodemailer = require("nodemailer");

initializeApp();

const LOW_STOCK = 5;

function transporter() {
  return nodemailer.createTransport({
    host: process.env.SMTP_HOST,
    port: 587,
    auth: {
      user: process.env.SMTP_USER,
      pass: process.env.SMTP_PASS,
    },
  });
}

exports.alerteStockBas = onDocumentUpdated("produits/{produitId}", async (event) => {
  const before = event.data.before.data();
  const after = event.data.after.data();
  if (!before || !after) return;
  if (!(before.stock >= LOW_STOCK && after.stock < LOW_STOCK)) return;

  const to = process.env.GERANT_EMAIL;
  if (!to) {
    console.log("Alerte stock", after.nom, after.stock);
    return;
  }

  await transporter().sendMail({
    from: process.env.SMTP_USER,
    to,
    subject: `Stock bas : ${after.nom}`,
    text: `Le produit ${after.nom} est passé à ${after.stock} unités. Merci de réapprovisionner.`,
  });
});

exports.confirmationCommande = onDocumentCreated("commandes/{commandeId}", async (event) => {
  const order = event.data.data();
  if (!order) return;

  const recap = [
    `Commande ${event.params.commandeId}`,
    `Client : ${order.client}`,
    `Montant : ${order.total} MAD`,
    `Statut : ${order.statut}`,
    "Délai estimé : 2 à 4 jours ouvrés.",
  ].join("\n");

  if (order.email) {
    await transporter().sendMail({
      from: process.env.SMTP_USER,
      to: order.email,
      subject: "Confirmation de votre commande TetouanBrand",
      text: recap,
    });
  }

  if (order.anomalie && process.env.GERANT_EMAIL) {
    await transporter().sendMail({
      from: process.env.SMTP_USER,
      to: process.env.GERANT_EMAIL,
      subject: `Commande à vérifier ${event.params.commandeId}`,
      text: recap,
    });
  }
});
