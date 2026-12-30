# Copilot Instructions

## Build and validation commands

- Use `pnpm` from the repository root. The project declares `pnpm@10.33.2` and requires Node `>=25.0`.
- Install dependencies with `pnpm install`.
- Start local development with `pnpm dev`.
- Build the site with `pnpm build`.
- Preview the built output with `pnpm preview`.
- Run Astro's built-in validation with `pnpm astro check`.
- Run `pnpm test` after `pnpm build`: it checks the built site in `dist/` and the workflow. There is no lint script.
- The site is static. nginx serves it with `default.conf`, which also sends the content security policy; `scripts/test-image.sh` tests the image in CI (it needs Docker).
- A script or style must be a file, never written in the page, and a new outside host needs a place in the policy of `default.conf`.

## High-level architecture

- This is a single-page Astro app. `src/pages/index.astro` holds the page and its styles, and the client-side logic is in `src/scripts/deck.js`.
- Card content is data-driven. `src/data/critical-hits.yaml` and `src/data/fumbles.yaml` are loaded at the top of `index.astro` with `js-yaml`, then passed to the script through the JSON block `card-data` in the page.
- The browser script drives the whole interaction flow: title screen -> shuffle animation -> result screen. Random card selection happens client-side by filtering the loaded YAML entries per weapon type.
- Static presentation assets live under `public/images` and are referenced directly by string paths from `index.astro`.
- There is no middleware: `default.conf` and the ingress set the response headers.
- Release and deployment behavior spans several files: `.github/workflows/builddeploy.yml` tests and builds, `.github/workflows/release-images.yml` releases and publishes the tested image, `.releaserc.json` sets the version and the release notes, and `Dockerfile` packages the built `dist` output with nginx for GHCR. Changes to the Astro output should be coordinated across `astro.config.mjs`, `default.conf`, the workflow, and the Dockerfile.

## Key conventions

- Keep commit messages in Conventional Commit form (`feat`, `fix`, `chore`, `breaking`) because semantic-release uses those types to determine version bumps.
- Treat the YAML files as the source of truth for game content. Each entry is a flat object with `title`, `type`, and `effect`; there is no separate schema or transformation layer.
- Preserve the exact weapon-type strings across the YAML files and UI logic. `src/scripts/deck.js` filters cards by matching YAML `type` values against hardcoded UI values such as `Bludgeoning`, `Piercing`, `Slashing`, and `Bomb/Spell`.
- Follow `.editorconfig`: 4-space indentation by default, 2 spaces for YAML.
- A release makes a tag and no commit. Release notes are on GitHub's Releases page; `CHANGELOG.md` is no longer updated.
