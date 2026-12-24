import test from "node:test";
import assert from "node:assert/strict";
import {parseIntent,normalizeIntent,budgetCap,defaultIntent} from "../src/intent.mjs";
import {recommend,orderSummary} from "../src/recommend.mjs";
import {restaurants} from "../src/menu.mjs";

test("natural language captures exact budget basis and diners",()=>{
 const i=parseIntent("Light vegan office lunch for three, ₹200 each, mild");
 assert.equal(i.budget,200);assert.equal(i.budgetMode,"each");assert.equal(i.people,3);assert.equal(budgetCap(i),600);
 assert.equal(i.mood,"light");assert.equal(i.diet,"vegan");assert.equal(i.spice,"mild");assert.equal(i.mealTime,"lunch");assert.equal(i.occasion,"office");
});
test("price range, Indian comma and multiple limits",()=>{
 assert.equal(parseIntent("₹200–₹400 pizza for two").budget,400);
 assert.equal(parseIntent("budget INR 1,000 for four").budget,1000);
 assert.equal(parseIntent("budget ₹1,00,000").budget,100000);
 const r=parseIntent("under ₹500 and under ₹300");
 assert.equal(r.budget,300);assert.match(r.warnings.join(" "),/Multiple budgets/);
 assert.equal(parseIntent("₹250, vegetarian").budget,250);
 assert.equal(parseIntent("under 500 or ₹200").budget,200);
 const mixed=parseIntent("₹500 total and ₹300 each, for two");assert.equal(mixed.budgetMode,"total");assert.equal(budgetCap(mixed),300);
 assert.throws(()=>parseIntent("budget ₹0"),/valid whole INR/);
 assert.throws(()=>parseIntent("₹1000000"),/valid whole INR/);
});
test("explicit avoidance list and conservative nuts / peanuts",()=>{
 const i=parseIntent("Vegan wrap, no dairy, nuts or gluten, no pizza, not spicy");
 assert.deepEqual(i.cravings,["wrap"]);assert.deepEqual(i.avoidCravings,["pizza"]);
 assert.deepEqual(new Set(i.exclude),new Set(["dairy","nuts","gluten","peanuts"]));
 assert.equal(i.spice,"mild");
 assert.equal(parseIntent("don't want pizza or dairy").exclude.includes("dairy"),true);
});
test("unsupported nutrition and allergy goals are surfaced",()=>{
 const i=parseIntent("Under 500 calories, high protein and allergic to peanuts");
 assert.equal(i.budget,null);assert(i.exclude.includes("peanuts"));assert(i.warnings.some(w=>w.includes("no verified nutrition")));assert(i.warnings.some(w=>w.includes("allergy-safe")));
});
test("saved defaults can be overwritten by explicit new intent",()=>{
 const i=parseIntent("Vegetarian pizza, mild, Italian under 500",{diet:"vegan",spice:"hot",cuisine:"Mediterranean"});
 assert.equal(i.diet,"vegetarian");assert.equal(i.spice,"mild");assert.equal(i.cuisine,"Italian");
 assert.equal(parseIntent("comfort dinner",{diet:"vegan"}).diet,"vegan");
});
test("input validation rejects invalid values",()=>{
 for(const value of [{people:0},{people:9},{budget:20.5},{budget:-1},{diet:"invalid"},{cravings:["invalid"]}])assert.throws(()=>normalizeIntent({...defaultIntent,...value}));
 assert.throws(()=>parseIntent(" "));
});
test("same-restaurant exact totals, quantities, and no hidden fee",()=>{
 const intent=parseIntent("Family vegetarian dinner for four, ₹180 each, mild");
 const result=recommend(intent);
 assert(result.picks.length);
 for(const pick of result.picks){
  assert.equal(pick.total,pick.subtotal+pick.fee);
  assert.equal(pick.subtotal,pick.items.reduce((sum,x)=>sum+x.quantity*x.dish.price,0));
  assert(pick.total<=720);
  assert.equal(pick.remaining,720-pick.total);
  assert.equal(pick.items.filter(x=>x.dish.kind==="main").reduce((n,x)=>n+x.quantity,0),4);
  const venue=restaurants.find(x=>x.id===pick.restaurant.id);
  assert(pick.items.every(x=>venue.dishes.includes(x.dish)));
  assert(pick.items.every(x=>x.dish.diet!=="nonveg"&&x.dish.heat<=1));
 }
});
test("craving, spice and cuisine rank matches when feasible",()=>{
 const result=recommend(parseIntent("Spicy noodles for 2 under ₹500, Indo-Chinese"));
 assert.equal(result.picks[0].restaurant.id,"wok");assert(result.picks[0].items.some(x=>x.dish.id==="wok-noodle"));
 assert(result.picks[0].reasons.some(x=>x.includes("Craving match")));
 const nonveg=recommend(parseIntent("Non-veg dinner for 2 under ₹600"));
 assert(nonveg.picks.length&&nonveg.picks.every(p=>p.items.some(x=>x.dish.kind==="main"&&x.dish.diet==="nonveg")));
});
test("empty results give cheapest compatible basket without breaking cap",()=>{
 const r=recommend(parseIntent("Pizza for eight under ₹20"));
 assert.deepEqual(r.picks,[]);assert(r.cheapest>20);assert.match(r.emptyReason,/cheapest eligible/);
});
test("diet, time, avoidance and budget invariants across diverse requests",()=>{
 let successful=0;
 for(const diet of ["vegan","vegetarian","nonveg","any"])for(const spice of ["mild","medium","hot"])for(const people of [1,3,8]){
   const result=recommend({...defaultIntent,diet,spice,people,budget:185,budgetMode:"each",exclude:["nuts","peanuts"],avoidCravings:["pizza"],mealTime:"lunch",mood:"light"});
   for(const pick of result.picks){
     successful++;
     assert(pick.total<=people*185);
     assert.equal(pick.items.filter(x=>x.dish.kind==="main").reduce((n,x)=>n+x.quantity,0),people);
     for(const item of pick.items){
       if(diet==="vegan")assert.equal(item.dish.diet,"vegan");
       if(diet==="vegetarian")assert.notEqual(item.dish.diet,"nonveg");
       assert(!item.dish.ingredients.some(x=>["nuts","peanuts"].includes(x)));
       assert(!item.dish.cravings.includes("pizza"));
       assert(item.dish.heat<=(spice==="mild"?1:spice==="medium"?2:3));
       if(item.dish.kind==="main")assert(item.dish.times.includes("lunch"));
     }
     if(diet==="nonveg")assert(pick.items.some(x=>x.dish.kind==="main"&&x.dish.diet==="nonveg"));
   }
 }
 assert(successful>30);
});
test("stable shortlist, explicit tradeoffs, no real order",()=>{
 const i=parseIntent("Vegan pizza, under ₹250");const a=recommend(i),b=recommend(i);
 assert.deepEqual(a.picks.map(x=>x.id),b.picks.map(x=>x.id));
 assert(a.picks.every(x=>x.tradeoffs.some(t=>t.includes("No exact"))));
 const text=orderSummary(a.picks[0]);assert.match(text,/SIMULATED ORDER PREVIEW/);assert.match(text,/No order placed or payment processed/);assert.match(text,new RegExp(String(a.picks[0].total)));
});
