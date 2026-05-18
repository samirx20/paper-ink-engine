# Contributing

Thanks for taking the time to improve Paper Ink Engine.

## Local Setup

```bash
npm install
npm run ci
```

The package is intentionally small. Keep changes focused and avoid adding runtime dependencies unless they clearly improve the engine.

## Development Flow

1. Create a branch.
2. Make the smallest useful change.
3. Run `npm run ci`.
4. Update docs or examples when the public API changes.
5. Open a pull request with a short explanation and before/after screenshots when the output changes.

## Code Style

- Use TypeScript.
- Keep rendering functions deterministic when a seed is provided.
- Prefer small pure helpers for math, color, and noise.
- Keep browser APIs at the edge of the library.
- Avoid framework-specific code in `src/`.

## Pull Request Checklist

- `npm run ci` passes.
- Public API changes are documented in `README.md`.
- Visual changes include screenshots or a short explanation.
- No generated `dist/` files are required in the PR unless maintainers ask for them.
