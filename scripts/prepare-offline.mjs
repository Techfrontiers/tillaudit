import { createHash } from "node:crypto";
import { readdir, readFile, writeFile } from "node:fs/promises";
import { join } from "node:path";

const root = "out";
async function list(directory) {
  const files = [];
  for (const entry of await readdir(join(root, directory), { withFileTypes: true })) {
    const path = directory ? directory + "/" + entry.name : entry.name;
    if (entry.isDirectory()) files.push(...await list(path));
    else if (/\.(js|css|html|txt|woff2)$/.test(path) && path !== "offline-worker.js") files.push(path);
  }
  return files.sort();
}
const files = await list("");
const template = await readFile("src/app/offline-worker.js", "utf8");
const hash = createHash("sha256").update(template);
for (const file of files) hash.update(file).update(await readFile(join(root, file)));
const worker = template.replace('"OFFLINE_VERSION"', JSON.stringify(hash.digest("hex").slice(0,16)))
  .replace('["OFFLINE_FILES"]', JSON.stringify(files));
await writeFile(join(root, "offline-worker.js"), worker);
