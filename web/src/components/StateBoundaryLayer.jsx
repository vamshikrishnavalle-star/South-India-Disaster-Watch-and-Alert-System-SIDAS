import React, { useMemo } from 'react';
import { GeoJSON } from 'react-leaflet';
import boundaries from '../data/southIndiaBoundaries.json';

const STATE_PALETTE = {
  'Telangana': '#14532d',
  'Andhra Pradesh': '#14532d',
  'Karnataka': '#14532d',
  'Tamil Nadu': '#14532d',
  'Kerala': '#14532d'
};

export default function StateBoundaryLayer({ stateName = 'All', color = '#14532d', fillOpacity = 0.06, weight = 2.8, interactive = false }) {
  const geoData = useMemo(() => {
    if (stateName === 'All') return boundaries;
    return {
      type: 'FeatureCollection',
      features: boundaries.features.filter(
        (f) => f.properties?.state?.toLowerCase() === stateName.toLowerCase()
      )
    };
  }, [stateName]);

  const styleFn = (feature) => {
    const st = feature?.properties?.state;
    const stroke = color || STATE_PALETTE[st] || '#14532d';
    return {
      color: stroke,
      weight,
      opacity: 0.92,
      fillColor: stroke,
      fillOpacity
    };
  };

  const onEachFeature = (feature, layer) => {
    if (!interactive) return;
    const name = feature?.properties?.state;
    if (name) {
      layer.bindTooltip(name, { sticky: true, direction: 'center', className: 'state-boundary-tooltip' });
      layer.on({
        mouseover: (e) => {
          e.target.setStyle({ weight: weight + 1.2, fillOpacity: fillOpacity + 0.08 });
        },
        mouseout: (e) => {
          e.target.setStyle({ weight, fillOpacity });
        }
      });
    }
  };

  return (
    <GeoJSON
      key={`${stateName}-${color}-${weight}`}
      data={geoData}
      style={styleFn}
      onEachFeature={onEachFeature}
      interactive={interactive}
    />
  );
}
