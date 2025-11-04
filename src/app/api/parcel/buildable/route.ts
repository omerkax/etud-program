import { NextResponse } from 'next/server';
import { z } from 'zod';
import prisma from '@/lib/prisma';
import { calculateBuildableArea } from '@/lib/geometry';
import area from '@turf/area';
import length from '@turf/length';
import { featureCollection } from '@turf/helpers';
import { withLogging } from '@/lib/withLogging';

export const runtime = 'nodejs';

const frontageSchema = z.object({
  edgeKey: z.string(),
  tag: z.enum(['road', 'side', 'rear', 'neighbor']),
  setback: z.string(),
  floor_height: z.number().optional(),
  floor_count: z.number().optional(),
});

const zoningSchema = z.object({
  emsal: z.number().positive(),
  taks: z.number().positive().optional(),
  kaks: z.number().positive().optional(),
});

const requestBodySchema = z.object({
  parcelId: z.string(),
  frontages: z.array(frontageSchema),
  zoning: zoningSchema,
});

async function handler(request: Request) {
  const body = await request.json();
  const validation = requestBodySchema.safeParse(body);

  if (!validation.success) {
    return NextResponse.json({ error: 'Invalid request body.', issues: validation.error.issues }, { status: 400 });
  }

  const { parcelId, frontages, zoning } = validation.data;

  const parcel = await prisma.parcel.findUnique({ where: { id: parcelId } });
  if (!parcel || !parcel.geojson) {
    return NextResponse.json({ error: 'Parcel not found.' }, { status: 404 });
  }

  const buildableGeoJSON = calculateBuildableArea(parcel.geojson, frontages);
  if (!buildableGeoJSON) {
    return NextResponse.json({ error: 'Could not calculate buildable area.' }, { status: 400 });
  }

  const buildableFc = featureCollection([buildableGeoJSON]);
  const buildableAreaM2 = area(buildableFc);
  const buildablePerimeterM = length(buildableFc, { units: 'meters' });
  const tia_m2 = parcel.areaM2 * zoning.emsal;
  const taks_footprint_max_m2 = zoning.taks ? parcel.areaM2 * zoning.taks : null;

  await prisma.buildableArea.create({
    data: {
      parcelId: parcel.id, geojson: buildableGeoJSON, areaM2: buildableAreaM2,
      perimeterM: buildablePerimeterM, tiaM2: tia_m2, taksMaxM2: taks_footprint_max_m2,
    },
  });

  return NextResponse.json({
    buildableGeoJSON,
    area_m2: buildableAreaM2,
    perimeter_m: buildablePerimeterM,
    tia_m2,
    taks_footprint_max_m2,
  }, { status: 200 });
}

export const POST = withLogging(handler);
