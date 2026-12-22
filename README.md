# Adspilot Studio — GitHub export

This package contains the current source code and assets, unchanged from the source commit listed in EXPORT_MANIFEST.json. The README, .gitignore and environment-variable example are export guidance.

## Upload to GitHub

1. Extract this ZIP on your computer.
2. Create a private GitHub repository named adspilot-studio. Enable Add a README so the repository opens with an Add file button.
3. Choose Add file > Upload files.
4. Drag all extracted files and folders into the upload area. Upload the contents, not the ZIP and not an extra enclosing folder. Include the .openai folder and .gitignore. package.json, src, server, scripts and drizzle belong at the repository root.
5. Enter Initial Adspilot Studio export and commit the upload. The supplied README may replace the default README.

There are fewer than 100 files in this export; each file is under GitHub's 25 MiB browser-upload limit.

## Source layout

- src/: website pages, JavaScript, CSS, logos, tutorials, CSV/XLSX readers and vendor libraries. Assets are in src/assets; this project does not use a public folder.
- server/: authentication, audit routes, private customer files, admin routes and encrypted OpenAI settings.
- drizzle/: database schema migrations, not database contents.
- scripts/: build script and functional/security checks.
- dist/: existing Cloudflare Worker build.
- .openai/hosting.json: current hosting configuration. Contains project identity, not runtime credentials.

## Important for Bolt

This is the original source export, not a completed Bolt migration. The backend is a Cloudflare Worker using D1 (DB) and R2 (BUCKET). Bolt import alone will not create equivalent bindings or migrate existing users, uploaded files, reports, rules or saved OpenAI credentials. Preserve the existing design and workflows while adapting the backend before switching your domain.

The existing Supabase authentication project can potentially be reused; callback/redirect URLs and hosting configuration must be reviewed. Re-enter secrets in the destination's secure settings. Do not copy production credentials into GitHub.

## Commands in the original architecture

npm run build   # generates the Cloudflare Worker bundle
npm test        # functional and security tests; requires a recent Node version with node:sqlite
npm run dev     # frontend preview; local authentication/storage need additional environment bindings

## Encryption and data

ADPILOT_INTEGRATION_KEY is the server-only wrapping key for encrypted OpenAI credentials. This export contains neither that wrapping key nor any saved provider key. A new empty deployment needs new secure configuration. If migrating existing encrypted settings later, retain the original wrapping key through a secure migration process; do not regenerate it over existing encrypted records.

This export does not alter the currently published website.
