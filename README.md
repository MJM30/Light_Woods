# Light Woods — Site Web & ERP de Gestion de Bois de Construction

Application web professionnelle développée avec **Next.js (App Router)**, **React**, **TypeScript**, **Tailwind CSS**, **Prisma** et **PostgreSQL** pour une entreprise de vente de bois de construction.

Elle combine :
1. **Un site vitrine professionnel (`/`)** permettant aux clients de consulter le catalogue de bois (charpente, coffrage, menuiserie, panneaux) et de passer commande ou demander un devis en ligne.
2. **Un tableau de bord ERP complet (`/dashboard`)** centralisant les commandes en ligne et les ventes au comptoir (physiques), les clients, les fournisseurs, les produits, les stocks multi-dépôts, les achats, la trésorerie, les rapports avec export CSV et les paramètres de sécurité (RBAC + journal d'audit).

---

## Prérequis

- **Node.js** 20+ (recommandé : Node.js 22 ou 24)
- **PostgreSQL** 14+ (local ou hébergé : Neon, Supabase, Docker, etc.)

---

## Installation et démarrage

### 1. Installer les dépendances

```bash
npm install
```

### 2. Configurer les variables d'environnement

Copiez le fichier d'exemple `.env.example` vers `.env` puis renseignez votre URL PostgreSQL et une clé secrète JWT :

```bash
cp .env.example .env
```

Exemple de `.env` :

```env
DATABASE_URL="postgresql://postgres:postgres@localhost:5432/light_woods?schema=public"
AUTH_SECRET="votre-cle-secrete-aleatoire-de-32-caracteres-minimum"
NEXT_PUBLIC_APP_URL="http://localhost:3000"
NEXT_PUBLIC_COMPANY_NAME="Light Woods"
```

### 3. Créer les tables PostgreSQL et injecter les données de démonstration

```bash
npx prisma migrate dev --name init
npm run db:seed
```

*(Alternative rapide sans historique de migration : `npx prisma db push && npm run db:seed`)*

### 4. Lancer l'application

```bash
npm run dev
```

Ouvrez [http://localhost:3000](http://localhost:3000) pour accéder au site vitrine, et [http://localhost:3000/connexion](http://localhost:3000/connexion) pour accéder au tableau de bord.

---

## Comptes de démonstration

Mot de passe commun : `LightWoods2026!`

| Rôle | Adresse e-mail | Droits |
| :--- | :--- | :--- |
| **Administrateur** | `admin@lightwoods.fr` | Accès complet (utilisateurs, dépôts, ventes, achats, stocks, trésorerie) |
| **Gestionnaire** | `gestion@lightwoods.fr` | Gestion des clients, fournisseurs, produits, stocks, ventes et achats |
| **Caissier** | `caisse@lightwoods.fr` | Encaissements, ventes et suivi de trésorerie |
| **Lecteur** | `lecteur@lightwoods.fr` | Consultation uniquement |

---

## Scripts disponibles

- `npm run dev` : Lance le serveur de développement Next.js
- `npm run build` : Génère le client Prisma et compile l'application pour la production
- `npm run start` : Démarre le serveur de production
- `npm run db:migrate` : Applique les migrations Prisma en développement
- `npm run db:seed` : Insère les données de démonstration
- `npm run db:studio` : Ouvre l'interface visuelle Prisma Studio
