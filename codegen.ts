import { existsSync } from "node:fs";
import type { CodegenConfig } from "@graphql-codegen/cli";

// CODEGEN_SCHEMA wins, then the backend's committed schema.graphql, then the running API.
const committed = "../trophy-rooms-backend-catalog/schema.graphql";
const schema =
  process.env.CODEGEN_SCHEMA ||
  (existsSync(committed) ? committed : undefined) ||
  process.env.NEXT_PUBLIC_GRAPHQL_URL ||
  "http://localhost:4000/graphql";

const config: CodegenConfig = {
  schema,
  documents: ["src/**/*.tsx", "src/**/*.ts", "!src/generated/**/*"],
  generates: {
    "./src/generated/graphql.ts": {
      plugins: [
        "typescript",
        "typescript-operations",
        "typescript-react-apollo",
      ],
      config: {
        withHooks: true,
        withHOC: false,
        withComponent: false,
        scalars: {
          DateTime: "string",
        },
      },
    },
  },
  ignoreNoDocuments: true,
};

export default config;
