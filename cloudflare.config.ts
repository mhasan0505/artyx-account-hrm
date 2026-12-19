import { bindings, defineConfig, defineWorker } from "cf/config";

export default defineConfig({
  worker: defineWorker({
    name: "artyx-account-hrm",
    entrypoint: "vinext/server/fetch-handler",
    compatibilityDate: "2026-12-19",
    compatibilityFlags: ["nodejs_compat"],
    workersDev: false,
    previewUrls: false,
    observability: {
      enabled: true,
      traces: {
        enabled: true,
      },
    },
    assets: {
      htmlHandling: "none",
      notFoundHandling: "none",
      runWorkerFirst: ["/*", "!/_next/static/*", "!/*/_next/static/*"],
    },
    env: {
      ASSETS: bindings.assets(),
      AUTH_SESSION_IDLE_TIMEOUT_SECONDS: bindings.text("86400"),
      AUTH_SESSION_MAX_AGE_SECONDS: bindings.text("2592000"),
      AUTH_URL: bindings.text("https://app.artyx.digital"),
      DATABASE_POOL_MAX: bindings.text("10"),
      NEXTAUTH_URL: bindings.text("https://app.artyx.digital"),
      NEXT_PUBLIC_APP_URL: bindings.text("https://app.artyx.digital"),
      NODE_ENV: bindings.text("production"),
      SOCKET_PORT: bindings.text("3001"),
      AUTH_SECRET: bindings.secret(),
      DATABASE_URL: bindings.secret(),
      DIRECT_URL: bindings.secret(),
      NEXTAUTH_SECRET: bindings.secret(),
    },
  }),
});
