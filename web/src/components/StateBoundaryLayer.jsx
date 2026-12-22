import React, { useMemo } from 'react';
import { Polygon, Tooltip } from 'react-leaflet';
import boundaries from '../data/southIndiaBoundaries.json';

export default function StateBoundaryLayer({
  stateName = 'All',
  color = '#14532d',
  fillOpacity = 0.08,
  weight = 3,
  interactive = false
}) {
  const polygons = useMemo(() => {
    const features =
      stateName === 'All'
        ? boundaries.features
        : boundaries.features.filter(
            (f) => f.properties?.state?.toLowerCase() === stateName.toLowerCase()
          );

    const out = [];
    for (const f of features) {
      const name = f.properties?.state || 'State';
      const geom = f.geometry;
      if (!geom) continue;

      if (geom.type === 'Polygon') {
        const positions = geom.coordinates.map((ring) =>
          ring.map(([lng, lat]) => [lat, lng])
        );
        out.push({ key: `${name}-0`, name, positions });
      } else if (geom.type === 'MultiPolygon') {
        geom.coordinates.forEach((poly, idx) => {
          const positions = poly.map((ring) =>
            ring.map(([lng, lat]) => [lat, lng])
          );
          out.push({ key: `${name}-${idx}`, name, positions });
        });
      }
    }
    return out;
  }, [stateName]);

  return (
    <>
      {polygons.map((poly) => (
        <Polygon
          key={poly.key}
          positions={poly.positions}
          interactive={interactive}
          pathOptions={{
            color,
            weight,
            opacity: 0.95,
            fillColor: color,
            fillOpacity,
            lineJoin: 'round',
            lineCap: 'round'
          }}
        >
          {interactive && (
            <Tooltip sticky direction="center" className="state-boundary-tooltip">
              {poly.name}
            </Tooltip>
          )}
        </Polygon>
      ))}
    </>
  );
}
