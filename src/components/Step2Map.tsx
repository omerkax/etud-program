"use client";

import { useState, useMemo } from 'react';
import dynamic from 'next/dynamic';
import { Card, CardContent, CardDescription, CardFooter, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import L from 'leaflet';
import { Feature, FeatureCollection, Polygon } from 'geojson';

const Map = dynamic(() => import('@/components/Map'), { ssr: false });

interface Frontage {
    edgeKey: string;
    tag: 'road' | 'side' | 'rear' | 'neighbor';
    color: string;
}

export const Step2Map = ({ parcelData, onNextStep }) => {
    const { edges, bounds } = useMemo(() => {
        if (!parcelData?.geojson) return { edges: [], bounds: null };
        const feature = parcelData.geojson.features[0] as Feature<Polygon>;
        const coordinates = feature.geometry.coordinates[0];
        const calculatedEdges = [];
        for (let i = 0; i < coordinates.length - 1; i++) {
            calculatedEdges.push({
                type: 'Feature',
                properties: { edgeKey: String.fromCharCode(65 + i) },
                geometry: { type: 'LineString', coordinates: [coordinates[i], coordinates[i+1]] },
            });
        }
        const latLngs = coordinates.map(coord => [coord[1], coord[0]]);
        const calculatedBounds = L.latLngBounds(latLngs);
        return { edges: calculatedEdges, bounds: calculatedBounds };
    }, [parcelData]);

    const [frontages, setFrontages] = useState<Frontage[]>(() =>
        edges.map(e => ({ edgeKey: e.properties.edgeKey, tag: 'neighbor', color: '#808080' }))
    );
    const [selectedEdgeKey, setSelectedEdgeKey] = useState<string | null>(null);

    const geojsonWithEdges: FeatureCollection = {
        type: 'FeatureCollection',
        features: [
            { ...parcelData.geojson.features[0], properties: { ...parcelData.geojson.features[0].properties, type: 'parcel' } },
            ...edges.map(edge => {
                const frontage = frontages.find(f => f.edgeKey === edge.properties.edgeKey);
                return { ...edge, properties: { ...edge.properties, ...frontage, type: 'edge' } };
            }),
        ],
    };

    const handleEdgeClick = (edgeKey: string) => setSelectedEdgeKey(edgeKey);

    const setFrontageTag = (edgeKey: string, tag: Frontage['tag']) => {
        const colorMap = { road: '#d9534f', side: '#5bc0de', rear: '#5cb85c', neighbor: '#f0ad4e' };
        setFrontages(frontages.map(f => f.edgeKey === edgeKey ? { ...f, tag, color: colorMap[tag] } : f));
    };

    const styleFunction = (feature: Feature) => {
        if (feature.properties?.type === 'edge') {
            const isSelected = feature.properties.edgeKey === selectedEdgeKey;
            return { color: isSelected ? '#0000FF' : feature.properties.color, weight: isSelected ? 7 : 5, opacity: 1 };
        }
        return { color: '#3388ff', weight: 2, fillOpacity: 0.1 };
    };

    const onEachFeatureFunction = (feature: Feature, layer: L.Layer) => {
        if (feature.properties?.type === 'edge') {
            layer.on({ click: () => handleEdgeClick(feature.properties.edgeKey) });
        }
    };

    const frontageOptions: Frontage['tag'][] = ["road", "side", "rear", "neighbor"];
    const selectedFrontage = frontages.find(f => f.edgeKey === selectedEdgeKey);

    return (
        <div className="w-full">
            <h2 className="text-2xl font-bold mb-4">Adım 2: Parsel Haritası & Cephe Etiketleme</h2>
            <div className="grid md:grid-cols-3 gap-6">
                <div className="md:col-span-2">
                    {bounds && <Map geojson={geojsonWithEdges} bounds={bounds} style={styleFunction} onEachFeature={onEachFeatureFunction} />}
                </div>
                <div>
                    <Card>
                        <CardHeader><CardTitle>Cepheleri Etiketle</CardTitle><CardDescription>Kenar seçip türünü atayın.</CardDescription></CardHeader>
                        <CardContent>
                            {selectedEdgeKey ? (
                                <div>
                                    <p className="font-semibold mb-2">Seçili Kenar: {selectedEdgeKey}</p>
                                    <div className="flex flex-wrap gap-2">
                                        {frontageOptions.map(opt => (
                                            <Button key={opt} variant={selectedFrontage?.tag === opt ? 'default' : 'outline'} onClick={() => setFrontageTag(selectedEdgeKey, opt)}>
                                                {opt.charAt(0).toUpperCase() + opt.slice(1)}
                                            </Button>
                                        ))}
                                    </div>
                                </div>
                            ) : (<p>Haritadan bir kenar seçin.</p>)}
                            <hr className="my-4"/>
                            <h3 className="font-semibold mb-2">Atanan Etiketler</h3>
                            <ul className="space-y-1">{frontages.map(f => (<li key={f.edgeKey}>Kenar {f.edgeKey}: <strong>{f.tag}</strong></li>))}</ul>
                        </CardContent>
                        <CardFooter><Button onClick={() => onNextStep({ frontages })}>Sonraki Adım</Button></CardFooter>
                    </Card>
                </div>
            </div>
        </div>
    );
};
