-- Add optional coordinates so existing accounts remain valid.
ALTER TABLE "User"
ADD COLUMN "latitude" DOUBLE PRECISION,
ADD COLUMN "longitude" DOUBLE PRECISION;
