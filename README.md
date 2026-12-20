# PowerSync Antigravity Plugin

Bundles PowerSync AI tools into a single plugin for [Google Antigravity](https://antigravity.google):

- **Documentation MCP Server (`mcp_config.json`)**: Connects to the official PowerSync documentation MCP at `https://docs.powersync.com/mcp`.
- **Agent Skills (`skills/powersync/`)**: Official PowerSync skills and reference docs from [`powersync-ja/agent-skills`](https://github.com/powersync-ja/agent-skills).

## Installation

### Using the Antigravity CLI

```bash
agy plugin install https://github.com/aturpin0504/powersync-plugin
```

### Local Development (Windows)

Clone this repository and link it into your global Antigravity plugins directory:

```powershell
New-Item -ItemType Junction `
  -Path "$env:USERPROFILE\.gemini\config\plugins\powersync" `
  -Target "<path-to-repo>\powersync-plugin"
```

## Credits

- PowerSync skills are sourced from [`powersync-ja/agent-skills`](https://github.com/powersync-ja/agent-skills).
- Documentation MCP server is hosted by [PowerSync](https://docs.powersync.com/tools/ai-tools).