import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  // El repo git vive en web/ (Clase 4/ no es un repo), asi que Turbopack
  // debe anclar su root aqui en vez de subir a buscar un package-lock.json.
  turbopack: {
    root: __dirname,
  },
};

export default nextConfig;
