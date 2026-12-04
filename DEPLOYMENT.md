# Deployment Guide

## Current status

The application builds locally, but no production frontend or API URL is assumed here until Azure resources are provisioned and the deployment is verified.

## API deployment to Azure App Service

1. Create a PostgreSQL server or managed PostgreSQL database.
2. Create an App Service for Node.js 20+.
3. Configure these App Service application settings:

   ```text
   DATABASE_URL=<production-postgresql-url>
   CORS_ORIGINS=<exact-deployed-frontend-origin>
   PORT=8080
   OBSERVE_APP_KEY=<optional>
   OBSERVE_APP_SECRET=<optional>
   ```

4. Set the App Service startup command:

   ```bash
   npm install && npx prisma generate && npm run build && npm run start:prod
   ```

5. Deploy the `pantrypulse-api` directory.
6. Verify `https://<api-host>/health` returns:

   ```json
   {"status":"ok","service":"pantrypulse-api"}
   ```

The `start:prod` script runs `prisma migrate deploy` before starting the compiled API.

## Frontend deployment

1. Set `VITE_API_URL=https://<api-host>` in the frontend build environment.
2. Build the client:

   ```bash
   cd client
   npm install
   npm run build
   ```

3. Deploy `client/dist` to Azure Static Web Apps or another static host.
4. Configure the SPA fallback to `index.html`.
5. Verify:
   - `/` renders the PantryPulse dashboard
   - `/health` is reachable through the API
   - Listings and impact totals load
   - Reservation and pickup completion calls succeed

## CORS

Set `CORS_ORIGINS` to the exact deployed frontend origin. Separate multiple origins with commas:

```text
CORS_ORIGINS=https://pantrypulse.example.com,https://www.pantrypulse.example.com
```

Do not use a trailing slash in origin values.

## Database migrations

Run migrations using the production `DATABASE_URL`:

```bash
npx prisma migrate deploy
```

## Verification checklist

- [ ] API health endpoint returns HTTP 200
- [ ] `DATABASE_URL` connects successfully
- [ ] Prisma migrations complete
- [ ] Frontend loads and calls the deployed API
- [ ] CORS permits the frontend origin
- [ ] Listing creation succeeds
- [ ] Reservation decrements stock
- [ ] Pickup completion creates impact data
- [ ] Impact summary updates
- [ ] Screenshots are captured and linked in the README

## Common issues

- **API crashes at startup:** verify `DATABASE_URL` and run `npx prisma generate`.
- **CORS error:** add the exact frontend origin to `CORS_ORIGINS`.
- **Deep links return 404:** enable the static-host SPA rewrite.
- **Database schema mismatch:** run `npx prisma migrate deploy`.
- **No impact data:** only completed reservations create impact logs.
