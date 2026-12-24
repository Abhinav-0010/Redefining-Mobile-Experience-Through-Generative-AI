import test from "node:test";
import assert from "node:assert/strict";
import {once} from "node:events";
import {spawn,execFileSync} from "node:child_process";
import path from "node:path";
import {fileURLToPath} from "node:url";
const root=path.dirname(path.dirname(fileURLToPath(import.meta.url)));
test("static build and real HTTP module serving",async()=>{
 execFileSync(process.execPath,["scripts/build.mjs"],{cwd:root});
 const child=spawn(process.execPath,["scripts/serve.mjs","--dist"],{cwd:root,env:{...process.env,PORT:"0"},stdio:["ignore","pipe","pipe"]});
 try{
  const address=await new Promise((resolve,reject)=>{
   let text="";const timer=setTimeout(()=>reject(Error("server timed out")),8000);
   child.stdout.on("data",data=>{text+=data;const match=text.match(/http:\/\/127\.0\.0\.1:\d+/);if(match){clearTimeout(timer);resolve(match[0])}});
   child.on("error",error=>{clearTimeout(timer);reject(error)});
   child.on("exit",code=>{clearTimeout(timer);reject(Error("server exited "+code))});
  });
  const response=await fetch(address+"/");assert.equal(response.status,200);assert.match(await response.text(),/What feels/);
  assert.match(response.headers.get("content-security-policy"),/connect-src 'none'/);
  for(const file of ["/style.css","/src/app.mjs","/src/menu.mjs","/src/intent.mjs","/src/recommend.mjs"]){
   const r=await fetch(address+file);assert.equal(r.status,200);assert((await r.text()).length>100);
  }
  assert.equal((await fetch(address+"/package.json")).status,404);
  assert.equal((await fetch(address+"/", {method:"POST"})).status,405);
 }finally{child.kill();if(child.exitCode===null)await once(child,"exit")}
});
