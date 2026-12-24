import http from "node:http";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { readFile } from "node:fs/promises";
const root=path.dirname(path.dirname(fileURLToPath(import.meta.url)));
const base=process.argv.includes("--dist")?path.join(root,"dist"):root;
const allowed=new Map([["/","index.html"],["/index.html","index.html"],["/style.css","style.css"],["/src/menu.mjs","src/menu.mjs"],["/src/intent.mjs","src/intent.mjs"],["/src/recommend.mjs","src/recommend.mjs"],["/src/app.mjs","src/app.mjs"]]);
const mime={".html":"text/html; charset=utf-8",".css":"text/css; charset=utf-8",".mjs":"text/javascript; charset=utf-8"};
const port=process.env.PORT?Number(process.env.PORT):8080;
if(!Number.isInteger(port)||port<0||port>65535)throw Error("Invalid PORT");
const security={"Content-Security-Policy":"default-src 'self'; connect-src 'none'; style-src 'self' 'unsafe-inline'; object-src 'none'; base-uri 'none'; form-action 'none'; frame-ancestors 'none'","X-Content-Type-Options":"nosniff","Referrer-Policy":"no-referrer","Cache-Control":"no-store"};
const server=http.createServer(async(req,res)=>{
 const url=new URL(req.url,"http://127.0.0.1");
 const name=allowed.get(url.pathname);
 if(!["GET","HEAD"].includes(req.method)){res.writeHead(405,{Allow:"GET, HEAD",...security});return res.end()}
 if(!name){res.writeHead(404,{"Content-Type":"text/plain; charset=utf-8",...security});return res.end("Not found")}
 try{
  const data=await readFile(path.join(base,name));
  res.writeHead(200,{"Content-Type":mime[path.extname(name)],"Content-Length":data.length,...security});
  res.end(req.method==="HEAD"?undefined:data);
 }catch{res.writeHead(404,security);res.end("Static file missing")}
});
server.listen(port,"127.0.0.1",()=>console.log("GoodieAI local demo: http://127.0.0.1:"+server.address().port));
