# CLI, Deployment, and MCP Usage

## CLI Commands

Run these as `./celerum <command>` if you built the binary into the current directory, or move it onto your `PATH` (for example `/usr/local/bin/celerum`) to invoke `celerum` directly.

| Command | Description |
| :--- | :--- |
| `celerum init` | Generates a starter `celerum.yaml` in the current directory. |
| `celerum run [-c celerum.yaml] [-addr :8080] [--mcp-read-only]` | Starts the adaptive polling engine, clustering loop, dispatchers, embedded Astro dashboard, and `/mcp` HTTP endpoint. |
| `celerum check -c celerum.yaml` | Runs a dry-run poll and clustering pass without dispatching alerts or calling an LLM. |
| `celerum doctor -c celerum.yaml [--send]` | Executes a 6-stage diagnostic check across store, feeds, scraper, LLM, and dispatch targets (add `--send` to deliver a test alert). |
| `celerum import -c celerum.yaml` | Overwrites the SQLite source list and runtime settings from a YAML config file. |
| `celerum mcp [-c celerum.yaml \| --db path] [--read-only]` | Serves Celerum as a stdio Model Context Protocol server for AI agents. |

## Configuration Seeding & Persistence

`celerum.yaml` is optional.
You can inspect [celerum.yaml.example](../celerum.yaml.example) for all available fields or configure everything directly in the web dashboard under `/settings` and `/sources`.

On first boot, `-c celerum.yaml` seeds SQLite (`data/celerum.db`).
Subsequent `celerum run` invocations resume from SQLite so runtime edits made in the dashboard persist across restarts.
To overwrite SQLite from YAML later, run `celerum import -c celerum.yaml` or use `Sources -> Import YAML` in the dashboard.

## Docker Compose Deployment

For 24/7 operation on a server or VPS, run Celerum via Docker Compose with persistent `./data` volume storage.
The [Dockerfile](../Dockerfile) builds both the Astro frontend and the zero-CGO Go binary automatically.

1. Prepare environment variables and an optional seed config:

   ```bash
   cp .env.example .env
   cp celerum.yaml.example celerum.yaml
   ```

   Expose port `8080` (or reverse-proxy port `8080` behind Nginx or Caddy) if you want remote access to the web dashboard.

2. Start the container stack:

   ```bash
   docker compose up -d
   ```

3. Inspect logs or stop the service:

   ```bash
   docker compose logs -f celerum
   docker compose down
   ```

## Connecting AI Agents via MCP

Celerum exposes `get_top_clusters`, `get_raw_feed`, `search_articles`, `manage_sources`, and `run_doctor`, along with `celerum://feeds` and `celerum://clusters/latest` resources, over two transports:

- **Stdio (`celerum mcp`):** Shares the embedded SQLite database without starting a second polling loop.
  Relative `database.path` entries resolve against `-c`'s directory, and `celerum mcp` fails fast outside a configured directory unless `-c`, `--db`, or `CELERUM_DB` is provided.

  ```bash
  ./celerum mcp -c /path/to/celerum.yaml --read-only
  ./celerum mcp --db /path/to/data/celerum.db --read-only
  ```

- **Streamable HTTP (`/mcp`):** Mounted automatically during `celerum run` on the dashboard port (`http://localhost:8080/mcp`).
  Pass `--mcp-read-only` to disable `manage_sources` mutations.

## Dashboard Views

Running `celerum run` serves the embedded Astro + Starwind UI dashboard (`http://localhost:8080` by default) backed by SQLite, REST endpoints, and live SSE telemetry (`/api/events`).
It includes Overview telemetry and AI synthesis briefings, Intelligence cluster inspection, paginated Raw Feed browsing, Sources polling health and YAML import/export, Dispatch queues and history, and live Settings with inline System Doctor checks.
Additional captures are stored under [docs/screens/](screens/).
