import nextConfig from "eslint-config-next/core-web-vitals"
import nextTypeScript from "eslint-config-next/typescript"

export const nextConfigRules = [
  ...nextConfig,
  ...nextTypeScript,
  {
    files: ["**/*.{ts,tsx}"],
    languageOptions: {
      parserOptions: {
        projectService: true,
        tsconfigRootDir: process.cwd(),
      },
    },
    rules: {
      "@typescript-eslint/consistent-type-imports": ["error", { prefer: "type-imports" }],
      "@typescript-eslint/no-explicit-any": "error",
      "@typescript-eslint/no-floating-promises": "error",
      "@next/next/no-html-link-for-pages": "off",
      "import/no-cycle": ["error", { ignoreExternal: true }],
    },
  },
]
