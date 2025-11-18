"use client";

import { APIProvider, Map, AdvancedMarker, useMap } from '@vis.gl/react-google-maps';
import { User, Truck } from 'lucide-react';
import { Skeleton } from './ui/skeleton';
import { useEffect } from 'react';

interface MarkerData {
  lat: number;
  lng: number;
  type: 'driver' | 'buyer';
}

interface MapViewProps {
  center: { lat: number; lng: number };
  zoom?: number;
  markers: MarkerData[];
}

function InnerMap({ center, zoom, markers }: MapViewProps) {
    const map = useMap();
  
    useEffect(() => {
      if (map) {
        map.setCenter(center);
        map.setZoom(zoom || 15);
      }
    }, [map, center, zoom]);
  
    return (
      <>
        {markers.map((marker, index) => (
          <AdvancedMarker key={index} position={marker}>
            <div className="p-2 rounded-full shadow-lg" style={{
                background: marker.type === 'driver' ? 'hsl(var(--primary))' : 'hsl(var(--accent))',
                color: marker.type === 'driver' ? 'hsl(var(--primary-foreground))' : 'hsl(var(--accent-foreground))'
            }}>
              {marker.type === 'driver' ? <Truck className="w-5 h-5" /> : <User className="w-5 h-5" />}
            </div>
          </AdvancedMarker>
        ))}
      </>
    );
  }

export function MapView({ center, zoom = 15, markers }: MapViewProps) {
  const apiKey = process.env.NEXT_PUBLIC_GOOGLE_MAPS_API_KEY;
  const mapId = process.env.NEXT_PUBLIC_GOOGLE_MAPS_ID;

  if (!apiKey || !mapId) {
    return (
      <div className="w-full h-full bg-muted rounded-lg flex flex-col items-center justify-center text-center p-4">
        <p className="font-semibold">Map Not Configured</p>
        <p className="text-sm text-muted-foreground">
          Please provide Google Maps API Key and Map ID in your environment variables to enable map features.
        </p>
        <Skeleton className="w-full h-full absolute" />
      </div>
    );
  }

  return (
    <APIProvider apiKey={apiKey}>
      <Map
        center={center}
        zoom={zoom}
        mapId={mapId}
        gestureHandling={'greedy'}
        disableDefaultUI={true}
        className="rounded-lg"
      >
        <InnerMap center={center} zoom={zoom} markers={markers} />
      </Map>
    </APIProvider>
  );
}
