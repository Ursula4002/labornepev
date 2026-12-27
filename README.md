# CEEV

Site public et tableau de bord du Centre Évangélique La Parole Esprit et Vie.

## Stack et commandes

- AdonisJS, TypeScript, Edge et Lucid
- Vite, Tailwind CSS et Alpine.js
- PostgreSQL sur Railway; SQLite possible en local
- Node.js 24 ou supérieur

```bash
npm install
npm run dev
npm run build
npm run start
```

Railway construit l’application avec `npm run build`. La commande `npm run start` applique les migrations en attente avec `node build/ace.js migration:run --force`, puis démarre le serveur compilé. Elle ne lance pas de seeder et ne réinitialise pas la base.

## Configuration

Les noms des variables requises sont documentés dans `.env.example`. Les valeurs de production doivent rester dans Railway et les consoles des fournisseurs, jamais dans Git.

Variables principales :

```text
NODE_ENV, HOST, PORT, LOG_LEVEL, APP_KEY, APP_URL
DB_CONNECTION, DB_DATABASE, DB_HOST, DB_PORT, DB_USER, DB_PASSWORD
SESSION_DRIVER, ADMIN_EMAIL
GOOGLE_CLIENT_ID, GOOGLE_CLIENT_SECRET
CLOUDINARY_CLOUD_NAME, CLOUDINARY_API_KEY, CLOUDINARY_API_SECRET
YVP_APP_KEY
```

Railway fournit `PORT`; il s’agit du port HTTP de l’application. `DB_PORT` est séparé et désigne le port PostgreSQL. Le serveur doit écouter sur `0.0.0.0`, et le port cible du domaine Railway doit correspondre au port HTTP indiqué par les logs du déploiement actif. Le dernier port observé dans les logs était `8080`; vérifier la valeur actuelle dans Railway avant tout changement.

Pour Google OAuth, l’URI de redirection autorisée dans Google Cloud doit correspondre exactement à `APP_URL` suivi de `/oauth/google/callback` (HTTPS, domaine canonique et chemin compris). Les routes de connexion sont dans `start/routes.ts`.

## Base et compte administrateur

Les migrations sont dans `database/migrations`. Le démarrage applique uniquement celles qui sont en attente. Avant un premier déploiement avec migration en production, vérifier l’état de la base et effectuer une sauvegarde Railway. Ne jamais lancer `migration:fresh`, `migration:reset` ni un rollback global sur la base de production.

Le seeder `database/seeders/admin_user_seeder.ts` crée le compte configuré par `ADMIN_EMAIL` uniquement s’il n’existe aucun utilisateur. Il demande le mot de passe de façon interactive; il n’est pas lancé automatiquement par Railway. Il refuse de créer un second compte si la table contient déjà un autre utilisateur.

Les seeders de contenu se trouvent dans `database/seeders`. Ne les exécuter qu’après avoir vérifié les contenus existants.

## Repères dans le code

| Fonction | Fichiers |
|---|---|
| Routes publiques et dashboard | `start/routes.ts` |
| Connexion classique | `app/controllers/session_controller.ts` |
| Connexion Google | `app/controllers/google_auth_controller.ts`, `config/ally.ts` |
| Authentification et droits admin | `app/middleware/`, `config/auth.ts` |
| Configuration base de données | `config/database.ts`, `start/env.ts` |
| Programme | `resources/views/pages/programme.edge` |
| Enseignements | `resources/views/pages/teachings.edge`, `resources/views/partials/teaching_preview.edge` |
| Témoignages | `app/controllers/testimonial_submissions_controller.ts`, `resources/views/pages/testimonials.edge` |
| Erreurs HTTP | `app/exceptions/handler.ts`, `resources/views/pages/errors/` |
| Assets frontend | `vite.config.ts`, `resources/css/`, `resources/js/` |

## Corrections en cours

- L’aperçu d’enseignement tolère désormais l’absence d’enseignement publié.
- Le titre et les états vides de la page Témoignages ont été ajustés pour les petits écrans.
- La page d’erreur serveur affiche un code HTTP générique et ne révèle pas le SQLSTATE.
- L’URL de callback Google est construite depuis `APP_URL`.
- Les migrations en attente sont appliquées au démarrage Railway.

Le build a été vérifié avec `npm run build`. Ces changements doivent être commités et déployés avant de pouvoir vérifier leur comportement sur le site en production. Après migration, le compte admin devra toujours être provisionné séparément si la base ne contient pas encore cet utilisateur.

## Sécurité

Ne jamais ajouter à ce dépôt de fichier `.env`, mot de passe, clé API, secret OAuth, mot de passe de base, valeur d’`APP_KEY` ou chaîne de connexion. Ne pas afficher ces valeurs dans les logs, le README, une issue ou un rapport de diagnostic.
