import { cuisines, moods, mealTimes, spiceOptions, dietOptions, occasions, allergenTags } from "./menu.mjs";
import { defaultIntent, normalizeIntent, parseIntent, cravingTerms } from "./intent.mjs";
import { recommend, orderSummary } from "./recommend.mjs";

const $=id=>document.getElementById(id);
const rupee=n=>"₹"+new Intl.NumberFormat("en-IN").format(n);
const LABELS={any:"Any",nonveg:"Non-vegetarian",vegetarian:"Vegetarian",vegan:"Vegan",comfort:"Comfort",energy:"Energy",indulgent:"Indulgence",light:"Light",mild:"Mild",medium:"Medium",hot:"Prefer hot","late-night":"Late night",breakfast:"Breakfast",lunch:"Lunch",dinner:"Dinner",family:"Family",office:"Office",friends:"Friends",solo:"Solo",date:"Date"};
const label=x=>LABELS[x]||x;
const storeKey="goodieai-defaults-v2";
function getPreferences(){
  try{
    const raw=JSON.parse(localStorage.getItem(storeKey)||"{}")||{};
    return {diet:dietOptions.includes(raw.diet)?raw.diet:"any",spice:spiceOptions.includes(raw.spice)?raw.spice:"any",cuisine:cuisines.includes(raw.cuisine)?raw.cuisine:"any"};
  }catch{return {}}
}
let preferences=getPreferences(), intent={...defaultIntent}, currentPicks=[],selected=null;
const example="Comforting vegetarian dinner, mild, under ₹250";

