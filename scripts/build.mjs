import { mkdir, copyFile, rm } from "node:fs/promises";
import { fileURLToPath } from "node:url";
import path from "node:path";
const root=path.dirname(path.dirname(fileURLToPath(import.meta.url)));
const files=["index.html","style.css","src/menu.mjs","src/intent.mjs","src/recommend.mjs","src/app.mjs"];
await rm(path.join(root,"dist"),{recursive:true,force:true});
for(const file of files){
 const destination=path.join(root,"dist",file);
 await mkdir(path.dirname(destination),{recursive:true});
 await copyFile(path.join(root,file),destination);
}
console.log("Built "+files.length+" static assets into dist/. No deployment performed.");
