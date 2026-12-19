# SONATUR — site officiel

Site complet de la **SONATUR** (Société Nationale d'Aménagement des Terrains Urbains) en un seul dépôt :

- **`server/`** : API Node.js (Express) + PostgreSQL (compatible **Neon**) + stockage des images sur **Cloudinary**.
- **`client/`** : site public React (Vite) + espace d'administration (`/admin`).

Le serveur sert aussi le front compilé en production : un seul processus suffit.

---

## 1. Prérequis

- Node.js 20 ou plus (testé avec Node 24)
- Un compte **Neon** (base PostgreSQL) : https://neon.tech
- Un compte **Cloudinary** : https://cloudinary.com

## 2. Installation

```bash
npm install
```

## 3. Configuration

Copiez `server/.env.example` vers `server/.env`, puis renseignez :

| Variable | Rôle |
|---|---|
| `DATABASE_URL` | Chaîne de connexion Neon (`postgresql://user:pass@ep-xxxx.neon.tech/neondb?sslmode=require`) |
| `JWT_SECRET` | Longue chaîne aléatoire pour signer les sessions admin |
| `ADMIN_EMAIL` / `ADMIN_PASSWORD` | Compte administrateur créé au premier démarrage ou au seed |
| `PORT` | Port de l'API (4000 par défaut) |
| `CLOUDINARY_CLOUD_NAME`, `CLOUDINARY_API_KEY`, `CLOUDINARY_API_SECRET` | Identifiants Cloudinary |
| `CLOUDINARY_FOLDER` | Dossier Cloudinary (par défaut `sonatur`) |

> Sans identifiants Cloudinary, le site fonctionne quand même : les images sont stockées dans `server/uploads/` et servies par l'API. Dès que les identifiants Cloudinary sont renseignés, les nouveaux téléversements (admin) vont sur Cloudinary.

## 4. Base de données et images

```bash
npm run db:setup        # crée les tables puis insère le contenu du site
```

Puis, pour envoyer toutes les images et documents du contenu vers Cloudinary et mettre à jour les URL en base :

```bash
npm run cloudinary:sync
```

À refaire une seule fois après avoir renseigné les identifiants Cloudinary. Le script est rejouable : les fichiers déjà migrés ne sont plus dans la base avec une URL locale.

## 5. Lancer le site

Développement (API + front avec rechargement) :

```bash
npm run dev             # API : http://localhost:4000 — site : http://localhost:5173
```

Production :

```bash
npm run build
npm run start           # site + API + admin sur http://localhost:4000
```

Espace d'administration : **http://localhost:4000/admin**
Compte par défaut : `ADMIN_EMAIL` / `ADMIN_PASSWORD` de `server/.env` (par défaut `admin@sonatur.bf` / `ChangeMe123!`).
Changez le mot de passe après la première connexion (ou modifiez `ADMIN_PASSWORD` avant le seed).

---

## 6. Contenu du site

### Pages publiques

| Rubrique | Adresses |
|---|---|
| Accueil | `/` |
| À propos | `/presentation`, `/mot-du-dg`, `/qualite`, `/politique-rse` |
| Nos produits | `/parcelles-viabilisees`, `/plateaux-residentiels`, `/plateaux-de-bureaux` |
| Projets | `/realisations`, `/projets-en-cours`, `/projets-a-venir`, `/reserves-foncieres` |
| Actualités | `/actualites`, `/actualites/:slug` |
| Galeries | `/galeries` |
| Services en ligne | `/services/souscription`, `/services/suivi-des-titres-de-propriete`, `/services/demander-un-solde`, `/services/demande-didentification-de-parcelle`, `/services/demande-dattestation-provisoire`, `/services/reclamations` |
| Offres | `/offres/offres-de-stage`, `/offres/appels-doffres`, `/offres/plan-de-passation-de-marche`, `/offres/cahier-de-charge` |
| Contact | `/contact` |

### Espace d'administration (`/admin`)

- **Tableau de bord** : chiffres clés et dernières demandes.
- **Demandes** : contact, souscriptions, suivi de titre, demande de solde, identification, attestation, réclamation. Filtres par type/statut, recherche, ouverture du détail, pièces jointes, changement de statut, réponse.
- **Actualités, Produits, Projets, Galerie, Offres, Pages, Sites, Dossiers clients** : ajout, modification, suppression, publication. Téléversement des images/documents vers Cloudinary.
- **Paramètres** : coordonnées, horaires, numéro vert, réseaux sociaux, diaporama d'accueil, chiffres clés, images de la page d'accueil, logo, liens (souscription, sondage, vidéo).

### Comptes de démonstration pour le suivi de titre / solde

La base est livrée avec 5 dossiers d'exemple :

| N° dossier | Titulaire | Site | Statut | Solde |
|---|---|---|---|---|
| `SNT-2023-00125` | OUEDRAOGO Salif | Ouaga 2000 - A | Titre foncier disponible | 0 F CFA |
| `SNT-2024-00231` | SAWADOGO Awa | Cissin 2020 - G | En cours de traitement | 0 F CFA |
| `SNT-2024-00387` | KABORE Idrissa | Bobo 2010 - R | En cours de traitement | 0 F CFA |
| `SNT-2025-00412` | TRAORE Mariam | Ziniaré - ZI | Paiement partiel | 1 350 000 F CFA |
| `SNT-2025-00568` | ZONGO Paul | Ouahigouya - O | En cours de traitement | 0 F CFA |

La recherche par parcelle utilise : n° pièce d'identité + site + section + lot + n° de parcelle (ex. `B23456789`, `G`, `04`, `12`, `G-04-12`).

---

## 7. Corrections apportées par rapport au site original

- **Lien « Détail » du carrousel d'accueil** : il pointait vers `wp-admin/post.php?...` (lien cassé). Il pointe maintenant vers l'article concerné.
- **Horaires incohérents** (page contact : 8h–16h ; page souscription : 7h30–16h30) : une seule source de vérité dans les paramètres (« Lundi au vendredi : 08h00 - 16h00 »), modifiable dans l'admin.
- **Rubriques vides** (plateaux résidentiels, plateaux de bureaux, projets en cours, appels d'offres, cahiers de charges, plan de passation, offres de stage, galeries) : états vides propres et clairs ; le contenu réel disponible (projets en cours, galerie, actualités) a été repris ; l'admin peut publier de nouveaux éléments.
- **Fautes et libellés** : « Décourez » → « Découvrez », « Pas de p lateaux » → message corrigé, « viabilisées », « Dédougou », doublon de description entre Sapaaga et Ouahigouya, lien de pied de page « Offres d'emploi » renvoyé vers la rubrique Offres de stage, `contact@sonatur.bf` et `sonatur@sonatur.bf` conservés comme contacts secondaire/principal.
- **Liens téléphoniques** : tous les numéros (`tel:`, WhatsApp `wa.me`) sont cliquables et correctement formatés, y compris le numéro vert 80 00 13 84.
- **Formulaires** : ils enregistrent réellement les demandes en base (avant : dépendance à des scripts et une base externes), avec validation côté serveur, références de suivi, pièces jointes (PDF obligatoire pour l'attestation provisoire) et traitement dans l'admin.
- **Souscription** : la demande se fait directement en ligne sur le site (formulaire complet, référence de suivi) et le dossier est pris en charge par le service commercial. Aucun lien vers une plateforme externe.
- **Suivi de titre et solde** : auparavant branchés sur une base externe non accessible ; ils s'appuient désormais sur la table `dossiers` de Neon, alimentée par l'admin.
- **Sécurité** : plus de WordPress ni de `wp-admin` exposé ; authentification JWT pour l'admin, mots de passe hashés (bcrypt), requêtes SQL paramétrées, validation stricte des entrées, types MIME et tailles de fichiers contrôlés, suppression des liens morts.
- **Base de données** : schéma relationnel propre avec clés étrangères, contraintes `CHECK`, index, seed rejouable (idempotent), gestion des doublons (409) et des références invalides.

## 8. Limites à connaître

- Le contenu (textes, actualités, photos) est celui du site au 19/12/2026. Les libellés de certaines galeries ont été précisés à partir des photos elles-mêmes.
- La base interne réelle de la SONATUR (dossiers clients, titres, soldes, souscriptions) n'est pas publique : les dossiers fournis sont des **exemples** à remplacer via l'admin (« Dossiers clients »).
- Les demandes de souscription sont enregistrées dans l'espace admin et traitées par le service commercial ; il n'y a pas de paiement en ligne.

## 9. Scripts utiles

| Commande | Effet |
|---|---|
| `npm run dev` | Lance l'API et le front en développement |
| `npm run build` | Compile le front React dans `client/dist` |
| `npm run start` | Lance le serveur de production (site + API + admin) |
| `npm run db:migrate` | Crée / met à jour les tables |
| `npm run db:seed` | Insère le contenu de référence (rejouable) |
| `npm run db:setup` | `db:migrate` + `db:seed` |
| `npm run cloudinary:sync` | Envoie les images/documents du seed vers Cloudinary et met à jour la base |

## 10. Structure

```
.
├── package.json          # scripts racine (workspaces npm)
├── server/
│   ├── db/
│   │   ├── schema.sql    # tables PostgreSQL
│   │   ├── seed-data.js  # contenu du site (pages, produits, projets, galerie…)
│   │   ├── content/posts.json
│   │   ├── migrate.js
│   │   └── seed.js
│   ├── scripts/cloudinary-sync.js
│   ├── seed-assets/images/  # images et PDF d'origine
│   └── src/
│       ├── app.js, index.js
│       ├── config.js, db.js, auth.js, media.js
│       ├── validate.js, http.js, requests.js
│       └── routes/public.js, routes/admin.js
└── client/
    └── src/
        ├── App.jsx, api.js, styles.css
        ├── components/ (Layout, ui)
        ├── pages/ (Home, About, Products, Projects, News, Gallery, Services, Offers, Contact)
        └── admin/ (AdminApp, Content, Requests, Settings, ImageInput)
```
