import { defineConfig, globalIgnores } from "eslint/config";
import nextVitals from "eslint-config-next/core-web-vitals";
import nextTs from "eslint-config-next/typescript";

const eslintConfig = defineConfig([
  ...nextVitals,
  ...nextTs,
  // Listas administrativas espelham dados do servidor em estado local para
  // atualizações otimistas e sincronização via router.refresh(); o efeito de
  // sincronização é intencional nesses componentes.
  {
    rules: {
      "react-hooks/set-state-in-effect": "off",
    },
  },
  // Override default ignores of eslint-config-next.
  globalIgnores([
    // Default ignores of eslint-config-next:
    ".next/**",
    "out/**",
    "build/**",
    "next-env.d.ts",
    // Legado estático mantido apenas como backup local (nunca publicado).
    "main/**",
  ]),
]);

export default eslintConfig;
