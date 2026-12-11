# Pfarre Emmaus Web Platform

![Social Media Preview](https://www.emmaus.wien/opengraph-image)

## Description

A comprehensive web platform for the Catholic parish "Emmaus am Wienerberg" in Vienna, Austria. This Next.js application provides various services for the parish community and its administration.

### Key Features

- **Event Management**: Integration with Google Calendar to display and manage parish events
- **Weekly Newsletter**: System for creating, editing, and automatically distributing the parish's weekly communications
- **Liturgy Organization**: Digital management system for organizing liturgical duties and roles
- **Content Management**: Tools for parish staff to update and maintain website content
- **Article Publishing**: Editor for creating and publishing articles and announcements
- **Instagram Content Creation**: Tools for generating Instagram-ready content for parish social media
- **Resource Management**: System for organizing and sharing parish resources
- **User Management**: Secure login system with role-based permissions

## Tech Stack

- Next.js (React framework)
- TypeScript
- Tailwind CSS
- Bun (JavaScript runtime)
- Google Calendar API
- Authentication with JSON Web Tokens
- Vercel (Hosting and environment management)

## Getting started

Currently, development happens against production data. Secrets live in Doppler (workplace "emmaus", project `emmaus`), not in Vercel or `.env` files. Contact Manuel (@wolkoman) for access.

Follow these steps to set up your development environment:

1. `bun install` - Install dependencies
2. `doppler login --scope "$PWD"` - Log in to the emmaus workplace for this folder only, then `doppler setup --no-interactive` (reads `doppler.yaml`)
3. `bun dev` - Start the development server (runs under `doppler run`, config `dev`)

### Secrets

| Doppler config | Used by |
| --- | --- |
| `dev` | `bun dev` locally, synced to Vercel Development |
| `stg` | synced to Vercel Preview |
| `prd` | synced to Vercel Production |
| `prd_cluster` | inherits `prd`, adds cluster-only keys (`GITHUB_TOKEN` for PB backups); written to the eco cluster by `deploy/sync-secrets.sh` |

Change secrets in Doppler only. Vercel picks them up via the Doppler integration (redeploy to apply); for the cluster run `./deploy/sync-secrets.sh`. The GitHub Actions secret `KUBECONFIG_B64` is still set in the repo settings.

The application will be available at http://localhost:3000.

## Instagram

The homepage shows our three newest Instagram posts. The hourly
`emmaus-instagram-sync` CronJob calls `/api/cron/instagram-sync`, which copies
the newest posts (text and one image each) into the PocketBase collection
`instagram_posts`; the website only reads from there.

The sync uses the Instagram API with Facebook Login (`graph.facebook.com`) and a
system-user token from the "Pfarre Emmaus" business portfolio. Meta no longer
offers "API setup with Instagram login" for new apps.

Setup as it is now (December 2026):

- Meta app "Pfarre Emmaus Website" (ID 1582362406958158), in development mode
  and linked to the Pfarre Emmaus portfolio, with the use case "Messaging und
  Content auf Instagram verwalten". Under its permissions, these are added:
  `instagram_basic`, `instagram_content_publish`, `instagram_manage_comments`,
  `instagram_manage_contents`, `instagram_manage_insights`, `pages_show_list`,
  `pages_read_engagement`. That covers the current sync plus insights,
  comments and publishing later, so the token doesn't have to change for them.
  No app review is needed while we only use our own account.
- @pfarreemmaus is a professional account linked to the Facebook Page
  "Pfarre Emmaus"; both belong to the portfolio.
- System user `website-sync` (Employee) in the portfolio's Business Settings,
  with the Page and the Instagram account (tasks: content, community
  interactions, insights) and the app (test app) assigned.

To get a token: Business Settings > Systemnutzer > `website-sync` > "Token
generieren", pick the app, expiry "Nie", tick the permissions above, and put
the token into Doppler as `INSTAGRAM_ACCESS_TOKEN` in `prd` and `dev` (for
local development), from the repo folder:

    doppler secrets set INSTAGRAM_ACCESS_TOKEN --config prd
    doppler secrets set INSTAGRAM_ACCESS_TOKEN --config dev

The token doesn't expire. It stops working when it is revoked or the system
user loses access to the assets; then generate a new one the same way.

Insights are stored in PocketBase, because Meta returns account numbers only
for a recent window and story numbers only while the story is live:

- `emmaus-instagram-insights` (daily, 05:40) writes account totals for the
  last three days to `instagram_account_days` (Meta can be up to 48 hours
  late, so each day is rewritten until it settles; `followers` is set only
  for the day before the run) and each post's lifetime totals for posts up to
  60 days old to `instagram_media_days`, one row per post and day.
- `emmaus-instagram-stories` (hourly) writes the latest totals of every live
  story to `instagram_stories`. Stories with fewer than 5 viewers have no
  insights.
- Both jobs keep one row per post and story in `instagram_media` with its
  latest reach, caption and a preview image (downloaded once), for the reach
  plot on `/instagram-statistik`. The daily job also measures posts up to 12
  months old once, 100 per run, so the plot reaches back a year.

Meta no longer offers account profile views; `profile_links_taps` is the
closest metric.

## Project Structure

- `/app` - Main application code with route-based organization
- `/components` - Reusable UI components
- `/lib` - Utility functions and helpers
- `/public` - Static assets
- `/styles` - Global CSS styles
- `/pb` - Local Pocketbase dev setup (docker-compose, seed script)
- `/deploy/helm` - Helm chart including Pocketbase migrations at `pb_migrations/`

## Pocketbase (liturgy data)

The liturgy features use a Pocketbase instance (`emmaus-pb`) running in the
cluster. Prod admin UI: https://db.emmaus.wien/_/.

### Local development

Feature development happens against a **local** Pocketbase container — never
against prod. Same image and same migration files as prod, so the schema
matches.

```bash
# First time
bun pb:local        # start local Pocketbase on :8090
bun pb:seed         # populate fake liturgy data

# Day-to-day
bun pb:local        # ensure it's running
bun dev             # Next.js on :3000

# Open the admin UI (login: admin@emmaus.local / devpassword)
bun pb:local:ui

# Wipe the local DB and start fresh (migrations re-apply)
bun pb:local:reset
```

Environment variables (pre-filled in `.env`):

```
POCKETBASE_URL=http://localhost:8090
PB_ADMIN_EMAIL=admin@emmaus.local
PB_ADMIN_PASSWORD=devpassword
```

### Inspecting prod data

PocketBase is publicly reachable over HTTPS:

```bash
bun pb:prod:ui        # opens https://db.emmaus.wien/_/
```

The Kubernetes tunnel is only needed to bypass the public ingress or to run
migration scripts whose safety guard requires a localhost target:

```bash
bun pb:prod:tunnel    # kubectl port-forward -> localhost:8091
```

⚠️ **Do not** use prod as the normal development backend. One wrong mutation
can corrupt production data; use the local instance on `:8090` instead.

### Migrations

Migration files live at `deploy/helm/pb_migrations/*.js`. They are:

- Mounted as a read-only volume in the local container (see `pb/docker-compose.yml`)
- Bundled into the Helm chart as a `ConfigMap` and mounted at `/pb_migrations` in the prod pod
- Applied automatically on each PB startup (new migrations only)

To add a new migration: create `deploy/helm/pb_migrations/<unix-ts>_<name>.js`
and restart PB locally to apply it.

### Backups

A nightly CronJob (`emmaus-pb-backup`) creates a backup zip and uploads it
as a GitHub release asset tagged `pb-backup-<timestamp>` on this repo.
The newest 14 are kept; older ones are pruned.

**To restore** a backup:

```bash
# 1. Download the .zip asset from the desired release on GitHub.
# 2. Copy it into the PB pod and restore:
PB_POD=$(kubectl get pod -n emmaus -l app=emmaus-pb -o jsonpath='{.items[0].metadata.name}')
kubectl cp backup.zip emmaus/$PB_POD:/pb_data/backups/backup.zip
kubectl exec -n emmaus $PB_POD -- /usr/local/bin/pocketbase --dir /pb_data restore backup.zip
# 3. Restart the pod so PB reloads from the restored data.
kubectl rollout restart deployment/emmaus-pb -n emmaus
```
