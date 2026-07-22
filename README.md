# React + TypeScript + Vite

This template provides a minimal setup to get React working in Vite with HMR and some ESLint rules.

Currently, two official plugins are available:

- [@vitejs/plugin-react](https://github.com/vitejs/vite-plugin-react/blob/main/packages/plugin-react/README.md) uses [Babel](https://babeljs.io/) for Fast Refresh
- [@vitejs/plugin-react-swc](https://github.com/vitejs/vite-plugin-react-swc) uses [SWC](https://swc.rs/) for Fast Refresh

## Expanding the ESLint configuration

If you are developing a production application, we recommend updating the configuration to enable type aware lint rules:

- Configure the top-level `parserOptions` property like this:

```js
   parserOptions: {
    ecmaVersion: 'latest',
    sourceType: 'module',
    project: ['./tsconfig.json', './tsconfig.node.json'],
    tsconfigRootDir: __dirname,
   },
```

- Replace `plugin:@typescript-eslint/recommended` to `plugin:@typescript-eslint/recommended-type-checked` or `plugin:@typescript-eslint/strict-type-checked`
- Optionally add `plugin:@typescript-eslint/stylistic-type-checked`
- Install [eslint-plugin-react](https://github.com/jsx-eslint/eslint-plugin-react) and add `plugin:react/recommended` & `plugin:react/jsx-runtime` to the `extends` list

## Ace syntax workers

The raw markup editor disables Ace syntax workers with `useWorker: false`. The editor is distributed to Squidex as a single `squidex-editor.js` bundle, but Ace otherwise resolves workers as separate runtime assets relative to that bundle. For HTML mode, it requests `/editor/worker-html.js`. When that asset is absent, Squidex's SPA fallback returns the application shell as `text/html`, which the browser refuses to execute as a worker script.

Disabling the worker affects only Ace's background syntax annotations. Editing, mode switching, counters, and saving raw values do not depend on it.

If live syntax annotations are needed later:

1. Emit the required Ace workers as build artifacts. At minimum this includes `ace-builds/src-noconflict/worker-html.js`; include the JavaScript worker if editable state mode will use it.
2. Configure each worker explicitly with `ace.config.setModuleUrl(...)` or an equivalent resolver. Do not depend on Ace inferring a deployment path from the main bundle.
3. Package the emitted worker files beside the editor bundle under Squidex's `wwwroot/editor` directory.
4. Verify each deployed worker URL returns JavaScript with a JavaScript MIME type instead of the Squidex application shell.
5. Remove `useWorker: false` and test worker startup under the deployed base path and Content Security Policy.
