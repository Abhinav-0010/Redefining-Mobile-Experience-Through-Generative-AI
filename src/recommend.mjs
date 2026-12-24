import { restaurants as demoRestaurants } from "./menu.mjs";
import { budgetCap, normalizeIntent } from "./intent.mjs";

const sum = (items)=>items.reduce((a,{dish,quantity})=>a+dish.price*quantity,0);
const MAX_PICKS=4;

function compatible(dish,intent) {
  if(intent.diet==="vegan" && dish.diet!=="vegan")return false;
  if(intent.diet==="vegetarian" && dish.diet==="nonveg")return false;
  if(dish.heat > (intent.spice==="mild"?1:intent.spice==="medium"?2:3))return false;
  if(dish.ingredients.some(tag=>intent.exclude.includes(tag)))return false;
  if(dish.cravings.some(tag=>intent.avoidCravings.includes(tag)))return false;
  if(dish.kind==="main" && intent.mealTime!=="any" && !dish.times.includes(intent.mealTime)&&!dish.times.includes("any"))return false;
  return true;
}
function dishScore(dish,i) {
  let score=0;
  if(i.mood!=="any"&&dish.moods.includes(i.mood))score+=4;
  if(i.cravings.some(tag=>dish.cravings.includes(tag)))score+=9;
  if(i.spice==="hot")score+=dish.heat===3?3:dish.heat===2?1:0;
  return score;
}
function explanation(restaurant,items,intent,total) {
  const mains=items.filter(x=>x.dish.kind==="main");
  const mainNames=[...new Set(mains.map(x=>x.dish.name))];
  const reasons=[],tradeoffs=[];
  const cravings=intent.cravings.filter(c=>mains.some(x=>x.dish.cravings.includes(c)));
  if(cravings.length)reasons.push("Craving match: "+cravings.join(", ")+".");
  else if(intent.cravings.length)tradeoffs.push("No exact "+intent.cravings.join("/")+" craving in this shortlist; this is an alternative.");
  const moodMatches=mains.filter(x=>x.dish.moods.includes(intent.mood)).reduce((n,x)=>n+x.quantity,0);
  if(intent.mood!=="any"){
    if(moodMatches)reasons.push(moodMatches===intent.people?"All mains match your "+intent.mood+" mood.":moodMatches+" of "+intent.people+" mains match your "+intent.mood+" mood.");
    else tradeoffs.push("No main was specifically tagged for "+intent.mood+".");
  }
  if(intent.cuisine!=="any"){
    if(restaurant.cuisine===intent.cuisine)reasons.push("Cuisine match: "+intent.cuisine+".");
    else tradeoffs.push("Different cuisine ("+restaurant.cuisine+"); ranked as another option.");
  }
  if(intent.diet==="vegan"||intent.diet==="vegetarian")reasons.push("All selected sample dishes are marked "+intent.diet+"-compatible.");
  if(intent.diet==="nonveg")reasons.push("Includes at least one non-vegetarian main.");
  if(intent.spice==="mild"||intent.spice==="medium")reasons.push("No sample item exceeds your "+intent.spice+" spice limit.");
  if(intent.spice==="hot"){
    if(mains.some(x=>x.dish.heat===3))reasons.push("Includes a hot-spice main.");
    else tradeoffs.push("No hot-spice main in this combo.");
  }
  if(intent.mealTime!=="any")reasons.push("Mains tagged for "+intent.mealTime.replace("-"," ")+".");
  if(intent.exclude.length)reasons.push("Removed sample ingredients tagged "+intent.exclude.join(", ")+"; not allergy verified.");
  reasons.push(intent.people===1?"One main for one diner.":intent.people+" main servings for "+intent.people+" diners.");
  if(items.some(x=>x.dish.kind==="side"))reasons.push("Includes a shared side.");
  if(items.some(x=>x.dish.kind==="drink"))reasons.push("Includes one drink per diner.");
  const cap=budgetCap(intent);
  if(cap!==null)reasons.push("₹"+(cap-total)+" left under the ₹"+cap+" total cap, including mock fee.");
  if(reasons.length===1)reasons.unshift("A simple starting point from the fictional menu.");
  return {reasons,tradeoffs,mainNames};
}

function chooseBaskets(mains,people,visitor,start=0,items=[],price=0,remaining=people){
  if(!remaining){visitor(items,price);return}
  for(let j=start;j<mains.length;j++){
    const dish=mains[j],last=items.at(-1),repeated=last?.dish.id===dish.id;
    const next=repeated?[...items.slice(0,-1),{dish,quantity:last.quantity+1}]:[...items,{dish,quantity:1}];
    chooseBaskets(mains,people,visitor,j,next,price+dish.price,remaining-1);
  }
}

