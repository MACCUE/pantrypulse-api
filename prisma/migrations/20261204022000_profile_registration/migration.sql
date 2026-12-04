UPDATE "User"
SET "passwordHash" = NULL
WHERE "passwordHash" = 'temp-password-hash';

ALTER TABLE "User"
ALTER COLUMN "passwordHash" DROP NOT NULL;
