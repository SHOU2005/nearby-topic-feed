"use client";

import L from "leaflet";
import "leaflet/dist/leaflet.css";
import { useEffect, useRef } from "react";
import { createPin } from "./pin";
import type { MapProps } from "./places-map";

export default function OsmMap({ data, selectedId, hoveredId, onSelect, onMoved }: MapProps) {
  const container = useRef<HTMLDivElement>(null);
  const map = useRef<L.Map>(null);
  const markers = useRef(new Map<string, L.Marker>());

  useEffect(() => {
    const instance = L.map(container.current!);
    L.tileLayer("https://tile.openstreetmap.org/{z}/{x}/{y}.png", {
      maxZoom: 19,
      attribution: '© <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a> contributors',
    }).addTo(instance);
    instance.on("dragend", () => {
      const { lat, lng } = instance.getCenter().wrap();
      onMoved({ lat, lng });
    });
    map.current = instance;
    return () => {
      instance.remove();
      map.current = null;
    };
  }, [onMoved]);

  useEffect(() => {
    if (!map.current) return;
    const { location, places } = data;
    const layer = L.layerGroup().addTo(map.current);
    const pins = markers.current;
    L.marker([location.lat, location.lng], {
      icon: L.divIcon({ className: "", html: '<div class="pin-you"></div>', iconSize: [16, 16] }),
      title: location.label,
      keyboard: false,
    }).addTo(layer);
    places.forEach((place, index) => {
      const marker = L.marker([place.lat, place.lng], {
        icon: L.divIcon({ className: "", html: createPin(index + 1, place.name), iconSize: [28, 28] }),
        title: place.name,
        alt: place.name,
      });
      marker.on("click", () => onSelect(place.id)).addTo(layer);
      pins.set(place.id, marker);
    });
    map.current.fitBounds(L.latLngBounds([location, ...places].map((p) => [p.lat, p.lng])), { padding: [32, 32], maxZoom: 16 });
    return () => {
      layer.remove();
      pins.clear();
    };
  }, [data, onSelect]);

  useEffect(() => {
    for (const [id, marker] of markers.current) {
      const active = id === selectedId;
      marker.getElement()?.querySelector<HTMLElement>(".pin")?.setAttribute("data-active", String(active));
      marker.setZIndexOffset(active ? 1000 : 0);
      if (active) map.current?.panTo(marker.getLatLng());
    }
  }, [selectedId, data]);

  useEffect(() => {
    const el = hoveredId ? markers.current.get(hoveredId)?.getElement()?.querySelector(".pin") : null;
    el?.setAttribute("data-hover", "true");
    return () => el?.removeAttribute("data-hover");
  }, [hoveredId, data]);

  return <div ref={container} className="isolate h-full w-full" role="region" aria-label="Map of results" />;
}
