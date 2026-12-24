// What a meal without a photo is drawn as, from its words alone.
import { expect, test } from 'vitest';
import { KINDS, kindOf, kindOfName, type FoodKind } from '$core/food-kind';
import { MARKS } from '$ui/food-marks';
import foods from '$core/tables/foods.json';
import * as t from '$words';

const SAY: Partial<Record<FoodKind, string[]>> = {
  rice: ['Oats, banana and whey', 'White rice', 'Khao man kai', 'Chicken rice', 'Egg fried rice', 'Nasi goreng', 'Granola', 'ข้าวมันไก่', 'ข้าวผัดปู', 'ข้าวขาหมู', 'ข้าวสวย'],
  noodles: ['Pad thai with shrimp', 'Khao soi with chicken', 'Rice noodle soup with beef balls', 'Spaghetti carbonara', 'Instant noodles', 'ก๋วยเตี๋ยว', 'ก๋วยเตี๋ยวเรือ', 'ผัดไทยกุ้งสด', 'บะหมี่หมูแดง', 'มาม่า'],
  soup: ['Green curry with chicken', 'Tom yum kung', 'Massaman curry', 'Rice porridge with pork', 'Tomato soup', 'แกงเขียวหวาน', 'ต้มยำกุ้ง', 'โจ๊กหมู'],
  wok: ['Pad kra pao pork with rice and fried egg', 'Beef and broccoli stir fry', 'Kung pao chicken', 'ผัดกะเพราหมูสับ', 'ผัดผักรวม'],
  grill: ['Moo ping', 'Pork satay', 'Korean BBQ', 'หมูปิ้ง', 'ไก่ย่าง'],
  chicken: ['Chicken with vegetables', 'Grilled chicken breast', 'Fried chicken', 'Chicken nuggets', 'Roast duck', 'ไก่ทอด'],
  meat: ['Ribeye steak', 'Pork belly', 'Bacon', 'หมูกรอบ', 'สเต็ก'],
  fish: ['Salmon', 'Sushi', 'Fish and chips', 'Canned tuna in water', 'ปลาทอด', 'แซลมอนย่างซีอิ๊ว'],
  shrimp: ['Garlic prawns', 'Steamed crab', 'Fried calamari', 'กุ้งเผา', 'ปลาหมึกย่าง'],
  egg: ['Two eggs', 'Scrambled eggs', 'Omelette', 'ไข่เจียว', 'ไข่ดาว'],
  greens: ['Som tam', 'Caesar salad', 'Broccoli', 'ส้มตำ', 'สลัดผัก', 'ผักบุ้ง'],
  fruit: ['Banana', 'Strawberries', 'Fruit salad', 'มะม่วง', 'กล้วยหอม'],
  bread: ['Kudsan bun with dried shredded pork', 'Chicken sandwich', 'Toast', 'Banh mi', 'ขนมปัง', 'ซาลาเปา', 'ปาท่องโก๋'],
  burger: ['Chicken burger', 'Cheeseburger', 'Hot dog', 'เบอร์เกอร์เนื้อ'],
  pizza: ['Pepperoni pizza', 'พิซซ่า'],
  cake: ['Chocolate cake', 'Mango sticky rice', 'Glazed doughnut', 'เค้ก', 'เค้กช็อกโกแลต', 'ข้าวเหนียวมะม่วง'],
  cookie: ['Chocolate chip cookie', 'Oreo', 'คุกกี้'],
  candy: ['Snickers', 'Dark chocolate', 'Protein bar', 'ช็อกโกแลต'],
  icecream: ['Vanilla ice cream', 'Bingsu', 'ไอศกรีม', 'ไอติมกะทิ'],
  snack: ['Potato chips', 'Rice cracker', 'Popcorn', 'French fries', 'ขนม'],
  nuts: ['Roasted almonds', 'Peanut butter', 'อัลมอนด์'],
  coffee: ['Iced latte', 'Americano', 'Oat milk latte', 'กาแฟ', 'กาแฟเย็น', 'ลาเต้'],
  tea: ['Thai milk tea', 'Matcha latte', 'Green tea', 'ชานมไข่มุก', 'ชาเย็น'],
  drink: ['Pocari', 'Pocari Sweat', 'Orange juice', 'Diet cola', 'น้ำส้ม', 'โค้ก'],
  beer: ['Light beer', 'Red wine', 'เบียร์'],
  milk: ['Whole milk', 'Oat milk', 'Greek yogurt', 'นมสด', 'โยเกิร์ต'],
  shake: ['Whey protein', 'Creatine', 'Ready to drink protein shake', 'เวย์โปรตีน'],
  food: ['', 'Lunch', 'Quick add', 'Olive oil', 'อาหารกลางวัน'],
};

test('real names, in English and Thai, each find their drawing', () => {
  const wrong = Object.entries(SAY).flatMap(([kind, names]) => names.filter((n) => kindOfName(n) !== kind).map((n) => `${n}: ${kindOfName(n)}, not ${kind}`));
  expect(wrong).toEqual([]);
});

test('nearly every food in the table has one, and every kind has a drawing and a word', () => {
  const none = foods.filter((f) => kindOfName(f.name) === 'food');
  expect(none.length / foods.length).toBeLessThan(0.07);
  expect(Object.keys(MARKS).sort()).toEqual([...KINDS].sort());
  expect(Object.keys(t.meal.marks).sort()).toEqual([...KINDS].sort());
});

test('a meal is the dish in its title, else what most of it is', () => {
  const item = (name: string, kcal: number, more = {}) => ({ name, kcal, ...more });
  expect(kindOf([item('White rice', 250), item('Minced pork', 300), item('Fried egg', 120)], 'Pad kra pao')).toBe('wok');
  expect(kindOf([item('Iced latte', 120), item('Croissant', 230)], 'Breakfast')).toBe('bread');
  expect(kindOf([item('Olive oil', 400), item('Salmon', 200)], 'Dinner')).toBe('fish');
  expect(kindOf([item('Mystery', 400)], 'Lunch')).toBe('food');
  expect(kindOf([item('Gold standard', 120, { supplementId: 'w' })], 'Gold standard')).toBe('shake');
  expect(kindOf([], '')).toBe('food');
});
