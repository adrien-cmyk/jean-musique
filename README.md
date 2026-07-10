# Site Jean Darbellay — guide d'utilisation

Site statique (HTML/CSS/JS) **+ un espace d'administration en PHP** pour tout modifier
depuis le navigateur, sans toucher au code. Même principe éprouvé que le site de Daniel Yule.

## Structure

```
index.html          Accueil (+ bloc Contact en ancre #contact)
a-propos.html       À propos / biographie
agenda.html         Agenda complet (dates à venir + passées)
audios.html         Audios classés par catégories
medias.html         Vidéos + Photos réunies
send.php            Envoi du formulaire de contact (email)
site.webmanifest    Manifeste PWA (icônes, couleurs)
admin/              ←★ ADMINISTRATION (PHP) — TOUT se modifie ici
  index.php         Le panneau /admin
  lib.php           Cœur commun (mot de passe, données, génération, uploads)
  config.php        Mot de passe (à garder sur le serveur)
  admin.css, admin.js  Interface du panneau
data/
  content.json      Contenu du site (source de vérité, écrite par l'admin)
  .htaccess         Bloque l'accès web à ce dossier
assets/
  css/style.css     Design (typographie Raleway, esthétique sombre)
  js/content.js     Contenu publié — GÉNÉRÉ par l'admin (ne pas éditer à la main)
  js/main.js        Comportements + rendu des pages
  img/              Photos (hero.jpg = grande image d'accueil ; img/photos = galeries)
  audio/            Fichiers MP3 importés par l'admin
  favicon.* / og-image.jpg / icon-*.png
```

## Mot de passe

`jean2026`, défini dans `admin/config.php`. Pour le changer : éditer ce fichier (une ligne),
puis le réenvoyer par FTP. **Il doit être présent sur le serveur** pour que l'édition fonctionne.

## 1. Modifier le contenu — tout se passe dans `/admin`

Aller sur `https://VOTRE-DOMAINE/admin/`, se connecter, modifier, puis **Enregistrer & publier**
(bouton en bas). Tout est publié immédiatement.

Le panneau permet de gérer :

- **Accueil & coordonnées** : nom, email, téléphone, citation, liens Instagram / Facebook / YouTube,
  et la **photo d'accueil (hero)** (choisir un fichier image).
- **Agenda** : ajouter / supprimer des dates (date, titre, lieu, heure, badge facultatif comme « Privé »).
  Le tri et le statut passé / à venir se calculent automatiquement ; la « Prochaine » date est mise en avant.
- **Audios** : créer des **catégories** (ex. « Pièces pour solo piano », « Piano et chant »…), ajouter des
  morceaux (titre, compositeur, durée), **importer un MP3** par morceau. **Glissez-déposez** (poignée ⠿) pour
  réordonner les morceaux — y compris **d'une catégorie à l'autre**.
- **Vidéos** : mêmes principes que les audios, mais on colle simplement le **lien YouTube** de chaque vidéo
  (la vignette et le lecteur apparaissent tout seuls). Catégories, réordonnancement et déplacement inclus.
- **Photos** : chaque **galerie** = un événement (nom + date). Ajouter des photos (sélection multiple possible),
  supprimer celles qu'on ne veut plus (croix sur la vignette), réordonner les galeries.
- **Textes des pages** : retouches fines des titres et paragraphes, regroupés par page.

> Techniquement : le panneau écrit tout dans `data/content.json` puis régénère `assets/js/content.js`
> que le site lit. Ne pas éditer `content.js` à la main : il serait écrasé à la prochaine sauvegarde.

## 2. Changer la photo d'accueil

Depuis `/admin`, section **Accueil & coordonnées** → « Photo d'accueil (hero) ». Conseil : JPG large
(~1600 px) et format paysage, pour rester léger et net.

## 3. Formulaire de contact

Le formulaire de l'accueil envoie un email à `jeandarbellay@gmail.com` (via `send.php`). Si l'envoi
serveur échoue, le site bascule automatiquement sur le client mail de l'internaute (pré-rempli).

Pour recevoir les envois via un service dédié (Formspree, etc.), on peut aussi remplacer l'action
du formulaire — voir `send.php` et `main.js`. Pour changer l'adresse de réception : éditer la ligne
`MAIL_TO` dans `send.php`.

## 4. Google Analytics (GA4)

Le code est déjà en place, **commenté**, dans le `<head>` de `index.html`. Pour l'activer :
récupérer l'identifiant `G-XXXXXXXXXX`, le remplacer dans la page et retirer les balises `<!--` / `-->`.

## 5. Favicon & aperçu social (WhatsApp / Facebook…)

Déjà configurés : `assets/favicon.svg` (+ PNG) et `assets/og-image.jpg` (bannière 1200×630).
Pour les personnaliser, remplacer ces fichiers en gardant les mêmes noms.

## 6. Mise en ligne (Infomaniak FTP)

1. Se connecter en FTP/SFTP (FileZilla, Cyberduck, ou le gestionnaire de fichiers Infomaniak) avec les
   identifiants du Manager Infomaniak.
2. Téléverser **tout le contenu du dossier** en gardant la structure : les `.html`, `send.php`,
   `site.webmanifest`, et les dossiers `assets/`, **`admin/`** et **`data/`**, dans le répertoire web
   (chez Infomaniak, en général `web/` ou `sites/VOTRE-DOMAINE/`).
3. Ne rien déplacer ni renommer : les `.html` doivent rester au même niveau que `assets/`, `admin/` et `data/`.

Points d'attention :
- **`admin/config.php`** (le mot de passe) doit bien être téléversé.
- Le **domaine** est réglé dans les balises `<link rel="canonical">` et les métadonnées `og:` de chaque page
  (`jeandarbellay.ch` par défaut). Si le domaine final est différent, faire un chercher-remplacer de
  `jeandarbellay.ch` sur les fichiers `.html` et dans `send.php`.
- Garder le site en HTTPS (gratuit et automatique chez Infomaniak).
- Une fois en ligne : le site est sur `https://VOTRE-DOMAINE/` et la gestion sur `https://VOTRE-DOMAINE/admin/`.

## 7. Points techniques

- **PHP** doit être actif (cas par défaut chez Infomaniak). Aucune base de données : tout est en fichiers.
- PHP doit pouvoir **écrire** dans `data/`, `assets/js/content.js`, `assets/img/`, `assets/img/photos/`,
  `assets/audio/`. Sur Infomaniak, les fichiers envoyés par FTP appartiennent au compte du site : l'écriture
  fonctionne sans réglage particulier. En cas d'erreur « droits d'écriture » à la sauvegarde, vérifier les
  permissions de ces dossiers (lecture/écriture pour le propriétaire).
- Le dossier `data/` est protégé d'un accès web direct (`data/.htaccess`).
- Les pages d'admin sont en `noindex`, les uploads restreints (images ≤ 10 Mo, audio ≤ 25 Mo, type vérifié),
  et les textes édités sont nettoyés côté serveur.
- Le site reste **100 % fonctionnel même sans PHP** (il lit un simple fichier JS) ; seul `/admin` requiert PHP.

---

## Repères de design
- Typographie **Raleway** (Google Fonts).
- Palette sombre et chaude : or/ambre `#d8b56a` sur fonds profonds `#0e0a07` / `#17110c`, texte crème `#efe6d5`.
- Direction « sensible » de la homepage conservée, modernisée avec Raleway.
