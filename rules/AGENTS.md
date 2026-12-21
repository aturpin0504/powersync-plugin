# PowerSync Plugin Rules

- Before running PowerSync Cloud or instance management commands, check authentication with `powersync_auth_status` if you are unsure whether the user is signed in.
- If the user is not authenticated, guide them to either:
  1. Generate a Personal Access Token in the PowerSync Dashboard (`https://dashboard.powersync.com`) and provide it so you can save it via `powersync_save_token`, or
  2. Run `npx powersync login` in their terminal, or set `PS_ADMIN_TOKEN` (and optionally `API_URL` for self-hosted/local instances).
- Never echo or log the user's PowerSync token in responses or files.