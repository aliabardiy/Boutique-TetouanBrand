# Guide de mise en ligne

Ce guide couvre ce que l'IA ne peut pas faire à votre place : créer les comptes et coller les clés.

## 0. Voir le site en local

Dans le dossier du projet :

```powershell
python -m http.server 8080
```

Puis ouvrez http://localhost:8080

- Boutique : catalogue, panier, commande
- Espace gérant : mot de passe `tetouan2026`

## 1. Firebase (base réelle)

1. Allez sur https://console.firebase.google.com et créez un projet `tetouanbrand`.
2. Ajoutez une application **Web**.
3. Copiez la config (`apiKey`, `authDomain`, `projectId`, etc.) dans `js/config.js`.
4. Activez **Cloud Firestore**.
5. Collez les règles de `firestore.rules` dans Firestore > Règles, puis publiez.
6. Activez **Authentication** > E-mail/mot de passe, puis créez le compte gérant.
7. Ouvrez `gerant.html`, connectez-vous : le catalogue s'initialise tout seul s'il est vide.

Collections attendues :
- `produits` : nom, prix, stock, image, description SEO
- `commandes` : client, téléphone, articles, total, statut

## 2. GitHub

```powershell
git init
git add .
git commit -m "Boutique TetouanBrand : catalogue, Firebase, SEO et automatisations"
git branch -M main
git remote add origin https://github.com/VOTRE-COMPTE/tetouanbrand.git
git push -u origin main
```

Ne commitez jamais de mots de passe SMTP. La config Firebase web peut être publique, les règles Firestore protègent les écritures sensibles.

## 3. Cloudflare Pages

1. Créez un compte sur https://dash.cloudflare.com
2. Workers & Pages > Create > Pages > Connect to Git
3. Choisissez le dépôt GitHub
4. Framework : none / static
5. Dossier de sortie : `/` (racine)
6. Déployez. Vous obtenez `https://tetouanbrand.pages.dev` ou un nom proche.

Ensuite, remplacez `https://tetouanbrand.pages.dev` par votre vraie URL dans :
- `js/config.js`
- `robots.txt`
- `sitemap.xml`
- les balises canonical des pages HTML

Poussez à nouveau sur GitHub : Cloudflare republie tout seul.

## 4. Google Search Console

1. https://search.google.com/search-console
2. Ajoutez la propriété URL Cloudflare
3. Validez par balise HTML (l'IA peut l'ajouter dans `index.html`) ou par DNS Cloudflare
4. Soumettez `https://VOTRE-URL/sitemap.xml`
5. Faites une capture d'écran de la propriété validée : c'est un livrable

## 5. Automatisations

Voir `automations/scenarios-make.md` et `automations/functions/index.js`.

Minimum à présenter :
1. Alerte si stock < 5
2. Confirmation client à la nouvelle commande

## 6. Livrables à remettre

1. Lien GitHub
2. URL Cloudflare Pages
3. Capture Search Console
4. Note de synthèse : `docs/note-synthese.md` (à exporter en PDF, 3 à 4 pages)
5. Cadrage : `docs/cadrage.md`
