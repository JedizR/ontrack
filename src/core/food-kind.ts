// What kind of food a meal is, told from its words alone, so a meal without a photo has a drawing that says what it was
// (src/ui/FoodMark.svelte). English as the food table names things, Thai dishes in both spellings, and Thai script. No table
// has to load for it.
import type { MealItem } from './records';

/** In the order a person picks one: dishes, what is on a plate, bakes and sweets, drinks. */
export const KINDS = [
  'rice', 'noodles', 'soup', 'wok', 'grill', 'chicken', 'meat', 'fish', 'shrimp', 'egg',
  'greens', 'fruit', 'bread', 'burger', 'pizza', 'cake', 'cookie', 'candy', 'icecream', 'snack', 'nuts',
  'coffee', 'tea', 'drink', 'beer', 'milk', 'shake', 'food',
] as const;
export type FoodKind = (typeof KINDS)[number];

// 0 a dish by its name, 1 what a dish is (a soup, a cake, a latte), 2 what is in it, 3 what comes with it. The lowest wins, then the longest word:
// green curry with chicken is a curry, a chicken burger a burger, a rice cracker a snack.
const SAYS: [FoodKind, 0 | 1 | 2 | 3, string][] = [
  ['rice', 0, 'khao man kai|khao man gai|chicken rice|khao kha moo|khao ka moo|khao mu daeng|khao moo daeng|khao mok|khao yam|khao pad|khao phat|khao kluk|biryani|bibimbap|donburi|gyudon|katsudon|risotto|paella|onigiri|nasi lemak|nasi goreng|bak jang|ข้าวมันไก่|ข้าวขาหมู|ข้าวหมูแดง|ข้าวหมูกรอบ|ข้าวหมก|ข้าวผัด|ข้าวยำ|ข้าวคลุก|ข้าวหน้า|ข้าวไข่เจียว'],
  ['rice', 1, 'fried rice|brown rice|white rice|sticky rice|rice bowl|coconut rice|oatmeal|oats|granola|cereal|muesli|oat porridge|overnight oats|corn flakes|frosted flakes|shredded wheat|cornflakes|cheerios|ข้าวเหนียว|ข้าวกล้อง|ข้าวสวย|ข้าวโอ๊ต|โอ๊ต|ซีเรียล|กราโนล่า'],
  ['rice', 2, 'rice|khao|quinoa|couscous|bulgur|ข้าว'],
  ['noodles', 0, 'pad thai|phad thai|pad see ew|pad see eiw|pad si io|pad si ew|rad na|lad na|khao soi|khao soy|khanom jeen|khanom jin|kanom jeen|kuay jap|kuay teow|kway teow|yen ta fo|mee krob|mi krop|pad woon sen|boat noodle|spaghetti bolognese|mac and cheese|ผัดไทย|ผัดซีอิ๊ว|ราดหน้า|ข้าวซอย|ขนมจีน|ก๋วยจั๊บ|ก๋วยเตี๋ยว|กวยเตี๋ยว|เย็นตาโฟ|หมี่กรอบ|ผัดมาม่า'],
  ['noodles', 1, 'noodle|noodle soup|instant noodles|ramen|udon|soba|pho|laksa|pasta|spaghetti|macaroni|penne|lasagna|lasagne|fettuccine|carbonara|ravioli|gnocchi|vermicelli|glass noodle|mama|chow mein|lo mein|yakisoba|bami|ba mee|บะหมี่|หมี่|มาม่า|วุ้นเส้น|เส้นใหญ่|เส้นเล็ก|สปาเก็ตตี้|สปาเกตตี|พาสต้า|มักกะโรนี|ราเมง|ราเมน|อุด้ง|เกี๊ยวน้ำ'],
  ['soup', 0, 'tom yum|tom kha|tom yam|tom kloang|tom saep|tom zap|tom khlong|gaeng som|gaeng keow wan|kaeng khiao wan|khao tom|khao tom pla|massaman|panang|phanaeng|shabu|hot pot|hotpot|suki|sukiyaki|jok|dal|wonton soup|shrimp wonton soup|ต้มยำ|ต้มข่า|ต้มจืด|ต้มแซ่บ|แกงเขียวหวาน|แกงส้ม|แกงจืด|แกงเผ็ด|แกงป่า|มัสมั่น|พะแนง|พะโล้|ชาบู|สุกี้|ข้าวต้ม|โจ๊ก'],
  ['soup', 1, 'curry|curries|soup|stew|gaeng|kaeng|congee|porridge|chowder|broth|goulash|chili con carne|แกง|ซุป|ต้ม|น้ำซุป'],
  ['wok', 0, 'pad kra pao|pad krapao|pad kaprao|phat kaphrao|kra pao|krapao|kraprao|kaprao|pad kee mao|pad prik gaeng|pad prik|pad pak|pad gana|pad cha|kung pao|sweet and sour|ผัดกะเพรา|กะเพรา|กระเพรา|ผัดขี้เมา|ผัดพริกแกง|ผัดพริก|ผัดผัก|ผัดฉ่า|ผัดเปรี้ยวหวาน'],
  ['wok', 1, 'stir fried|stir fry|stirfry|stir fries|basil pork|basil chicken|holy basil|teppanyaki|ผัด'],
  ['grill', 0, 'moo ping|mu ping|kor moo yang|kai yang|gai yang|moo yang|mu yang|crying tiger|หมูปิ้ง|หมูย่าง|คอหมูย่าง|ไก่ย่าง|เนื้อย่าง|เสือร้องไห้|หมูกระทะ|ปิ้งย่าง|ไก่ปิ้ง'],
  ['grill', 1, 'satay|sate|skewer|kebab|kebap|shashlik|yakitori|yakiniku|barbecue|bbq|grilled pork|grilled beef|korean bbq|สะเต๊ะ|บาร์บีคิว'],
  ['grill', 2, 'ปิ้ง|ย่าง'],
  ['chicken', 1, 'fried chicken|chicken wing|drumstick|nuggets|chicken nuggets|karaage|orange chicken|chicken tenders|ไก่ทอด|ปีกไก่|น่องไก่|นักเก็ต'],
  ['chicken', 2, 'chicken|turkey|duck|wings|gai|kai|ped|ไก่|เป็ด'],
  ['meat', 1, 'steak|pork chop|meatloaf|pork belly|schnitzel|turkey bacon|tonkatsu|สเต็ก|หมูกรอบ|หมูทอด|หมูแดดเดียว'],
  ['meat', 2, 'beef|pork|lamb|mutton|veal|bacon|ham|sausage|bratwurst|salami|pepperoni|chorizo|ribs|rib|meat|meatball|liver|brisket|sirloin|ribeye|moo|neua|sai krok|sai ua|naem|jerky|หมู|เนื้อ|ไส้กรอก|ไส้อั่ว|แหนม|เบคอน|แฮม|ลูกชิ้น|ตับ|กุนเชียง|แคบหมู'],
  ['fish', 0, 'fish and chips|fish cake|tod mun|sushi|sashimi|nigiri|poke|poke bowl|ซูชิ|ซาชิมิ|ทอดมัน|ห่อหมก'],
  ['fish', 1, 'canned tuna|tuna steak|canned salmon|ปลาย่าง|ปลาปิ้ง'],
  ['fish', 2, 'fish|salmon|tuna|cod|mackerel|sardine|tilapia|snapper|trevally|catfish|sea bass|seabass|anchovy|anchovies|trout|halibut|grouper|pomfret|gourami|pollock|pla|ปลา|แซลมอน|ทูน่า'],
  ['shrimp', 0, 'tempura|hoi tod|กุ้งย่าง|หอยย่าง|เทมปุระ|กุ้งเผา|ปูผัดผงกะหรี่'],
  ['shrimp', 2, 'shrimp|prawn|calamari|crab|lobster|squid|octopus|clam|mussel|oyster|scallop|seafood|goong|kung|pu|pla muek|กุ้ง|ปู|หมึก|ปลาหมึก|หอย|ทะเล|ซีฟู้ด'],
  ['egg', 1, 'omelette|omelet|frittata|quiche|kai jeow|khai jiao|khai dao|kai dao|kai palo|scrambled egg|fried egg|boiled egg|egg benedict|eggs benedict|egg white|duck egg|century egg|salted egg|ไข่เค็ม|ไข่เจียว|ไข่ดาว|ไข่ต้ม|ไข่ลวก|ไข่คน|ไข่ตุ๋น|ไข่กระทะ'],
  ['egg', 2, 'egg|khai|ไข่'],
  ['greens', 0, 'water chestnut|som tam|som tum|papaya salad|larb|laab|lap|nam tok|green salad|kimchi|ส้มตำ|ตำไทย|ตำปูปลาร้า|ลาบ|น้ำตก|สลัดผัก|กิมจิ'],
  ['greens', 1, 'salad|slaw|coleslaw|yam|yum|สลัด|ยำ'],
  ['greens', 3, 'vegetable|veggies|veg|greens|broccoli|spinach|lettuce|cabbage|kale|rocket|cucumber|carrot|tomato|tomatoes|cauliflower|morning glory|asparagus|mushroom|eggplant|zucchini|pepper|celery|onion|shallot|pumpkin|squash|potato|potatoes|sweet potato|taro|corn|sweetcorn|peas|beans|soybeans|falafel|lentils|chickpeas|bok choy|brussels sprouts|bean sprouts|okra|leek|artichoke|cassava|pickles|sauerkraut|olives|garlic|ginger|hummus|tofu|tempeh|edamame|bamboo shoots|seaweed|beetroot|radish|ผัก|ผักบุ้ง|คะน้า|บรอกโคลี|แตงกวา|แครอท|มะเขือ|เห็ด|ฟักทอง|มันฝรั่ง|มันหวาน|มันม่วง|ข้าวโพด|เต้าหู้|ถั่วฝักยาว|ถั่วงอก|สาหร่าย'],
  ['fruit', 1, 'fruit|fruit cocktail|fruit salad|acai|acai bowl|smoothie bowl|ผลไม้|ผลไม้รวม'],
  ['fruit', 2, 'apple|banana|mango|orange|papaya|pineapple|watermelon|melon|cantaloupe|grape|berries|berry|strawberry|strawberries|blueberry|blueberries|raspberry|raspberries|blackberries|cranberries|mulberries|nectarine|persimmon|starfruit|soursop|prune|kiwi|guava|durian|avocado|pear|peach|plum|longan|lychee|rambutan|mangosteen|jackfruit|dragon fruit|pomelo|grapefruit|mandarin|tangerine|lemon|lime|date|fig|cherry|cherries|pomegranate|apricot|raisin|raisins|sapodilla|coconut|rose apple|กล้วย|มะม่วง|แอปเปิ้ล|แอปเปิล|ส้ม|แตงโม|สับปะรด|มะละกอ|ฝรั่ง|ทุเรียน|มังคุด|ลำไย|ลิ้นจี่|เงาะ|องุ่น|สตรอว์เบอร์รี|สตรอเบอร์รี่|อะโวคาโด|แก้วมังกร|ส้มโอ|ชมพู่|มะพร้าว'],
  ['bread', 0, 'banh mi|club sandwich|grilled cheese|pa thong ko|patongko|dim sum|salapao|garlic bread|french toast|peanut butter and jelly sandwich|ปาท่องโก๋|ซาลาเปา|ติ่มซำ|ขนมจีบ|ขนมปังปิ้ง'],
  ['bread', 1, 'bread|toast|bun|sandwich|bagel|baguette|croissant|wrap|burrito|taco|quesadilla|tortilla|pita|naan|roti|paratha|dinner roll|murtabak|bao|brioche|focaccia|sourdough|english muffin|pancake|waffle|crepe|dumpling|gyoza|siu mai|shumai|wonton|spring roll|ขนมปัง|แซนด์วิช|แซนวิช|ครัวซองต์|ครัวซอง|โรตี|เบอร์ริโต|แพนเค้ก|วาฟเฟิล|เกี๊ยว|เกี๊ยวซ่า|ปอเปี๊ยะ|โตเกียว'],
  ['burger', 0, 'big mac|mcmuffin|egg mcmuffin|mcchicken|whopper|hot dog|hotdog|corn dog|ฮอทดอก|ฮอตดอก'],
  ['burger', 1, 'burger|hamburger|cheeseburger|เบอร์เกอร์|แฮมเบอร์เกอร์'],
  ['pizza', 1, 'pizza|calzone|พิซซ่า'],
  ['cake', 0, 'khao tom mat|tako haew|kalamae|sa rim|tong muan|med khanun|kra ya sart|tao huay|tao suan|coffee cake|carrot cake|cheesecake|rice cake|banana bread|banana cake|apple pie|mooncake|moon cake|mango sticky rice|khao niao mamuang|thong yod|thong yip|foi thong|luk chup|sangkaya|bua loi|lod chong|ruam mit|tub tim krob|บราวนี่|ข้าวเหนียวมะม่วง|ชีสเค้ก|ขนมไหว้พระจันทร์|ทองหยอด|ทองหยิบ|ฝอยทอง|บัวลอย|ลอดช่อง|ทับทิมกรอบ|ปังเย็น|สังขยา'],
  ['cake', 1, 'cake|cupcake|muffin|brownie|pudding|dessert|pie|tart|eclair|tiramisu|donut|doughnut|cinnamon roll|danish|pastry|pastries|jelly|custard|mochi|macaron|panna cotta|khanom|kanom|เค้ก|คัพเค้ก|มัฟฟิน|พุดดิ้ง|โดนัท|พาย|ทาร์ต|เยลลี่|วุ้น|โมจิ|ขนมหวาน|ของหวาน|ขนมไทย|ขนมครก|ขนมถ้วย|ขนมชั้น'],
  ['cookie', 1, 'cookie|sandwich cookie|oatmeal cookie|biscuit|oreo|shortbread|digestive|wafer|graham|คุกกี้|บิสกิต|เวเฟอร์'],
  ['candy', 1, 'candy|candies|chocolate bar|snickers|kitkat|kit kat|m&ms|m ms|mars bar|twix|gummy|gummies|gummy bear|lollipop|marshmallow|protein bar|granola bar|energy bar|cereal bar|caramel|toffee|nutella|ลูกอม|เยลลี่หมี|โปรตีนบาร์'],
  ['candy', 2, 'chocolate|honey|jam|syrup|sugar|ช็อกโกแลต|ช็อคโกแลต|น้ำผึ้ง|แยม'],
  ['icecream', 1, 'ice cream|icecream|gelato|sorbet|sundae|frozen yogurt|popsicle|bingsu|shaved ice|mcflurry|ไอศกรีม|ไอติม|บิงซู|น้ำแข็งไส'],
  ['snack', 0, 'khao griap|khao tan|tortilla chips'],
  ['snack', 1, 'chips|hash browns|crisps|potato chip|corn chip|cracker|rice cracker|popcorn|pretzel|nachos|fries|french fries|onion rings|pork rinds|snack|lays|doritos|pringles|cheetos|mozzarella sticks|seaweed snack|tao kae noi|trail mix|ขนม|ขนมกรุบกรอบ|มันฝรั่งทอด|เฟรนช์ฟรายส์|เฟรนช์ฟราย|ป๊อปคอร์น|ข้าวเกรียบ|เลย์|ข้าวตัง'],
  ['nuts', 1, 'peanut butter|almond butter|tahini|เนยถั่ว'],
  ['nuts', 2, 'nuts|nut|peanut|almond|cashew|walnut|pistachio|hazelnut|pecan|macadamia|sunflower seeds|pumpkin seeds|chia|chia seeds|seeds|ถั่ว|อัลมอนด์|เม็ดมะม่วงหิมพานต์|วอลนัท|พิสตาชิโอ|เมล็ดเจีย'],
  ['coffee', 1, 'coffee|latte|cappuccino|espresso|americano|mocha|macchiato|flat white|cold brew|cortado|frappe|frappuccino|oliang|กาแฟ|ลาเต้|คาปูชิโน่|เอสเพรสโซ่|เอสเปรสโซ่|อเมริกาโน่|มอคค่า|โอเลี้ยง|เอสเย็น'],
  ['tea', 0, 'milk tea|bubble tea|boba|thai tea|cha yen|cha nom|pearl milk tea|matcha latte|green tea latte|ชานมไข่มุก|ชานม|ชาไข่มุก|ชาไทย|ชาเย็น|ชาเขียว|ชามะนาว|ชาดำเย็น|ไข่มุก'],
  ['tea', 1, 'tea|matcha|chai|kombucha|มัทฉะ|ชา'],
  ['drink', 0, 'ginger ale|root beer|น้ำขิง'],
  ['drink', 1, 'juice|soda|cola|coke|pepsi|sprite|fanta|soft drink|energy drink|red bull|m 150|gatorade|pocari|pocari sweat|sponsor|isotonic|sports drink|lemonade|smoothie|slush|slushie|coconut water|sparkling water|cordial|cocoa|hot chocolate|ovaltine|milo|milkshake|drink|น้ำผลไม้|น้ำส้ม|น้ำมะพร้าว|น้ำอัดลม|น้ำเปล่า|น้ำแดง|น้ำมะนาว|น้ำอ้อย|โค้ก|เป๊ปซี่|สไปรท์|สมูทตี้|น้ำปั่น|เกลือแร่|โพคารี|โกโก้|โอวัลติน|ไมโล|กระทิงแดง|เครื่องดื่ม'],
  ['drink', 2, 'water'],
  ['beer', 1, 'beer|lager|ale|cider|wine|sake|soju|whisky|whiskey|vodka|rum|gin|spirits|tequila|champagne|prosecco|cocktail|margarita|mojito|pina colada|singha|chang beer|leo beer|heineken|เบียร์|ไวน์|เหล้า|โซจู|วิสกี้|ค็อกเทล'],
  ['milk', 1, 'yogurt|yoghurt|yakult|greek yogurt|skyr|kefir|lassi|โยเกิร์ต|ยาคูลท์|นมเปรี้ยว|น้ำเต้าหู้|ดัชมิลล์|ไวตามิ้ลค์'],
  ['milk', 2, 'milk|soy milk|oat milk|almond milk|rice milk|coconut milk|coconut cream|chocolate milk|condensed milk|นมสด|นมถั่วเหลือง|นมอัลมอนด์|นมช็อกโกแลต|cheese|cheddar|brie|mozzarella|ricotta|parmesan|feta|cream|butter|นม|ชีส|เนย'],
  ['shake', 1, 'protein shake|mass gainer|protein drink|pre workout|โปรตีนเชค'],
  ['shake', 2, 'whey|whey protein|protein powder|casein|creatine|plant protein|เวย์|เวย์โปรตีน|ครีเอทีน'],
  ['food', 2, 'sauce|oil|flour|ketchup|mayonnaise|dressing|vinegar|paste|gravy|seasoning|yeast|น้ำมัน|น้ำปลา|ซอส|น้ำจิ้ม|เครื่องปรุง'],
];
const THAI = /[฀-๿]/;
let words: { kind: FoodKind; tier: number; word: string; thai: boolean }[] | null = null;
const heard = new Map<string, { kind: FoodKind; tier: number } | null>();

