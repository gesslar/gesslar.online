import uglify from "@gesslar/uglier"
import tsParser from "@typescript-eslint/parser"

export default [
  ...uglify({
    with: [
      "lints-js", // default files: ["src/**/*.{js,mjs,cjs}"]
      "lints-jsdoc", // default files: ["src/**/*.{js,mjs,cjs}"]
      "starlight", // default files: ["src/**/*.{js,mjs,cjs}", "docs/**/*.{js,mjs,cjs}"]
    ]
  }),
  {
    name: "astro/typescript-frontmatter",
    files: ["**/*.astro"],
    languageOptions: {
      parserOptions: {
        parser: tsParser,
      },
    },
  }
]
