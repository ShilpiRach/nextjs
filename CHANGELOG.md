# Changelog

## Unreleased

- Add `/streaming` (Suspense streaming SSR), `/api/stream` (route handler
  `ReadableStream`), `/isr` (time-based ISR), and `/isr/on-demand` with
  `POST /api/revalidate?tag=isr-on-demand` (`revalidateTag`).
- Extend `scripts/verify.ps1` with streaming timing checks, ISR and on-demand
  revalidation checks, and a real Server Action POST with same-origin success
  and cross-origin rejection; add `-SkipServerActions`.
- Document a feature test matrix and local Builder proxy simulator results.
- Update vulnerable source-map-js and Zod transitives within their existing
  ranges, and scope minimatch 11.0.1 overrides to its three affected lint-tool
  consumers without changing the Next.js or React pins.
- Run standalone asset preparation as part of the production build, not only
  local test setup, so the hosted server can serve public files and optimize
  the sample image.
- Make CI test the production build without a separate asset-preparation step.
- Record hosted standalone SSR, routing, static assets and image-optimizer
  qualification separately from the remaining Server Action origin-validation
  failure; test the matching/mismatched host boundary locally over HTTP.

## 1.0.0 - 2026-11-05

- Prepare `app-service-builder-nextjs` for standalone publication.
- Explicitly bind the generated server with `HOSTNAME=0.0.0.0 node server.js`
  on component port 3000, using `/api/health` for readiness.
- Preserve Next.js/React versions, App Router features, and standalone output.
- Add standalone asset preparation, integration and Server Action tests,
  publication documentation, the MIT license, contribution/security guidance,
  and GitHub validation checks.
