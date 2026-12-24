import test from "node:test";
import assert from "node:assert/strict";
import {readFile} from "node:fs/promises";
import {JSDOM} from "jsdom";

test("real app module: prompt -> shortlist -> refine -> order preview -> local defaults -> reset",async()=>{
 const html=await readFile(new URL("../index.html",import.meta.url),"utf8");
 const dom=new JSDOM(html,{url:"http://127.0.0.1:8080"});
 const w=dom.window,d=w.document;
 const old={};
 for(const [key,value] of Object.entries({window:w,document:d,localStorage:w.localStorage,Event:w.Event,matchMedia:()=>({matches:false}),navigator:{}})){
   old[key]=Object.getOwnPropertyDescriptor(globalThis,key);
   Object.defineProperty(globalThis,key,{value,writable:true,configurable:true});
 }
 // JSDOM has no real modal/clipboard rendering; exercise app wiring with a dialog shim.
 w.HTMLDialogElement.prototype.showModal=function(){this.setAttribute("open","")};
 const $=id=>d.getElementById(id);
 try{
  await import(new URL("../src/app.mjs",import.meta.url));
  assert(d.querySelectorAll(".meal").length>0);
  assert.match($("result-caption").textContent,/Example craving/);
  $("prompt").value="spicy noodles for 2 under ₹500";
  $("craving-form").dispatchEvent(new w.Event("submit",{bubbles:true,cancelable:true}));
  assert.match($("results").textContent,/Chilli garlic noodles/);
  assert.equal($("people").value,"2");assert.equal($("budget").value,"500");
  $("budget").value="20";
  $("refine-form").dispatchEvent(new w.Event("submit",{bubbles:true,cancelable:true}));
  assert.equal(d.querySelectorAll(".meal").length,0);assert.match($("empty").textContent,/cheapest eligible/);
  $("budget").value="500";
  $("refine-form").dispatchEvent(new w.Event("submit",{bubbles:true,cancelable:true}));
  d.querySelector(".pick").click();
  assert($("order-dialog").hasAttribute("open"));assert.match($("order-items").textContent,/Chilli garlic noodles/);assert.match($("order-cost").textContent,/Demo total/);
  $("copy-order").click();
  await new Promise(resolve=>setImmediate(resolve));
  assert(!$("order-text").hidden);assert.match($("order-text").value,/No order placed/);
  $("diet").value="vegan";$("save-prefs").click();
  const saved=JSON.parse(w.localStorage.getItem("goodieai-defaults-v2"));
  assert.deepEqual(Object.keys(saved).sort(),["cuisine","diet","spice"]);
  assert.equal(saved.diet,"vegan");
  $("clear-prefs").click();assert.equal(w.localStorage.getItem("goodieai-defaults-v2"),null);
  $("reset-btn").click();assert.equal($("prompt").value,"");assert.equal(d.querySelectorAll(".meal").length,0);
 }finally{
  dom.window.close();
  for(const [key,desc] of Object.entries(old)){if(desc)Object.defineProperty(globalThis,key,desc);else delete globalThis[key]}
 }
});
