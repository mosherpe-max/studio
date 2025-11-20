"use client";

import { APIProvider } from "@vis.gl/react-google-maps";
import { Skeleton } from "./ui/skeleton";

export function MapProvider({ children }: { children: React.ReactNode }) {
  const apiKey = process.env.NEXT_PUBLIC_GOOGLE_MAPS_API_KEY;

  if (!apiKey) {
    return (
      <div className="w-full h-full bg-muted rounded-lg flex flex-col items-center justify-center text-center p-4 relative">
        <p className="font-semibold z-10">Map Not Configured</p>
        <p className="text-sm text-muted-foreground z-10">
          The Google Maps API Key is missing from your environment variables.
        </p>
        <Skeleton className="w-full h-full absolute inset-0" />
        <div className="hidden">{children}</div>
      </div>
    );
  }

  return <APIProvider apiKey={apiKey}>{children}</APIProvider>;
}
