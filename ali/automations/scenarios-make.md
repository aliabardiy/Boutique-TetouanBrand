# Automatisations TetouanBrand (Make / n8n)

Le TD demande au moins **deux** automatisations. Voici les scénarios prêts à présenter, même avant le branchement e-mail réel.

## 1. Alerte rupture de stock

- **Quand :** un document `produits` est mis à jour et `stock < 5`
- **Action :** e-mail ou Telegram au gérant avec le nom du produit et la quantité restante
- **Gain :** plus de rupture découverte trop tard

### Make
1. Module **Firebase / Watch documents** ou webhook depuis Cloud Function
2. Filtre : `stock` inférieur à 5
3. Module **Email** ou **Telegram** vers le gérant

### n8n
1. Trigger Firestore ou Cron toutes les 15 min
2. Nœud IF `stock < 5`
3. Nœud Gmail / Telegram

## 2. Confirmation client

- **Quand :** une nouvelle commande apparaît dans `commandes`
- **Action :** envoyer le numéro, le montant et le délai estimé (2 à 4 jours)
- **Gain :** le gérant n'écrit plus chaque confirmation à la main

## 3. Bonus déjà intégré dans la boutique

Si le total est **≥ 400 MAD** ou si la commande arrive **entre 23h et 6h**, le statut passe à **À vérifier**. Le gérant le voit dans le tableau de bord avant d'expédier.

## Prototype immédiat (sans Make)

Tant que SMTP n'est pas branché :
- l'espace gérant affiche les stocks bas en rouge
- la page merci affiche le récapitulatif client
- les Cloud Functions dans `automations/functions/index.js` sont prêtes à déployer
