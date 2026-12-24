// Original fictional demo menu. Prices and fees are synthetic INR values, not live offers.
// Ingredient tags are illustrative, not verified allergen declarations.
const main = (id,name,price,diet,heat,moods,times,cravings,ingredients=[]) =>
  ({id,name,price,diet,heat,moods,times,cravings,ingredients,kind:"main"});
const side = (id,name,price,diet,heat,moods,ingredients=[]) =>
  ({id,name,price,diet,heat,moods,times:["any"],cravings:[],ingredients,kind:"side"});
const drink = (id,name,price,diet,moods,ingredients=[]) =>
  ({id,name,price,diet,heat:0,moods,times:["any"],cravings:[],ingredients,kind:"drink"});

export const restaurants = [
  {id:"masala",name:"Masala Yard",cuisine:"North Indian",symbol:"✳",color:"terracotta",fee:29,
    dishes:[
      main("masala-paneer","Paneer tikka rice bowl",165,"vegetarian",2,["comfort","indulgent"],["lunch","dinner"],["paneer","rice","bowl"],["dairy"]),
      main("masala-dal","Dal & cumin rice",125,"vegan",1,["comfort","light"],["lunch","dinner","late-night"],["dal","rice","bowl"]),
      main("masala-khichdi","Moong khichdi",115,"vegan",0,["comfort","light"],["lunch","dinner","late-night"],["khichdi","rice"]),
      main("masala-chicken","Tandoori chicken rice bowl",195,"nonveg",3,["energy","indulgent"],["lunch","dinner"],["chicken","rice","bowl"],["dairy"]),
      main("masala-paratha","Aloo paratha & curd",135,"vegetarian",1,["comfort","energy"],["breakfast","lunch"],["paratha"],["gluten","dairy"]),
      side("masala-chana","Roasted chana salad",55,"vegan",1,["energy","light"]),
      side("masala-papad","Jeera papad",35,"vegan",1,["comfort"]),
      drink("masala-lassi","Mint chaas",45,"vegetarian",["light","comfort"],["dairy"]),
      drink("masala-lime","Nimbu pani",40,"vegan",["light","energy"])
    ]},
  {id:"tiffin",name:"Morning Tiffin",cuisine:"South Indian",symbol:"◉",color:"saffron",fee:24,
    dishes:[
      main("tiffin-idli","Idli & sambar plate",95,"vegan",1,["light","comfort"],["breakfast","lunch"],["idli","sambar"]),
      main("tiffin-dosa","Crispy masala dosa",130,"vegan",2,["comfort","indulgent"],["breakfast","lunch","dinner"],["dosa"]),
      main("tiffin-pongal","Pepper pongal",110,"vegetarian",1,["comfort"],["breakfast","dinner"],["rice","pongal"],["dairy"]),
      main("tiffin-rice","Tomato rice & beans",120,"vegan",1,["light","energy"],["lunch","dinner"],["rice"]),
      side("tiffin-vada","Medu vada pair",45,"vegan",1,["comfort","indulgent"]),
      side("tiffin-sundal","Chickpea sundal",40,"vegan",0,["light","energy"]),
      drink("tiffin-coffee","Filter coffee",45,"vegetarian",["energy","comfort"],["dairy"]),
      drink("tiffin-coconut","Coconut water",55,"vegan",["light","energy"])
    ]},
  {id:"green",name:"Green Thread",cuisine:"Mediterranean",symbol:"✿",color:"sage",fee:32,
    dishes:[
      main("green-bowl","Lemon chickpea grain bowl",185,"vegan",0,["energy","light"],["lunch","dinner"],["bowl","salad"],["gluten"]),
      main("green-wrap","Falafel herb wrap",160,"vegan",1,["energy","light"],["lunch","dinner"],["wrap","falafel"],["gluten","sesame"]),
      main("green-salad","Crunchy garden salad",145,"vegan",0,["light"],["lunch","dinner"],["salad"],["nuts"]),
      main("green-chicken","Grilled chicken salad",210,"nonveg",1,["energy","light"],["lunch","dinner"],["salad","chicken"],[]),
      main("green-oats","Apple cinnamon oats",110,"vegan",0,["energy","light","comfort"],["breakfast"],["oats"],["nuts","gluten"]),
      side("green-hummus","Hummus & cucumber",65,"vegan",0,["light","energy"],["sesame"]),
      side("green-potato","Herb potato wedges",60,"vegan",1,["comfort","indulgent"]),
      drink("green-tea","Iced mint tea",50,"vegan",["energy","light"])
    ]},
  {id:"wok",name:"Wok After Dark",cuisine:"Indo-Chinese",symbol:"≈",color:"ink",fee:36,
    dishes:[
      main("wok-noodle","Chilli garlic noodles",155,"vegan",3,["indulgent","comfort"],["lunch","dinner","late-night"],["noodles"],["gluten","soy"]),
      main("wok-rice","Ginger tofu rice",150,"vegan",1,["light","energy"],["lunch","dinner"],["rice","tofu","bowl"],["soy"]),
      main("wok-chicken","Schezwan chicken rice",195,"nonveg",3,["energy","indulgent"],["lunch","dinner","late-night"],["chicken","rice"],["soy"]),
      main("wok-soup","Vegetable noodle soup",125,"vegan",0,["comfort","light"],["dinner","late-night"],["noodles","soup"],["gluten","soy"]),
      side("wok-corn","Crispy chilli corn",75,"vegan",2,["indulgent"],["gluten"]),
      side("wok-edamame","Edamame & sea salt",65,"vegan",0,["energy","light"],["soy"]),
      drink("wok-lemon","Lemon soda",45,"vegan",["light","energy"])
    ]},
  {id:"slice",name:"Slice & Stories",cuisine:"Italian",symbol:"◒",color:"tomato",fee:39,
    dishes:[
      main("slice-margherita","Margherita personal pizza",195,"vegetarian",0,["indulgent","comfort"],["lunch","dinner","late-night"],["pizza"],["gluten","dairy"]),
      main("slice-mushroom","Roasted mushroom pizza",225,"vegetarian",1,["indulgent","comfort"],["lunch","dinner","late-night"],["pizza"],["gluten","dairy"]),
      main("slice-pasta","Tomato basil pasta",165,"vegan",1,["comfort","light"],["lunch","dinner"],["pasta"],["gluten"]),
      main("slice-chicken","Spicy chicken personal pizza",250,"nonveg",3,["indulgent","energy"],["lunch","dinner","late-night"],["pizza","chicken"],["gluten","dairy"]),
      side("slice-bread","Garlic bread slices",65,"vegetarian",0,["indulgent","comfort"],["gluten","dairy"]),
      side("slice-salad","Rocket side salad",60,"vegan",0,["light"]),
      drink("slice-orange","Orange cooler",55,"vegan",["light","energy"])
    ]},
  {id:"rice",name:"Rice & Rhythm",cuisine:"Indian",symbol:"◆",color:"plum",fee:30,
    dishes:[
      main("rice-biryani","Vegetable biryani",155,"vegan",2,["comfort","indulgent"],["lunch","dinner","late-night"],["biryani","rice"]),
      main("rice-chicken","Chicken biryani",190,"nonveg",2,["indulgent","comfort"],["lunch","dinner","late-night"],["biryani","rice","chicken"]),
      main("rice-egg","Egg fried rice",145,"nonveg",1,["comfort","energy"],["lunch","dinner"],["rice","egg"],["egg"]),
      main("rice-millet","Millet vegetable bowl",140,"vegan",0,["light","energy"],["breakfast","lunch","dinner"],["bowl","rice"]),
      side("rice-raita","Cucumber raita",35,"vegetarian",0,["light","comfort"],["dairy"]),
      side("rice-peanut","Peanut cucumber chaat",45,"vegan",1,["energy","light"],["peanuts"]),
      drink("rice-ginger","Ginger lime cooler",45,"vegan",["light","energy"])
    ]},
];
export const cuisines = ["any",...new Set(restaurants.map(r=>r.cuisine))];
export const allergenTags = ["dairy","gluten","nuts","peanuts","egg","soy","sesame"];
export const moods = ["any","comfort","energy","indulgent","light"];
export const mealTimes = ["any","breakfast","lunch","dinner","late-night"];
export const spiceOptions = ["any","mild","medium","hot"];
export const dietOptions = ["any","vegetarian","vegan","nonveg"];
export const occasions = ["solo","family","friends","office","date","any"];
