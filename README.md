# Stadshuset

En svensk webbportal för World of Warcraft-guilden Stadshuset. Projektet körs
med Next.js, PostgreSQL och Docker Compose.

## Kom igång på Linux-server

1. Installera Docker Engine och Docker Compose. Node.js och npm behöver inte
   installeras på värden; Dockerfile bygger appen i en container.
2. Kopiera exempelkonfigurationen och begränsa åtkomsten till miljöfilen:

   ```sh
   cp .env.example .env
   chmod 600 .env
   ```

3. Ange ett starkt `POSTGRES_PASSWORD` i `.env`.
   `DATABASE_URL` ska använda samma databasnamn, användarnamn och lösenord.
4. Starta tjänsterna:

   ```sh
   docker compose up --build -d
   ```

5. Öppna `http://localhost:3000`.

Compose publicerar webbappen och databasen endast på serverns loopback-adress.
Öppna inte PostgreSQL-porten mot internet.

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

### Skapa det första administratörskontot

Det första administratörskontot skapas en gång via GitHub Actions, inte genom
den publika registreringen:

1. Lägg till repository secret `ADMIN_BOOTSTRAP_PASSWORD` under
   **Settings → Secrets and variables → Actions**. Välj ett unikt lösenord
   med minst 6 tecken.
2. Öppna **Actions → Create initial administrator account → Run workflow** och
   ange önskat användarnamn.
3. Kontot skapas som Kommunalt anställd med inställningen Administratör.
   Logga in med lösenordet från hemligheten och byt lösenord vid första
   inloggningen.
4. Ta bort `ADMIN_BOOTSTRAP_PASSWORD` från GitHub efter att kontot skapats.

Workflowen körs på samma self-hosted runner och deploy-katalog som exemplet
ovan. Den avbryts om en administratör redan finns. Inget nytt värde behöver
läggas till i serverns `.env`.

## Lokal utveckling utan appcontainern

Det här utvecklingssättet kräver Node.js 22 eller senare och npm.

```sh
npm ci
cp .env.example .env
```

Ange ett lokalt `POSTGRES_PASSWORD` i `.env`, och använd samma databaslösenord
i `DATABASE_URL`. Starta sedan PostgreSQL och appen:

```sh
docker compose up -d db
npm run db:generate
npm run db:deploy
npm run dev
```

Öppna `http://localhost:3000/anslagstavla`.

## Projektstatus

Portalen innehåller en startsida, en anonym anslagstavla med PostgreSQL-lagring
och lokala konton med profiler, karaktärer, kommunranker och lösenordsåterställning.
Rankerna är Ordförande, Vice Ordförande, Ledamot, Suppleant, Kommunalt anställd
och Medborgare. Administratör är en separat profilinställning som befintliga
administratörer kan ge till andra. Kontona använder inte Discord eller
e-postverifiering.
