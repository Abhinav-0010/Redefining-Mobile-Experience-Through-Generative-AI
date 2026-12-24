import { cuisines, moods, mealTimes, spiceOptions, dietOptions, occasions, allergenTags } from "./menu.mjs";

const numberWords={one:1,two:2,three:3,four:4,five:5,six:6,seven:7,eight:8};
const escape = s => s.replace(/[.*+?^${}()|[\]\\]/g,"\\$&");
const word = (text,term) => new RegExp("\\b"+escape(term)+"\\b","i").test(text);
export const cravingTerms=["biryani","pizza","pasta","noodles","dosa","idli","rice","dal","khichdi","paneer","chicken","salad","wrap","soup","bowl","falafel","oats","paratha","pongal","tofu","sambar","egg"];
export const defaultIntent = Object.freeze({budget:null,budgetMode:"total",people:1,mood:"any",diet:"any",spice:"any",mealTime:"any",occasion:"any",cuisine:"any",cravings:[],avoidCravings:[],exclude:[],warnings:[]});

const distinct=(values)=>[...new Set(values)];
export function normalizeIntent(value={}) {
  const i={...defaultIntent,...value};
  const allowed=(value, opts, name)=>{if(!opts.includes(value))throw Error("Invalid "+name);return value};
  i.budget = i.budget === null || i.budget === "" || i.budget === undefined ? null : Number(i.budget);
  if(i.budget!==null && (!Number.isSafeInteger(i.budget)||i.budget<1||i.budget>100000))throw Error("Budget must be a whole INR amount between 1 and 100,000.");
  i.people=Number(i.people);
  if(!Number.isInteger(i.people)||i.people<1||i.people>8)throw Error("Party size must be between 1 and 8.");
  for(const [key,opts] of Object.entries({budgetMode:["total","each"],mood:moods,diet:dietOptions,spice:spiceOptions,mealTime:mealTimes,occasion:occasions,cuisine:cuisines}))allowed(i[key],opts,key);
  for(const [key,opts] of Object.entries({cravings:cravingTerms,avoidCravings:cravingTerms,exclude:allergenTags})){
    if(!Array.isArray(i[key])||i[key].some(v=>!opts.includes(v)))throw Error("Invalid "+key);
    i[key]=distinct(i[key]);
  }
  i.warnings=Array.isArray(i.warnings)?i.warnings.map(String):[];
  return i;
}
const amountPattern="(\\d{1,2}(?:,\\d{2})*,\\d{3}|\\d{1,3}(?:,\\d{3})+|\\d{1,6})(?:\\.\\d{1,2})?(?!\\d|,\\d|\\.\\d)";
const moneyExpr="(?:₹|rs\\.?\\s*|inr\\s*)";
function parseAmount(raw){const n=Number(raw.replaceAll(",",""));return n>=1&&n<=100000?Math.floor(n):null;}
function extractBudget(t,warnings){
  // An upper bound in a price range is interpreted as the user's cap.
  const range=new RegExp(moneyExpr+"?\\s*"+amountPattern+"\\s*(?:-|–|to)\\s*"+moneyExpr+"?\\s*"+amountPattern,"i");
  const explicitRange=t.match(range);
  if(explicitRange && /(?:₹|rs\.?|inr|budget|under|between)/i.test(t)){
    const n=parseAmount(explicitRange[2]);if(n!==null){warnings.push("The upper end of your price range is treated as a cap.");return n;}
  }
  const patterns=[
    new RegExp("(?:under|below|within|up to|upto|at most|max(?:imum)?|less than|budget(?:\\s+is|\\s+of)?|around|about|spend(?:ing)?)\\s*[:=]?\\s*"+moneyExpr+"?\\s*"+amountPattern+"(?!\\s*(?:calories|kcal|cal|grams)\\b)","ig"),
    new RegExp(moneyExpr+"\\s*"+amountPattern,"ig"),
    new RegExp(amountPattern+"\\s*(?:rupees|rs\\.?(?=\\W|$)|inr)","ig")
  ];
  const matches=patterns.flatMap(rx=>[...t.matchAll(rx)].map(m=>parseAmount(m[1])).filter(n=>n!==null));
  if(matches.length){if(new Set(matches).size>1)warnings.push("Multiple budgets detected. Using the lowest stated cap; review it.");return Math.min(...matches)}
  return null;
}
function isNegated(t,term){
  const rx= new RegExp("\\b(?:no|not|without|avoid|skip|don't want|do not want|can't eat|cannot eat)\\s+(?:any\\s+)?"+escape(term)+"\\b","i");
  if(rx.test(t))return true;
  // Recognize an explicit negative list: "no dairy, nuts or peanuts".
  const terms=[...cravingTerms,"dairy","milk","lactose","cheese","gluten","wheat","nuts","tree nuts","peanuts","peanut","eggs","soy","soya","sesame","meat","non-veg"];
  const union=terms.sort((a,b)=>b.length-a.length).map(escape).join("|");
  const list=new RegExp("\\b(?:no|not|without|avoid|skip|don't want|do not want|can't eat|cannot eat)\\s+(?:any\\s+)?((?:"+union+")(?:\\s*(?:,|and|or)\\s*(?:"+union+")){1,5})\\b","ig");
  return [...t.matchAll(list)].some(m=>word(m[1],term));
}
export function parseIntent(text,preferences={}) {
  if(typeof text!=="string"||text.trim().length<2)throw Error("Tell GoodieAI what you feel like eating.");
  if(text.length>600)throw Error("Keep your craving under 600 characters.");
  const t=text.toLowerCase().replace(/’/g,"'");
  const warnings=[];let i={...defaultIntent,cravings:[],avoidCravings:[],exclude:[],warnings};
  // A saved preference is an explicit starting point. Current message can override it.
  if(dietOptions.includes(preferences.diet))i.diet=preferences.diet;
  if(spiceOptions.includes(preferences.spice))i.spice=preferences.spice;
  if(cuisines.includes(preferences.cuisine))i.cuisine=preferences.cuisine;
  i.budget=extractBudget(t,warnings);
  if(i.budget===null && (/(?:₹|\b(?:rs\.?|inr|budget(?:\s+is|\s+of)?)\b)\s*[:=]?\s*[-+]?\d/i.test(t) || /\b(?:under|below|within|up to|max(?:imum)?)\s*[-+]?\d/i.test(t)&&!/\b(?:calories|kcal|cal|grams)\b/i.test(t)))throw Error("Could not read a valid whole INR budget between ₹1 and ₹100,000. Review your amount.");
  i.budgetMode=/\b(each|per person|per diner|per head|per plate)\b/i.test(t)?"each":"total";
  if(i.budgetMode==="each" && /\b(total|in all|overall)\b/i.test(t)){i.budgetMode="total";warnings.push("Both total and per-diner budgets mentioned. Conservatively using a total cap; review it.");}
  const party=t.match(/\b(?:for|serves?|group of|party of)\s+(one|two|three|four|five|six|seven|eight|\d+)\b/i)
    ||t.match(/\b(one|two|three|four|five|six|seven|eight|\d+)\s+(?:people|persons?|guests?|of us)\b/i);
  if(party){const n=numberWords[party[1]]??Number(party[1]);if(n>=1&&n<=8)i.people=n;else warnings.push("Party size outside 1–8 is not supported; review the number of diners.")}
  if(/\b(?:solo|just me|myself|for one)\b/.test(t))i.occasion="solo";
  else if(/\b(?:family|parents|kids)\b/.test(t))i.occasion="family";
  else if(/\b(?:office|work lunch|colleagues|team)\b/.test(t))i.occasion="office";
  else if(/\b(?:friends|party|hangout)\b/.test(t))i.occasion="friends";
  else if(/\b(?:date night|date)\b/.test(t))i.occasion="date";
  if(/\b(?:family|group|friends|team)\b/.test(t)&&!party)warnings.push("No party size given: starting with one main. Edit diners if needed.");
  if(/\b(?:vegan|plant based|plant-based|no animal products)\b/.test(t))i.diet="vegan";
  else if(/\b(?:non[- ]?veg(?:etarian)?|meat eater)\b/.test(t)&&!isNegated(t,"non-veg")&&!isNegated(t,"meat"))i.diet="nonveg";
  else if(/\b(?:vegetarian|veg|no meat|pure veg)\b/.test(t))i.diet="vegetarian";
  else if(/\b(?:any diet|no dietary restrictions)\b/.test(t))i.diet="any";
  if(/\b(?:not spicy|no spice|no chilli|mild|low spice|less spicy|not hot)\b/.test(t))i.spice="mild";
  else if(/\b(?:medium spicy|moderate spice|medium spice)\b/.test(t))i.spice="medium";
  else if(/\b(?:spicy|extra hot|hot food|chilli|fiery)\b/.test(t))i.spice="hot";
  else if(/\b(?:any spice|any heat)\b/.test(t))i.spice="any";
  if(/\b(?:comfort|cozy|cozy meal|cosy|sad|warm|homesick)\b/.test(t))i.mood="comfort";
  else if(/\b(?:energy|energizing|fitness|protein|workout|fuel|active)\b/.test(t))i.mood="energy";
  else if(/\b(?:indulgent|indulgence|celebrat|celebration|treat|rich|cheat meal)\b/.test(t))i.mood="indulgent";
  else if(/\b(?:light|fresh|not heavy|refreshing)\b/.test(t))i.mood="light";
  if(/\b(?:late[- ]night|midnight)\b/.test(t))i.mealTime="late-night";
  else for(const time of ["breakfast","lunch","dinner"])if(word(t,time)){i.mealTime=time;break}
  for(const cuisine of [...cuisines].filter(c=>c!=="any").sort((a,b)=>b.length-a.length)){
    if(word(t,cuisine.toLowerCase())){i.cuisine=cuisine;break}
  }
  // Recognized craving and avoidance are distinct. Explicit "no pizza" never becomes a craving.
  i.cravings=cravingTerms.filter(term=>word(t,term)&&!isNegated(t,term));
  i.avoidCravings=cravingTerms.filter(term=>isNegated(t,term));
  const groups={dairy:["dairy","milk","lactose","cheese"],gluten:["gluten","wheat"],nuts:["nuts","tree nuts"],peanuts:["peanuts","peanut"],egg:["egg","eggs"],soy:["soy","soya"],sesame:["sesame"]};
  i.exclude=Object.entries(groups).filter(([_,terms])=>terms.some(term=>isNegated(t,term)||new RegExp("\\b"+escape(term)+"[- ]free\\b|\\b(?:allergic to|allergy to)\\s+"+escape(term)+"\\b","i").test(t))).map(([tag])=>tag);
  if(isNegated(t,"nuts")||/\bnut[- ]free\b/.test(t)){i.exclude=distinct([...i.exclude,"nuts","peanuts"]);}
  if(/\b(?:calories|kcal|macros|carbs|grams of protein)\b/i.test(t))warnings.push("The demo has no verified nutrition data and cannot enforce calorie or macro goals.");
  if(/allerg|anaphyl|celiac|coeliac/i.test(t))warnings.push("This is a fictional menu, not an allergy-safe service. Always verify ingredients and cross-contact with a real restaurant.");
  if(i.cravings.length===0&&i.budget===null&&i.mood==="any"&&i.diet==="any"&&i.cuisine==="any"&&i.spice==="any"&&i.mealTime==="any")warnings.push("No supported specific constraint found; showing a general starter shortlist. Edit the controls if the request was misunderstood.");
  return normalizeIntent(i);
}
export const budgetCap=i=>i.budget===null?null:i.budget*(i.budgetMode==="each"?i.people:1);
