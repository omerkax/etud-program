import proj4 from 'proj4';
import intersection from '@labelbox/polygon-clipping';
import { Feature, Polygon, FeatureCollection } from 'geojson';
import centroid from '@turf/centroid';
import { logger } from './logger';

proj4.defs('EPSG:4326', '+proj=longlat +datum=W-99 +no_defs');
proj4.defs('EPSG:32636', '+proj=utm +zone=36 +datum=WGS84 +units=m +no_defs');

interface FrontageInput {
  edgeKey: string;
  setback: string;
  floor_height?: number;
  floor_count?: number;
}

const transformCoordinates = (coords: number[][][], from: string, to: string): number[][][] => {
    return coords.map(ring => ring.map(point => proj4(from, to, point)));
};

const resolveSetback = (edgeKey: string, expression: string, floorHeight?: number, floorCount?: number): number => {
    const expr = expression.toLowerCase().replace('m', '').trim();
    if (expr.includes('h/')) {
        if (floorHeight === undefined || floorCount === undefined) {
            throw new Error(`Setback expression "${expression}" for edge ${edgeKey} requires floor_height and floor_count.`);
        }
        const divisor = parseFloat(expr.split('/')[1]);
        const H = floorHeight * floorCount;
        if (isNaN(divisor) || H <= 0) throw new Error(`Invalid setback expression "${expression}" for edge ${edgeKey}.`);
        return H / divisor;
    }
    const value = parseFloat(expr);
    if (isNaN(value)) throw new Error(`Invalid setback value "${expression}" for edge ${edgeKey}.`);
    return value;
};

export const calculateBuildableArea = (parcelGeoJson: FeatureCollection<Polygon>, frontages: FrontageInput[]): Feature<Polygon> | null => {
    const parcelFeature = parcelGeoJson.features[0];
    const originalCoords = parcelFeature.geometry.coordinates;

    const projectedCoords = transformCoordinates(originalCoords, 'EPSG:4326', 'EPSG:32636');
    let subjectPolygon = projectedCoords;
    const polyCenter = centroid({ type: 'Polygon', coordinates: projectedCoords }).geometry.coordinates;

    const edges = projectedCoords[0];
    for (let i = 0; i < edges.length - 1; i++) {
        const p1 = edges[i];
        const p2 = edges[i + 1];
        const edgeKey = String.fromCharCode(65 + i);

        const frontage = frontages.find(f => f.edgeKey === edgeKey);
        if (!frontage) continue;

        const setback = resolveSetback(edgeKey, frontage.setback, frontage.floor_height, frontage.floor_count);
        logger.debug({ step: 'resolveSetback', edge: edgeKey, expression: frontage.setback, resolved: setback });
        if (setback <= 0) continue;

        const dx = p2[0] - p1[0]; const dy = p2[1] - p1[1];
        let normal = [dy, -dx];
        const length = Math.sqrt(normal[0] ** 2 + normal[1] ** 2);
        if (length === 0) continue;

        const midPoint = [(p1[0] + p2[0]) / 2, (p1[1] + p2[1]) / 2];
        const vecToCenter = [polyCenter[0] - midPoint[0], polyCenter[1] - midPoint[1]];
        if ((normal[0] * vecToCenter[0] + normal[1] * vecToCenter[1]) < 0) {
            normal = [-normal[0], -normal[1]];
        }

        const normalizedNormal = [normal[0] / length, normal[1] / length];
        const p1_shifted = [p1[0] + normalizedNormal[0] * setback, p1[1] + normalizedNormal[1] * setback];
        const p2_shifted = [p2[0] + normalizedNormal[0] * setback, p2[1] + normalizedNormal[1] * setback];

        const clipPolygon = [[
            p1_shifted, p2_shifted,
            [p2_shifted[0] - normalizedNormal[0] * 1e6, p2_shifted[1] - normalizedNormal[1] * 1e6],
            [p1_shifted[0] - normalizedNormal[0] * 1e6, p1_shifted[1] - normalizedNormal[1] * 1e6],
            p1_shifted
        ]];

        const clipped = intersection(subjectPolygon, clipPolygon);
        const remainingVertices = clipped ? clipped[0].length : 0;
        logger.debug({ step: 'clip', edge: edgeKey, remainingVertices });

        if (!clipped || clipped.length === 0 || clipped[0].length < 3) {
            logger.warn({ step: 'clip', edge: edgeKey }, `Polygon disappeared. Setback may be too large.`);
            return null;
        }
        subjectPolygon = clipped;
    }

    if (subjectPolygon[0].length < 4) return null;

    const finalCoords = transformCoordinates(subjectPolygon, 'EPSG:32636', 'EPSG:4326');

    return {
        type: 'Feature',
        properties: {},
        geometry: { type: 'Polygon', coordinates: finalCoords },
    };
};
