"use client";

import { useMemo } from 'react';
import dynamic from 'next/dynamic';
import { Card, CardContent, CardHeader, CardTitle, CardFooter } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import L from 'leaflet';
import { Polygon } from 'geojson';

const Map = dynamic(() => import('@/components/Map'), { ssr: false });

export const Step5Preview = ({ parcelData, buildableData, onNextStep }) => {
    const { bounds } = useMemo(() => {
        if (!parcelData?.geojson) return { bounds: null };
        const coords = (parcelData.geojson.features[0].geometry as Polygon).coordinates[0].map(c => [c[1], c[0]]);
        return { bounds: L.latLngBounds(coords) };
    }, [parcelData]);

    const combinedGeoJson = {
        type: 'FeatureCollection',
        features: [
            parcelData.geojson.features[0],
            { ...buildableData.buildableGeoJson, properties: { type: 'buildable' } }
        ]
    };

    const styleFunction = (feature) => {
        if (feature.properties.type === 'buildable') {
            return { color: '#d9534f', weight: 3, fillColor: '#d9534f', fillOpacity: 0.5 };
        }
        return { color: '#3388ff', weight: 2, fillOpacity: 0.1 };
    };

    return (
      <div className="w-full">
          <h2 className="text-2xl font-bold mb-4 text-center">Adım 5: Önizleme</h2>
          <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
              <div className="md:col-span-2">
                  {bounds && <Map geojson={combinedGeoJson} bounds={bounds} style={styleFunction} />}
              </div>
              <div className="md:col-span-1">
                  <Card>
                      <CardHeader><CardTitle>Hesaplanan Metrikler</CardTitle></CardHeader>
                      <CardContent className="space-y-2">
                          <p>İYP Alanı: <strong>{buildableData.area_m2.toFixed(2)} m²</strong></p>
                          <p>TİA: <strong>{buildableData.tia_m2.toFixed(2)} m²</strong></p>
                      </CardContent>
                      <CardFooter><Button onClick={onNextStep}>Sonraki Adım</Button></CardFooter>
                  </Card>
              </div>
          </div>
      </div>
    );
};
