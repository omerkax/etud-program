CREATE EXTENSION IF NOT EXISTS postgis;

-- CreateTable
CREATE TABLE "Parcel" (
    "id" TEXT NOT NULL,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "name" TEXT,
    "rawJson" JSONB NOT NULL,
    "geojson" JSONB NOT NULL,
    "srid" INTEGER NOT NULL DEFAULT 4326,
    "areaM2" DOUBLE PRECISION NOT NULL,
    "perimeterM" DOUBLE PRECISION NOT NULL,

    CONSTRAINT "Parcel_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "Frontage" (
    "id" TEXT NOT NULL,
    "parcelId" TEXT NOT NULL,
    "edgeKey" TEXT NOT NULL,
    "tag" TEXT NOT NULL,
    "colorHex" TEXT NOT NULL,
    "segment" JSONB NOT NULL,

    CONSTRAINT "Frontage_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "Setback" (
    "id" TEXT NOT NULL,
    "parcelId" TEXT NOT NULL,
    "edgeKey" TEXT NOT NULL,
    "expression" TEXT NOT NULL,
    "floorHeight" DOUBLE PRECISION,
    "floorCount" INTEGER,
    "resolvedM" DOUBLE PRECISION,

    CONSTRAINT "Setback_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "BuildableArea" (
    "id" TEXT NOT NULL,
    "parcelId" TEXT NOT NULL,
    "geojson" JSONB NOT NULL,
    "areaM2" DOUBLE PRECISION NOT NULL,
    "perimeterM" DOUBLE PRECISION NOT NULL,
    "tiaM2" DOUBLE PRECISION,
    "taksMaxM2" DOUBLE PRECISION,

    CONSTRAINT "BuildableArea_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "Block" (
    "id" TEXT NOT NULL,
    "name" TEXT NOT NULL,

    CONSTRAINT "Block_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "Floor" (
    "id" TEXT NOT NULL,
    "blockId" TEXT NOT NULL,
    "index" INTEGER NOT NULL,
    "areaM2" DOUBLE PRECISION NOT NULL,
    "coreM2" DOUBLE PRECISION NOT NULL DEFAULT 0,
    "circulationM2" DOUBLE PRECISION NOT NULL DEFAULT 0,
    "schema" JSONB,

    CONSTRAINT "Floor_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "Room" (
    "id" TEXT NOT NULL,
    "floorId" TEXT NOT NULL,
    "type" TEXT NOT NULL,
    "polygon" JSONB NOT NULL,

    CONSTRAINT "Room_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "Furniture" (
    "id" TEXT NOT NULL,
    "floorId" TEXT NOT NULL,
    "roomId" TEXT,
    "type" TEXT NOT NULL,
    "x" DOUBLE PRECISION NOT NULL,
    "y" DOUBLE PRECISION NOT NULL,
    "w" DOUBLE PRECISION NOT NULL,
    "h" DOUBLE PRECISION NOT NULL,
    "rotation" DOUBLE PRECISION NOT NULL DEFAULT 0,

    CONSTRAINT "Furniture_pkey" PRIMARY KEY ("id")
);

-- AddForeignKey
ALTER TABLE "Frontage" ADD CONSTRAINT "Frontage_parcelId_fkey" FOREIGN KEY ("parcelId") REFERENCES "Parcel"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "Setback" ADD CONSTRAINT "Setback_parcelId_fkey" FOREIGN KEY ("parcelId") REFERENCES "Parcel"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "BuildableArea" ADD CONSTRAINT "BuildableArea_parcelId_fkey" FOREIGN KEY ("parcelId") REFERENCES "Parcel"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "Floor" ADD CONSTRAINT "Floor_blockId_fkey" FOREIGN KEY ("blockId") REFERENCES "Block"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "Room" ADD CONSTRAINT "Room_floorId_fkey" FOREIGN KEY ("floorId") REFERENCES "Floor"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "Furniture" ADD CONSTRAINT "Furniture_floorId_fkey" FOREIGN KEY ("floorId") REFERENCES "Floor"("id") ON DELETE CASCADE ON UPDATE CASCADE;