/** The best word in one name: what it says the food is, and how surely. */
function hear(name: string) {
  let best = heard.get(name);
  if (best !== undefined) return best;
  words ??= SAYS.flatMap(([kind, tier, list]) => list.split('|').map((word) => ({ kind, tier, word, thai: THAI.test(word) }))).sort((a, b) => a.tier - b.tier || b.word.length - a.word.length);
  const text = ` ${name.toLowerCase().replace(/[^a-z0-9&฀-๿]+/g, ' ').trim()} `;
  const w = words.find(({ word, thai }) => (thai ? text.includes(word) : [' ', 's ', 'es '].some((end) => text.includes(` ${word}${end}`))));
  best = w ? { kind: w.kind, tier: w.tier } : null;
  if (heard.size > 2000) heard.clear();
  heard.set(name, best);
  return best;
}
/** What one food, or a dish, is from its name. */
export const kindOfName = (name: string): FoodKind => hear(name)?.kind ?? 'food';

/** What a meal is: the dish its title names; else the first of its foods, largest first, that is most of it; else any that is known. */
export function kindOf(items: Pick<MealItem, 'name' | 'kcal' | 'supplementId'>[], title = ''): FoodKind {
  if (items[0]?.supplementId) return 'shake';
  const said = hear(title), all = items.reduce((n, i) => n + i.kcal, 0);
  if (said?.tier === 0) return said.kind;
  const foods = [...items].sort((a, b) => b.kcal - a.kcal).flatMap((i) => { const h = hear(i.name); return h && h.kind !== 'food' ? [{ ...h, share: all ? i.kcal / all : 1 }] : []; });
  return (foods.find((f) => f.tier < 2 && f.share >= 0.3) ?? said ?? foods[0])?.kind ?? 'food';
}
