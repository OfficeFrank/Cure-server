# Cure server deployment

This repository is ready to deploy from its root directory.

- Runtime: Node.js 20 or newer
- Root directory: `/` (repository root)
- Build command: `npm install`
- Start command: `npm start`
- Process type: Worker / Background Worker (not Static Site)
- Branch: `main` after merging this setup branch

## Required environment variables
- `DISCORD_TOKEN`
- `CLIENT_ID`
- `GUILD_ID`

Optional: `BANNER_URL`, `ACCOUNTS_URL`, `MEMBER_ROLE_ID`, `TICKET_CATEGORY_ID`, `STAFF_ROLE_ID`, `TICKET_PREFIX`.

Set secrets only in the hosting provider's environment-variable settings. Never commit `.env` or share the bot token in chat.

## Discord permissions
Invite with `bot` and `applications.commands` scopes. Grant View Channels, Send Messages, Embed Links, Read Message History, Manage Channels, and (only if using self-role assignment) Manage Roles. The bot role must be above the self-service role. Enable the Server Members intent only if required by your server configuration.

After deployment, use `/panel` in your server. The command is restricted to members with Manage Server.
