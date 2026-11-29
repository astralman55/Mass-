"use client";

import dynamic from "next/dynamic";

const MapView = dynamic(() => import("./MapView"), {
  ssr: false,
  loading: () => <div className="h-screen w-screen bg-[#0e1116]" />,
});

export default function MapLoader() {
  return <MapView />;
}
