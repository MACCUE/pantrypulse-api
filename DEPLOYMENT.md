# Deployment Guide

## Azure deployment status

Azure resources were prepared locally, but deployment requires an interactive Azure sign-in and a selected subscription.

## API deployment

1. Provision a managed PostgreSQL database.
2. Set `DATABASE_URL`, `CORS_ORIGINS`, `PORT`, and optional Observe credentials.
3. Deploy the `pantrypulse-api` directory.
4. Use the build command:

   ```bash
   npm install
   npx prisma generate
   npm run build
   npx prisma migrate deploy
   npm run start:prod
   ```

5. Verify `https://<api-host>/health` returns HTTP 200.

## Frontend deployment

1. Set `VITE_API_URL=https://<api-host>` in the frontend environment.
2. Build and deploy `client` to a static host.
3. Configure SPA fallback to `index.html` if required.
4. Verify the deployed frontend can call `/health`, `/listings`, and `/impact-logs/summary`.

## CORS

Set `CORS_ORIGINS` to the exact deployed frontend origin, for example:

```text
CORS_ORIGINS=https://pantrypulse.example.com
```

Separate multiple origins with commas.

## Common issues

- **API crashes at startup:** ensure `DATABASE_URL` is set and run `npx prisma generate`.
- **CORS error:** add the exact frontend origin to `CORS_ORIGINS`.
- **Deep links return 404:** enable the static-host SPA rewrite.
- **Database schema mismatch:** run `npx prisma migrate deploy`.
- **No impact data:** pickup completion is the action that creates impact logs.
