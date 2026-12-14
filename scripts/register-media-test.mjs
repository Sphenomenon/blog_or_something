import { join } from "node:path";
import { writeFile } from "node:fs/promises";
import { register } from "tsx/esm/api";

export async function registerMediaTest(directory, manifest) {
  const tsconfig = join(directory, "tsconfig.json");
  await writeFile(tsconfig, JSON.stringify({
    compilerOptions: {
      jsx: "react-jsx", allowJs: true,
      paths: { "virtual:article-image-manifest": [manifest] }
    },
    include: [join(process.cwd(), "src/**/*")]
  }));
  return register({ tsconfig });
}
