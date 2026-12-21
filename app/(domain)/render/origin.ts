/** Origin used to resolve relative print paths into cluster-reachable URLs. */
export function publicOrigin(): string {
  const origin =
    process.env.NEXT_PUBLIC_SITE_URL ??
    (process.env.VERCEL_PROJECT_PRODUCTION_URL
      ? `https://${process.env.VERCEL_PROJECT_PRODUCTION_URL}`
      : undefined);
  if (!origin) {
    // Only reachable locally: the render job runs in the cluster and fetches
    // the print route over the network, so it needs a publicly reachable URL
    // of *this* instance. `bun dev` provisions one via ngrok (scripts/dev.mjs).
    throw new Error(
      "NEXT_PUBLIC_SITE_URL ist nicht gesetzt — der Render-Job im Cluster " +
        "braucht eine öffentlich erreichbare URL dieser Instanz. Lokal " +
        "startet `bun dev` dafür einen ngrok-Tunnel: Dev-Server neu starten " +
        "(siehe .ngrok.log) oder NEXT_PUBLIC_SITE_URL in .env.local setzen. " +
        "Als Ausweg die Druckansicht im Browser drucken.",
    );
  }
  return origin.replace(/\/$/, "");
}
