# Release Checklist

Use this before publishing a package or tagging a GitHub release.

## Code

- Run `npm install`.
- Run `npm run ci`.
- Check the demo after `npm run build`.
- Confirm the public API exports are intentional.

## Docs

- Update `README.md` setup and examples if needed.
- Update `CHANGELOG.md`.
- Check `SECURITY.md` contact instructions.

## GitHub

- CI is passing on the release branch.
- The release tag matches `package.json`.
- The release notes link to the changelog.

## Secrets

- No `.env` files are committed.
- No private credentials, tokens, or production URLs are committed.
