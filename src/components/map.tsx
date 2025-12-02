"use client";

import { APIProvider, Map, AdvancedMarker } from '@vis.gl/react-google-maps';
import { User, Truck } from 'lucide-react';
import { Skeleton } from './ui/skeleton';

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

export function MapView(props: MapViewProps) {
  const apiKey = process.env.NEXT_PUBLIC_GOOGLE_MAPS_API_KEY;
  const mapId = process.env.NEXT_PUBLIC_GOOGLE_MAPS_ID;

  if (!apiKey || !mapId) {
    return (
      <div className="w-full h-full bg-muted rounded-lg flex flex-col items-center justify-center text-center p-4 relative">
        <p className="font-semibold z-10">Map Not Configured</p>
        <p className="text-sm text-muted-foreground z-10">
          The Google Maps API Key or Map ID is missing. Please check your environment variables.
        </p>
        <Skeleton className="w-full h-full absolute inset-0" />
      </div>
    );
  }

  return (
    <APIProvider apiKey={apiKey}>
        <Map
            mapId={mapId}
            mapTypeId="hybrid"
            gestureHandling={'greedy'}
            zoomControl={true}
            mapTypeControl={false}
            streetViewControl={false}
            fullscreenControl={false}
            className="rounded-lg w-full h-full"
            defaultCenter={props.center}
            defaultZoom={props.zoom}
            center={props.center}
            zoom={props.zoom}
        >
            {props.markers.map((marker, index) => (
            <AdvancedMarker key={index} position={marker}>
                <div className="p-2 rounded-full shadow-lg" style={{
                    background: marker.type === 'driver' ? 'hsl(var(--primary))' : 'hsl(var(--accent))',
                    color: marker.type === 'driver' ? 'hsl(var(--primary-foreground))' : 'hsl(var(--accent-foreground))'
                }}>
                {marker.type === 'driver' ? <Truck className="w-5 h-5" /> : <User className="w-5 h-5" />}
                </div>
            </AdvancedMarker>
            ))}
        </Map>
    </APIProvider>
  );
}
