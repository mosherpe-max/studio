"use client";

import { APIProvider } from "@vis.gl/react-google-maps";
import { Skeleton } from "./ui/skeleton";

export function MapProvider({ children }: { children: React.ReactNode }) {
  const apiKey = process.env.NEXT_PUBLIC_GOOGLE_MAPS_API_KEY;

  if (!apiKey) {
    return (
      <div className="w-full h-full bg-muted rounded-lg flex flex-col items-center justify-center text-center p-4">
        <p className="font-semibold">Map Not Configured</p>
        <p className="text-sm text-muted-foreground">
          Google Maps API Key is missing.
        </p>
        <Skeleton className="w-full h-full absolute" />
        {children}
      </div>
    );
  }

  return <APIProvider apiKey={apiKey}>{children}</APIProvider>;
}
