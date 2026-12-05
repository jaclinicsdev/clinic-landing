"use client";

import dynamic from "next/dynamic";

// Three.js fica num chunk próprio e nunca roda no servidor.
export const LazyCrossCanvas = dynamic(() => import("./CrossCanvas"), { ssr: false });