export function recommend(raw,restaurants=demoRestaurants,{maxPicks=MAX_PICKS}={}) {
  const intent=normalizeIntent(raw);
  if(!Array.isArray(restaurants))throw Error("Missing menu");
  if(!Number.isInteger(maxPicks)||maxPicks<1||maxPicks>10)throw Error("Invalid shortlist limit");
  const cap=budgetCap(intent);
  let cheapest=null, combosConsidered=0, matchingRestaurants=0;
  const options=[];
  for(const rest of restaurants){
    const available=rest.dishes.filter(d=>compatible(d,intent));
    const mains=available.filter(d=>d.kind==="main");
    if(!mains.length)continue;
    // Extras are optional. One side serves up to two diners in the fictional menu;
    // a drink is one serving per diner. All items originate at the same venue.
    const sides=[null,...available.filter(d=>d.kind==="side")];
    const drinks=[null,...available.filter(d=>d.kind==="drink")];
    let best=null;
    chooseBaskets(mains,intent.people,(basket,mainPrice)=>{
      if(intent.diet==="nonveg"&&!basket.some(x=>x.dish.diet==="nonveg"))return;
      const base=mainPrice+rest.fee;
      cheapest=cheapest===null?base:Math.min(cheapest,base);
      if(cap!==null&&base>cap)return;
      const mainScore=basket.reduce((n,x)=>n+dishScore(x.dish,intent)*x.quantity,0)/intent.people;
      const variety=basket.length>1?Math.min(1,(basket.length-1)*.25):0;
      const cuisineScore=intent.cuisine===rest.cuisine?4:0;
      for(const side of sides){
        for(const drink of drinks){
          const combo=[...basket];
          if(side)combo.push({dish:side,quantity:Math.ceil(intent.people/2)});
          if(drink)combo.push({dish:drink,quantity:intent.people});
          const subtotal=sum(combo),total=subtotal+rest.fee;
          combosConsidered++;
          if(cap!==null&&total>cap)continue;
          const occasionBonus=(side&&(intent.occasion==="family"||intent.occasion==="friends")) ? .35 : 0;
          const extraScore=(side ? .65 : 0)+(drink ? .35 : 0)+occasionBonus;
          const moodExtra=(side?.moods.includes(intent.mood) ? .15 : 0)+(drink?.moods.includes(intent.mood) ? .15 : 0);
          const score=mainScore+variety+cuisineScore+extraScore+moodExtra-total/(intent.people*200);
          // Deterministic tie-break: lower total, then identifiers.
          const id=rest.id+":"+combo.map(x=>x.dish.id+"x"+x.quantity).join("+");
          const candidate={id,restaurant:rest,items:combo,subtotal,fee:rest.fee,total,
            remaining:cap===null?null:cap-total,score,people:intent.people};
          if(!best||score>best.score+1e-10||Math.abs(score-best.score)<=1e-10&&(total<best.total||total===best.total&&id<best.id))best=candidate;
        }
      }
    });
    if(best){matchingRestaurants++;options.push({...best,...explanation(rest,best.items,intent,best.total)})}
  }
  options.sort((a,b)=>b.score-a.score||a.total-b.total||a.id.localeCompare(b.id));
  const picks=options.slice(0,maxPicks);
  const emptyReason=picks.length?null:cheapest!==null&&cap!==null
    ? "No compatible combo fits ₹"+cap+". The cheapest eligible main basket including the mock fee is ₹"+cheapest+"."
    : "No sample restaurant has enough compatible main servings with these restrictions. Change a constraint deliberately.";
  return {intent,cap,picks,cheapest,emptyReason,matchingRestaurants,combosConsidered};
}

export function orderSummary(pick){
  if(!pick)throw Error("Select a meal first");
  return [
    "GOODIEAI · SIMULATED ORDER PREVIEW",
    pick.restaurant.name+" (fictional)",
    ...pick.items.map(({dish,quantity})=>quantity+" × "+dish.name+" — ₹"+dish.price*quantity),
    "Items: ₹"+pick.subtotal,
    "Mock delivery fee: ₹"+pick.fee,
    "Demo total: ₹"+pick.total,
    "No order placed or payment processed. Prices and ingredients are synthetic."
  ].join("\n");
}
