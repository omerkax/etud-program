import { NextResponse } from 'next/server';
import { z } from 'zod';
import prisma from '@/lib/prisma';
import area from '@turf/area';
import length from '@turf/length';
import { featureCollection, polygon } from '@turf/helpers';
import { withLogging } from '@/lib/withLogging';

export const runtime = 'nodejs';

const tkgmSchema = z.object({
  features: z.array(z.object({
    type: z.literal('Feature'),
    geometry: z.object({
      type: z.literal('Polygon'),
      coordinates: z.array(z.array(z.array(z.number()))),
    }),
    properties: z.object({ Alan: z.string(), ParselNo: z.string().optional(), Ada: z.string().optional() }),
  })),
  type: z.literal('FeatureCollection'),
});

const normalizeAreaString = (areaStr: string): number => {
    const cleanedStr = areaStr.replace(/\./g, '').replace(',', '.');
    return parseFloat(cleanedStr);
};

async function handler(request: Request) {
  const rawJson = await request.json();
  const tkgmJson = rawJson.tkgm || rawJson;

  const validation = tkgmSchema.safeParse(tkgmJson);
  if (!validation.success) {
    return NextResponse.json({ error: 'Invalid TKGM JSON format.', details: validation.error.flatten() }, { status: 400 });
  }

  const mainFeature = validation.data.features[0];

  const geojsonPolygon = polygon(mainFeature.geometry.coordinates, mainFeature.properties);
  const geojsonFc = featureCollection([geojsonPolygon]);
  const calculatedPerimeter = length(geojsonFc, { units: 'meters' });
  const areaFromProperties = normalizeAreaString(mainFeature.properties.Alan);

  const newParcel = await prisma.parcel.create({
    data: {
      rawJson: tkgmJson,
      geojson: geojsonFc,
      srid: 4326,
      areaM2: areaFromProperties,
      perimeterM: calculatedPerimeter,
      name: `Ada ${mainFeature.properties.Ada}, Parsel ${mainFeature.properties.ParselNo}`
    },
  });

  return NextResponse.json({
    parcelId: newParcel.id,
    geojson: newParcel.geojson,
    area_m2: newParcel.areaM2,
    perimeter_m: newParcel.perimeterM,
  }, { status: 201 });
}

export const POST = withLogging(handler);
