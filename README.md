# Stadshuset

En svensk webbportal för World of Warcraft-guilden Stadshuset. Projektet körs
med Next.js, PostgreSQL och Docker Compose. Inloggning sker via Discord.

## Kom igång på Linux-server

1. Installera Docker Engine och Docker Compose. Node.js och npm behöver inte
   installeras på värden; Dockerfile bygger appen i en container.
2. Kopiera exempelkonfigurationen och begränsa åtkomsten till miljöfilen:

   ```sh
   cp .env.example .env
   chmod 600 .env
   ```

3. Ange ett starkt `POSTGRES_PASSWORD` och `AUTH_SECRET` i `.env`.
   Skapa exempelvis hemligheter med `openssl rand -hex 32`.
   `DATABASE_URL` ska använda samma databasnamn, användarnamn och lösenord.
4. Skapa en Discord-applikation i Discord Developer Portal och lägg till
   `http://localhost:3000/api/auth/callback/discord` som OAuth2 Redirect URI.
   Fyll i `AUTH_DISCORD_ID` och `AUTH_DISCORD_SECRET` i `.env`.
5. Starta tjänsterna:

   ```sh
   docker compose up --build -d
   ```

6. Öppna `http://localhost:3000`.

Compose publicerar webbappen och databasen endast på serverns loopback-adress.
För åtkomst via `stadshuset.dog`, sätt `AUTH_URL` till
`https://stadshuset.dog` och lägg till
`https://stadshuset.dog/api/auth/callback/discord` som Discord OAuth2 Redirect
URI. Öppna inte PostgreSQL-porten mot internet.

### Caddy

Om Caddy kör direkt på Linux-servern kan dess Caddyfile innehålla:

```caddyfile
stadshuset.dog {
    reverse_proxy 127.0.0.1:3000
}
```

Se till att domänens DNS pekar på servern och att inkommande portar 80 och 443
är öppna så Caddy kan ordna HTTPS-certifikatet. Compose håller webbappen på
`127.0.0.1:3000`; Caddy vidarebefordrar trafiken därifrån.

### Automatisk deploy från GitHub

Tingverkstans workflow använder en self-hosted GitHub Actions-runner och
`rsync`. Samma upplägg passar här, men Stadshuset behöver startas med Docker
Compose i stället för att bara kopieras till en statisk webbkatalog.

På servern behöver runnern ha `rsync`, Docker Compose och rätt att köra Docker.
Lägg en ifylld `.env` i `/var/www/websites/stadshuset`. Lägg sedan exempelvis
följande workflow i `.github/workflows/deploy.yml`:

```yaml
name: Deploy Stadshuset

on:
  push:
    branches: ["main"]
  workflow_dispatch:

permissions:
  contents: read

concurrency:
  group: deploy-stadshuset
  cancel-in-progress: false

jobs:
  deploy:
    runs-on: self-hosted
    steps:
      - uses: actions/checkout@v6
      - name: Deploy to server
        run: |
          rsync -av --delete \
            --exclude='.git' \
            --exclude='.github' \
            --exclude='.env' \
            ./ /var/www/websites/stadshuset/
          cd /var/www/websites/stadshuset
          docker compose up -d --build
```

`--exclude='.env'` bevarar serverns hemligheter när `rsync --delete` synkar
nya versioner. Begränsa vem som får pusha till `main`: en self-hosted runner
med Docker-åtkomst kan påverka hela servern.

## Utveckling utan appcontainern

Det här utvecklingssättet kräver Node.js 22 eller senare och npm på Linux-
maskinen. Det behövs inte för den vanliga Docker-deployen ovan.

```sh
npm ci
cp .env.example .env
chmod 600 .env
docker compose up -d db
npm run db:generate
npm run db:migrate -- --name init
npm run dev
```

## Behörigheter

Nya Discord-konton får rollen `MEMBER`. Rollerna `OFFICER` och `ADMIN` finns
som grund för framtida rollstyrda sidor. Ändring av roller görs manuellt i
databasen tills en säker administrationsfunktion har byggts.

## Projektstatus

Första grunden innehåller startsida, Discord OAuth, användarsessioner,
PostgreSQL-schema och lokal containerkonfiguration. Anslagstavla,
officerspresentationer, nyheter och ansökningsflöden är nästa steg.
