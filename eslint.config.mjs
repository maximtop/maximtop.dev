import astro from 'eslint-plugin-astro';
import { defineConfig, globalIgnores } from 'eslint/config';
import tseslint from 'typescript-eslint';

const noSingleLineBlockComment = {
  create: ({ sourceCode, report }) => ({
    Program() {
      for (const comment of sourceCode.getAllComments()) {
        const [start, end] = comment.range;
        // A line comment would swallow the closing brace of {/* … */} in a template.
        const isInTemplate = sourceCode.text[start - 1] === '{' && sourceCode.text[end] === '}';
        // TypeScript reads a type only from a block.
        const isType = /^\*\s*@type\b/.test(comment.value);
        if (
          comment.type === 'Block' &&
          comment.loc.start.line === comment.loc.end.line &&
          !isInTemplate &&
          !isType
        ) {
          report({ loc: comment.loc, message: 'Use // for a one-line comment.' });
        }
      }
    },
  }),
};

export default defineConfig(
  globalIgnores(['dist/', '.astro/', '.wrangler/']),
  astro.configs.base,
  { files: ['**/*.ts'], languageOptions: { parser: tseslint.parser } },
  {
    files: ['**/*.{js,mjs,ts,astro}'],
    plugins: { local: { rules: { 'no-single-line-block-comment': noSingleLineBlockComment } } },
    rules: { 'local/no-single-line-block-comment': 'error' },
  },
);
