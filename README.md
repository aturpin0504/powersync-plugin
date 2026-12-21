# PowerSync Antigravity Plugin

Bundles PowerSync AI tools into a single plugin for Google Antigravity:

- **Documentation MCP Server (`powersync-docs`)**: Connects to the official PowerSync documentation MCP at https://docs.powersync.com/mcp.
- **CLI & Instance MCP Server (`powersync-cli`)**: Local Node.js MCP server wrapping the PowerSync CLI for Cloud, self-hosted, and local Docker workflows (`powersync_auth_status`, `powersync_fetch_instances`, `powersync_status`, `powersync_link`, `powersync_deploy_sync_config`, `powersync_generate_schema`, `powersync_local_docker`, `powersync_save_token`, `powersync_logout`).
- **Agent Skills (`skills/powersync/`)**: Official PowerSync skills and reference docs from https://github.com/powersync-ja/agent-skills.
- **Onboarding Rules (`rules/AGENTS.md`)**: Guides authentication and keeps tokens out of logs and responses.

## Requirements

- Node.js LTS (https://nodejs.org/) on your `PATH` (for `powersync-cli` and `npx powersync`).

## Authentication

Open the **MCP** tab on this plugin page, click **Configure** next to `powersync-cli`, and enter `PS_ADMIN_TOKEN`:

- **PowerSync Cloud:** Generate a Personal Access Token at https://dashboard.powersync.com (Account -> Access Tokens).
- **Self-Hosted PowerSync:** Enter an API token configured in your server's `service.yaml` (`api.tokens`), then link your project with `powersync_link` (`mode: "self-hosted"`).
- **Local Docker only:** Enter `local` as a placeholder if you don't need Cloud access.

## Support

Report bugs or request features at https://github.com/aturpin0504/powersync-plugin/issues.

## Credits

- PowerSync skills: https://github.com/powersync-ja/agent-skills
- Documentation MCP server: https://docs.powersync.com/tools/ai-tools