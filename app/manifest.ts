import type { MetadataRoute } from "next";

/** The same chess application, installable on Android rather than a separate game. */
export default function manifest(): MetadataRoute.Manifest {
  return {
    id: "/",
    name: "Cesarena – Chess Arena",
    short_name: "Cesarena",
    description: "3D chess, local matches and AI opponents",
    lang: "ro",
    start_url: "/",
    scope: "/",
    display: "standalone",
    orientation: "landscape",
    background_color: "#101923",
    theme_color: "#20150d",
    categories: ["games", "entertainment"],
    icons: [
      { src: "/pwa/icon-192.png", sizes: "192x192", type: "image/png", purpose: "any" },
      { src: "/pwa/icon-512.png", sizes: "512x512", type: "image/png", purpose: "any" },
      { src: "/pwa/icon-maskable-512.png", sizes: "512x512", type: "image/png", purpose: "maskable" },
    ],
  };
}

export const dynamic = "force-static";
