"use client";

import { MapContainer, TileLayer, GeoJSON, Tooltip } from 'react-leaflet';
import 'leaflet/dist/leaflet.css';
import L, { LatLngBoundsExpression, PathOptions } from 'leaflet';
import { Feature, FeatureCollection, GeoJsonObject } from 'geojson';

interface MapProps {
  geojson: FeatureCollection;
  bounds: LatLngBoundsExpression;
  onEachFeature?: (feature: Feature, layer: L.Layer) => void;
  style?: (feature: Feature) => PathOptions;
}

const Map = ({ geojson, bounds, onEachFeature, style }: MapProps) => {
  const geoJsonKey = JSON.stringify(geojson);

  return (
    <MapContainer
      bounds={bounds}
      style={{ height: '500px', width: '100%' }}
      className="rounded-lg"
    >
      <TileLayer
        url={process.env.NEXT_PUBLIC_MAP_TILE_URL || "https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png"}
        attribution='&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a> contributors'
      />
      <GeoJSON
        key={geoJsonKey}
        data={geojson as GeoJsonObject}
        onEachFeature={onEachFeature}
        style={style}
      >
        <Tooltip
          direction="center"
          permanent
          sticky
          opacity={1}
          className="bg-transparent border-none shadow-none text-lg font-bold text-white"
        >
          {(layer: L.Layer & { feature: Feature }) => {
            if (layer.feature.properties && layer.feature.properties.edgeKey) {
                return layer.feature.properties.edgeKey;
            }
            return null;
          }}
        </Tooltip>
      </GeoJSON>
    </MapContainer>
  );
};

export default Map;
