/**
 * Rules of the repository that a machine can check. The reasons are in AGENTS.md and
 * docs/design.md; every message says what to do instead.
 */
import nextVitals from "eslint-config-next/core-web-vitals"
import nextTs from "eslint-config-next/typescript"
import jsdoc from "eslint-plugin-jsdoc"
import { defineConfig, globalIgnores } from "eslint/config"

/** Bans a text in string literals, JSX text and template strings. */
const banText = (pattern, message) =>
  ["Literal[value=", "JSXText[value=", "TemplateElement[value.raw="].map((node) => ({
    selector: `${node}${pattern}]`,
    message,
  }))

const everywhere = [
  ...banText(
    "/[\\u2013\\u2014]/",
    "Без длинных тире: перепишите фразу или поставьте двоеточие."
  ),
]

const interfaceRules = [
  ...everywhere,
  ...banText(
    "/\\btransition-all\\b/",
    "Name the property: transition-colors, transition-transform."
  ),
  ...banText("/\\bdark:/", "There is no dark theme, see docs/design.md."),
  ...banText("/(^|[^\\w])#[0-9a-f]{3,8}\\b/i", "Colours live in globals.css."),
  {
    selector: "JSXAttribute[name.name='type'][value.value='number']",
    message: "Use AmountInput: number fields change values on scroll and break pasting.",
  },
  {
    selector:
      "NewExpression[callee.object.name='Intl'][callee.property.name='NumberFormat']",
    message: "Money is formatted only in src/lib/format.ts.",
  },
  {
    selector: "CallExpression[callee.property.name='toFixed']",
    message: "Money is formatted only in src/lib/format.ts.",
  },
]

const database = {
  group: ["@/server/db/*", "drizzle-orm*", "pg"],
  message: "Use src/server/dal.",
}

/** Forbids imports. Rules for the same file replace each other, so each folder lists all. */
const imports = (...patterns) => ({
  "no-restricted-imports": [
    "error",
    {
      patterns: [database, ...patterns],
      paths: [
        {
          name: "next/link",
          importNames: ["default"],
          message: "Use Link from components/ui/link: it does not preload pages.",
        },
      ],
    },
  ],
})

export default defineConfig([
  ...nextVitals,
  ...nextTs,
  globalIgnores([
    ".next/**",
    "next-env.d.ts",
    "playwright-report/**",
    "test-results/**",
    "public/design/js/icons.js",
  ]),
  {
    files: ["**/*.{ts,tsx,mjs}"],
    plugins: { jsdoc },
    settings: { jsdoc: { mode: "typescript" } },
    rules: {
      "max-lines": ["error", { max: 600 }],
      "no-restricted-syntax": ["error", ...everywhere],
      "jsdoc/check-alignment": "error",
      "jsdoc/check-param-names": [
        "error",
        { checkDestructured: false, disableMissingParamChecks: true },
      ],
      "jsdoc/check-tag-names": "error",
      "jsdoc/no-types": "error",
      "react-hooks/exhaustive-deps": "error",
    },
  },
  {
    // The guide of the design system: plain modules that no compiler reads before the browser.
    files: ["public/design/**/*.js"],
    plugins: { jsdoc },
    languageOptions: {
      globals: {
        SochMotion: "readonly",
        SochSelect: "readonly",
        safe: "readonly",
        feedback: "readonly",
      },
    },
    rules: {
      "max-lines": ["error", { max: 600 }],
      "no-undef": "error",
      "no-restricted-syntax": ["error", ...everywhere],
      "jsdoc/no-types": "error",
      "jsdoc/require-file-overview": [
        "error",
        { tags: { module: { mustExist: false } } },
      ],
      "jsdoc/require-jsdoc": [
        "error",
        {
          publicOnly: true,
          contexts: ["ExportNamedDeclaration > VariableDeclaration"],
        },
      ],
    },
  },
  {
    // Without `await` a broken rule fails the run, but not the test that found it.
    files: ["tests/**/*.ts"],
    rules: {
      "no-restricted-syntax": [
        "error",
        ...everywhere,
        {
          selector:
            "ExpressionStatement > CallExpression[callee.object.name='fc'][callee.property.name='assert']",
          message: "fc.assert returns a promise: await it.",
        },
      ],
    },
  },
  {
    // Everything that another file can import explains itself.
    files: ["src/**/*.{ts,tsx}"],
    rules: {
      "jsdoc/require-file-overview": [
        "error",
        { tags: { module: { mustExist: false } } },
      ],
      "jsdoc/require-jsdoc": [
        "error",
        {
          publicOnly: true,
          require: {
            FunctionDeclaration: true,
            ClassDeclaration: true,
            MethodDefinition: true,
          },
          contexts: [
            "TSInterfaceDeclaration",
            "ExportNamedDeclaration > VariableDeclaration",
            "ExportNamedDeclaration > TSTypeAliasDeclaration",
          ],
        },
      ],
    },
  },
  {
    // A page is one default export: the comment at the top of the file describes it.
    files: ["src/app/**/*.{ts,tsx}"],
    rules: { "jsdoc/require-jsdoc": "off" },
  },
  {
    files: ["src/{app,components,hooks}/**/*.{ts,tsx}"],
    rules: { "no-restricted-syntax": ["error", ...interfaceRules] },
  },
  // Layers: app → components → contract, lib → core. Every folder sees only what is below it.
  {
    // The database is reachable only through the data layer with its access check, and
    // pages are linked without preloading.
    files: ["src/**/*.{ts,tsx}"],
    ignores: ["src/server/{db,dal,auth}/**", "src/components/ui/link.tsx"],
    rules: imports(),
  },
  {
    files: ["src/app/**/*.{ts,tsx}"],
    rules: imports({
      group: ["@/server/dal/*"],
      message: "Pages read through src/server/queries.ts and write through actions.",
    }),
  },
  {
    files: ["src/{components,hooks}/**/*.{ts,tsx}"],
    ignores: ["src/components/ui/**"],
    rules: imports({
      regex: "^@/server/(?!actions/)",
      message: "Components get data from the page and call only actions.",
    }),
  },
  {
    files: ["src/components/ui/**/*.{ts,tsx}"],
    ignores: ["src/components/ui/link.tsx"],
    rules: imports({
      group: ["@/server/*", "@/components/layout/*", "@/components/domain/*"],
      message:
        "Primitives know nothing about groups and money: pass it in through props.",
    }),
  },
  {
    // The core and the contract run in the browser and in tests: no framework, no server.
    files: ["src/{core,contract,lib}/**/*.ts"],
    rules: imports({
      group: ["@/server/*", "@/components/*", "@/hooks/*", "next/*", "react"],
      message: "Keep it pure.",
    }),
  },
  {
    files: ["src/core/**/*.ts"],
    rules: imports({
      group: ["@/*", "!@/core", "next/*", "react"],
      message: "The core depends on nothing but itself.",
    }),
  },
])
