# Note de synthèse — TetouanBrand

**Projet final · Master Entrepreneuriat & E-Commerce**  
**Marque :** TetouanBrand, cosmétiques naturels à Tétouan  
**Objet :** créer, déployer, référencer et automatiser une boutique e-commerce avec l'IA

---

## 1. Problématique de gestion

TetouanBrand vend des produits artisanaux de qualité : huile d'argan, savon beldi, ghassoul, eau de rose, soins visage et coffrets hammam. La demande existe déjà, surtout via Instagram et WhatsApp. Le blocage n'est donc pas le produit, c'est l'organisation.

Trois problèmes concrets structurent le projet.

**Pilotage des commandes.** Les messages arrivent sur plusieurs canaux. Une commande peut être lue, oubliée, puis préparée en retard. Le client relance, le gérant perd du temps, et la marque paraît moins fiable.

**Stocks non suivis.** Sans fichier unique, le stock est une estimation. Un produit peut être vendu deux fois alors qu'il n'en reste qu'un. Les ruptures se découvrent au moment de préparer le colis.

**Visibilité et tâches répétitives.** La marque dépend des réseaux sociaux. Elle n'a pas de pages indexables sur Google. Chaque confirmation client et chaque texte produit sont rédigés à la main, plusieurs heures par semaine.

Le MVP répond à ces trois points : une boutique unique, une base de commandes et de stocks, des pages SEO, et deux automatisations prioritaires.

Les indicateurs retenus sont le panier moyen, le taux de conversion et le délai de traitement des commandes. Ils sont simples à expliquer en soutenance et directement liés à la gestion quotidienne.

---

## 2. Architecture de la solution

Le projet relie six briques, chacune avec un rôle clair.

1. **IA (Cursor / Claude / AI Studio)** : génération de l'interface, des textes SEO et des scripts, sans écrire tout le code à la main.
2. **Boutique web** : catalogue, filtres, fiches produits, panier, formulaire de commande, espace gérant.
3. **Firebase Firestore** : collections `produits` et `commandes`. Chaque commande validée décrémente le stock.
4. **GitHub** : dépôt des fichiers et historique des versions.
5. **Cloudflare Pages** : mise en ligne HTTPS, mise à jour automatique à chaque push.
6. **Google Search Console + automatisations** : indexation, sitemap, alertes et confirmations.

Côté données, un produit contient le nom, le prix, le stock, l'image et la description SEO. Une commande contient le client, le téléphone, la ville, l'adresse, les articles, le total, la date et le statut.

L'espace gérant affiche le nombre de commandes, le chiffre d'affaires, les commandes à traiter et les stocks bas. Il peut changer le statut d'une commande et corriger un stock après réassort.

Les collections Firestore `produits` et `commandes` alimentent la boutique et l'espace gérant. Chaque commande validée enregistre le client, le montant et le statut, puis met à jour le stock.

---

## 3. Parcours client et parcours gérant

Le client arrive sur la page d'accueil, ouvre la boutique, filtre par catégorie, consulte une fiche produit, ajoute au panier, puis saisit nom, téléphone, ville et adresse. La commande reçoit le statut « En attente ». Si le montant dépasse 400 MAD ou si la commande arrive la nuit, le statut devient « À vérifier ».

Le gérant se connecte à l'espace dédié. Il voit les commandes, met à jour les statuts et surveille les stocks. Un produit sous 5 unités est marqué « Réapprovisionner ».

Ce parcours remplace la conversation dispersée par un flux unique : catalogue → panier → commande → stock → préparation.

---

## 4. Référencement Google

La boutique a été préparée pour Search Console :

- un `title` et une `meta description` par page importante ;
- un seul `h1` par page ;
- des URL lisibles pour chaque produit, par exemple `huile-argan-pure.html` ;
- des attributs `alt` sur les visuels ;
- `robots.txt` et `sitemap.xml` ;
- des données structurées JSON-LD `Product` (prix, disponibilité) et `Store` sur l'accueil.

Après déploiement Cloudflare, il faut ajouter l'URL `https://….pages.dev` dans Search Console, valider la propriété, puis soumettre le sitemap. La capture de cette validation fait partie des livrables.

Le SEO ne remplace pas Instagram. Il ajoute un canal où un client peut trouver « huile d'argan Tétouan » ou « coffret hammam Maroc » sans passer par un message privé.

---

## 5. Automatisations proposées

Deux automatisations à fort impact ont été retenues, conformément au TD.

**Alerte stock bas.** Quand le stock d'un produit passe sous 5 unités, le gérant reçoit un e-mail ou un message Telegram. L'eau de rose est suivie de près, car son stock peut passer rapidement sous le seuil. Le script est dans `automations/functions/index.js`. Le même scénario peut être monté dans Make ou n8n.

**Confirmation client.** Dès qu'une commande est créée dans Firestore, le client reçoit un récapitulatif : numéro, montant, délai estimé de 2 à 4 jours. Le gérant n'a plus à retaper le même message.

Un troisième contrôle est déjà dans la boutique : les commandes atypiques sont marquées « À vérifier ». Ce n'est pas une automatisation e-mail obligatoire, mais un filet de sécurité avant expédition.

Ces automatisations restent dépendantes d'un compte SMTP, Telegram ou Make. Le projet documente le déclencheur, l'action et le gain, et fournit le script. Le branchement réel se fait après la création des comptes.

---

## 6. Limites de l'IA et points de vigilance

L'IA accélère la production de l'interface, des textes et des scripts. Elle ne remplace pas les décisions de gestion : choix du catalogue, prix, seuils de stock, ton de la marque.

Plusieurs limites doivent être dites en soutenance.

- Le stock est décrémenté depuis le navigateur. C'est suffisant pour un MVP étudiant, mais une Cloud Function serait plus sûre en production.
- Les règles Firestore du prototype autorisent la création de commande et la baisse de stock. Il faudra les durcir avant une vraie ouverture commerciale.
- Le paiement en ligne n'est pas inclus. La commande est enregistrée, le règlement peut rester à la livraison.
- Les images actuelles sont des visuels de prototype. De vraies photos produits amélioreront la confiance et le SEO.
- Search Console, GitHub et Cloudflare demandent des comptes personnels. L'IA prépare les fichiers, elle ne peut pas valider ces comptes à la place de l'étudiant.
- Une confirmation e-mail automatique n'existe vraiment qu'après déploiement de la fonction et configuration SMTP.

L'IA a donc servi de copilote : prompts, structure, SEO, scripts. Le recul consiste à vérifier le parcours réel, les stocks, et ce qui reste manuel.

---

## 7. Conclusion

TetouanBrand passe d'une vente par messages à une boutique gérable. Le catalogue est visible, les commandes sont centralisées, le stock baisse à chaque achat, et le gérant dispose d'un tableau de bord. Le déploiement Cloudflare et Search Console ouvrent la voie à Google. Les deux automatisations — alerte stock et confirmation client — réduisent les tâches répétitives.

Le projet ne prétend pas être une marketplace complète. Il montre qu'une petite marque peut relier gestion, web, données et automatisation avec des outils accessibles, à condition de garder un regard critique sur la sécurité, les comptes externes et la qualité des contenus.