function node(tag,attrs={},text){
  const e=document.createElement(tag);
  for(const [key,value] of Object.entries(attrs)){
    if(key==="class")e.className=value;
    else if(key.startsWith("data-"))e.setAttribute(key,value);
    else if(key==="aria-label")e.setAttribute(key,value);
    else e[key]=value;
  }
  if(text!==undefined)e.textContent=text;
  return e;
}
function optionList(id,values){$(id).replaceChildren(...values.map(v=>node("option",{value:v},label(v))))}
for(const [id,options] of Object.entries({diet:dietOptions,mood:moods,spice:spiceOptions,mealTime:mealTimes,occasion:occasions,cuisine:cuisines}))optionList(id,options);
for(const term of allergenTags){
 const lab=node("label"), box=node("input",{type:"checkbox",value:term,name:"exclude"});
 lab.append(box,document.createTextNode(term));$("exclusion-checks").append(lab);
}
function tagsFromIntent(){
  const values=[
    ["Budget",intent.budget===null?"No cap":rupee(intent.budget)+(intent.budgetMode==="each"?" / diner":" total")],
    ["Diners",String(intent.people)],["Diet",label(intent.diet)],["Spice",label(intent.spice)],
    ["Mood",label(intent.mood)],["Time",label(intent.mealTime)],["Occasion",label(intent.occasion)],["Cuisine",label(intent.cuisine)]
  ];
  if(intent.cravings.length)values.push(["Craving",intent.cravings.join(", ")]);
  if(intent.avoidCravings.length)values.push(["Avoid dishes",intent.avoidCravings.join(", ")]);
  if(intent.exclude.length)values.push(["Avoid tags",intent.exclude.join(", ")]);
  $("intent-tags").replaceChildren(...values.map(([k,v])=>{const li=node("li");li.append(node("strong",{},k+" · "),document.createTextNode(v));return li}));
  $("warnings").replaceChildren(...intent.warnings.map(w=>node("li",{},w)));
}
function fillControls(){
 for(const id of ["budget","budgetMode","people","diet","mood","spice","mealTime","occasion","cuisine","cravings","avoidCravings"]){
   const v=intent[id];$(id).value=Array.isArray(v)?v.join(", "):v===null?"":String(v);
 }
 for(const box of $("exclusion-checks").querySelectorAll("input"))box.checked=intent.exclude.includes(box.value);
}
function parseKeywords(raw){
 const list=raw.toLowerCase().split(/[;,]/).map(x=>x.trim()).filter(Boolean);
 const unsupported=list.filter(t=>!cravingTerms.includes(t));if(unsupported.length)throw Error("Unsupported keyword(s): "+unsupported.join(", ")+". Use listed keywords.");
 return [...new Set(list)];
}
function readControls(){
 const next={...intent};
 for(const id of ["budget","budgetMode","people","diet","mood","spice","mealTime","occasion","cuisine"])next[id]=$(id).value;
 next.cravings=parseKeywords($("cravings").value);next.avoidCravings=parseKeywords($("avoidCravings").value);
 next.exclude=[...$("exclusion-checks").querySelectorAll("input:checked")].map(x=>x.value);
 next.warnings=intent.warnings.filter(w=>w.includes("allergy-safe"));
 return normalizeIntent(next);
}
function budgetBand(result){
  if(result.cap===null){$("budget-card").hidden=true;return}
  $("budget-card").hidden=false;
  $("budget-title").textContent=rupee(result.cap)+" total available";
  $("budget-detail").textContent=intent.budgetMode==="each"?rupee(intent.budget)+" × "+intent.people+" diners · fees included":"Includes the fictional delivery fee · no hidden charges in demo";
}
function buildPick(pick,rank,cap){
 const article=node("article",{class:"meal"+(rank===0?" top":"")});
 const art=node("div",{class:"meal-art "+pick.restaurant.color});art.setAttribute("aria-hidden","true");art.append(node("span",{},pick.restaurant.symbol));
 const titleWrap=node("div"),rankText=rank===0?"TOP MATCH":"ALTERNATIVE "+rank;
 titleWrap.append(node("p",{class:"rank"},rankText),node("h3",{class:"meal-title"},pick.mainNames.join(" + ")),node("p",{class:"venue"},pick.restaurant.name+" · "+pick.restaurant.cuisine));
 const amount=node("div",{class:"meal-price"});amount.append(node("strong",{},rupee(pick.total)),node("small",{},"total incl. fee"));
 article.append(art,titleWrap,amount);
 const body=node("div",{class:"meal-body"}),tags=node("div",{class:"meal-items"});
 for(const {dish,quantity} of pick.items)tags.append(node("span",{},quantity+"× "+dish.name));
 const why=node("div",{class:"why"});why.append(node("p",{},"WHY IT FITS"));
 const ul=node("ul");for(const reason of pick.reasons)ul.append(node("li",{},reason));why.append(ul);
 body.append(tags,why);
 if(pick.tradeoffs.length){
   const trade=node("ul",{class:"tradeoffs"});for(const note of pick.tradeoffs)trade.append(node("li",{},note));body.append(trade);
 }
 if(cap!==null){
   const bar=node("div",{class:"budget-progress"});bar.setAttribute("role","progressbar");bar.setAttribute("aria-label","Budget used");bar.setAttribute("aria-valuemin","0");bar.setAttribute("aria-valuemax",String(cap));bar.setAttribute("aria-valuenow",String(pick.total));const fill=node("i");fill.style.width=Math.min(100,100*pick.total/cap)+"%";bar.append(fill);body.append(bar);
 }
 const foot=node("div",{class:"meal-footer"});
 foot.append(node("small",{},(pick.remaining!==null?rupee(pick.remaining)+" left · ":"")+pick.people+" main serving"+(pick.people===1?"":"s")));
 const btn=node("button",{class:"pick",type:"button","aria-label":"Preview "+pick.restaurant.name+" meal for "+rupee(pick.total)},"Review meal ↗");
 btn.addEventListener("click",()=>openOrder(pick));foot.append(btn);body.append(foot);article.append(body);return article;
}
function showResults(source=""){
 const result=recommend(intent);
 intent=result.intent;currentPicks=result.picks;
 fillControls();tagsFromIntent();budgetBand(result);
 $("result-count").textContent=result.picks.length+" pick"+(result.picks.length===1?"":"s");
 $("result-caption").textContent=result.picks.length
 ? (source==="example"?"Example craving · ":"")+result.picks.length+" ranked meal"+(result.picks.length===1?"":"s")+" from "+result.matchingRestaurants+" compatible fictional restaurant"+(result.matchingRestaurants===1?"":"s")+"."
 : "No compatible options. Nothing outside your hard constraints is shown.";
 $("results").replaceChildren(...result.picks.map((p,index)=>buildPick(p,index,result.cap)));
 $("empty").hidden=result.picks.length>0;
 if(!result.picks.length){
  $("empty").replaceChildren(node("span",{},"◎"),node("h3",{},"Let's refine your meal."),node("p",{},result.emptyReason));
  $("empty").querySelector("span").setAttribute("aria-hidden","true");
 } 
 return result;
}
function parseAndShow(source=""){
 const raw=$("prompt").value;
 try{
  intent=parseIntent(raw,preferences);
  const result=showResults(source);
  $("prompt-status").textContent=result.picks.length?"Shortlist ready. Check your interpreted preferences.":"No matching meal. Refine the preferences below.";
  if(source!=="example"&&matchMedia("(max-width: 860px)").matches)
    $("result-title").scrollIntoView({behavior:matchMedia("(prefers-reduced-motion: reduce)").matches?"instant":"smooth",block:"start"});
 }catch(error){$("prompt-status").textContent=error.message}
}
$("prompt").addEventListener("input",()=>{$("char-count").textContent=$("prompt").value.length+" / 600"});
$("craving-form").addEventListener("submit",e=>{e.preventDefault();parseAndShow()});
for(const btn of document.querySelectorAll("[data-prompt]"))btn.addEventListener("click",()=>{$("prompt").value=btn.dataset.prompt;$("prompt").dispatchEvent(new Event("input"));parseAndShow()});
$("refine-form").addEventListener("submit",e=>{
 e.preventDefault();try{intent=readControls();const result=showResults();$("refine-status").textContent=result.picks.length?"Shortlist updated.":"No matching meal.";}
 catch(error){$("refine-status").textContent=error.message}
});
function openOrder(pick){
 selected=pick;$("order-rest").textContent=pick.restaurant.name+" · fictional sample";
 $("order-items").replaceChildren(...pick.items.map(({dish,quantity})=>{const row=node("li");row.append(node("span",{},quantity+"× "+dish.name),node("strong",{},rupee(dish.price*quantity)));return row}));
 const breakdown=[["Item subtotal",rupee(pick.subtotal)],["Mock delivery fee",rupee(pick.fee)],["Demo total",rupee(pick.total)]];
 $("order-cost").replaceChildren(...breakdown.map(([key,value])=>{const row=node("div");row.append(node("dt",{},key),node("dd",{},value));return row}));
 $("copy-status").textContent="";$("order-text").hidden=true;$("order-dialog").showModal();
}
$("copy-order").addEventListener("click",async()=>{
 const text=orderSummary(selected);
 try {
  if(!navigator.clipboard?.writeText)throw Error("Clipboard unavailable");
  await navigator.clipboard.writeText(text);$("copy-status").textContent="Meal summary copied. Nothing was ordered.";
 }catch{
  $("order-text").hidden=false;$("order-text").value=text;$("order-text").select();$("copy-status").textContent="Clipboard unavailable. Select and copy the text above.";
 }
});
$("save-prefs").addEventListener("click",()=>{
 try{
  const next=readControls();
  preferences={diet:next.diet,spice:next.spice,cuisine:next.cuisine};
  localStorage.setItem(storeKey,JSON.stringify(preferences));$("prefs-status").textContent="Defaults saved locally. New cravings may override them.";
 }catch(error){$("prefs-status").textContent=error.message}
});
$("clear-prefs").addEventListener("click",()=>{
 preferences={};try{localStorage.removeItem(storeKey);$("prefs-status").textContent="Saved defaults cleared."}catch{$("prefs-status").textContent="Storage unavailable; defaults are cleared for this session."}
});
$("reset-btn").addEventListener("click",()=>{
 $("prompt").value="";$("prompt").dispatchEvent(new Event("input"));intent=normalizeIntent({...defaultIntent,...preferences});
 fillControls();tagsFromIntent();currentPicks=[];selected=null;$("results").replaceChildren();$("result-count").textContent="0 picks";
 $("result-caption").textContent="Tell us your next craving."; $("empty").hidden=false;$("empty").replaceChildren(node("h3",{},"Your table is ready."),node("p",{},"Describe a craving to see a fresh shortlist."));
 $("budget-card").hidden=true;$("prompt-status").textContent="";$("refine-status").textContent="";$("prompt").focus()
});
if(Object.values(preferences).some(v=>v&&v!=="any"))$("prefs-status").textContent="Saved local defaults are available.";
$("prompt").value=example;$("prompt").dispatchEvent(new Event("input"));parseAndShow("example");
