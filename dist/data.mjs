export const ELEMENTS=[
 {id:'ember',name:'Огонь',icon:'✹',color:'#ff6a50',weak:'tide'},
 {id:'tide',name:'Вода',icon:'◈',color:'#46caff',weak:'volt'},
 {id:'volt',name:'Молния',icon:'ϟ',color:'#f9dd54',weak:'terra'},
 {id:'terra',name:'Земля',icon:'⬟',color:'#bb9d69',weak:'wind'},
 {id:'wind',name:'Ветер',icon:'✣',color:'#80ebaa',weak:'ember'},
 {id:'lumen',name:'Свет',icon:'✦',color:'#f7e6ac',weak:'shade'},
 {id:'shade',name:'Тень',icon:'☾',color:'#c18bff',weak:'lumen'}
];
export const RARITIES=[{name:'Обычный',color:'#9baac0'},{name:'Редкий',color:'#55c8e9'},{name:'Эпический',color:'#b891ff'},{name:'Легендарный',color:'#f8c56d'}];
export const ROLES={assault:'Штурмовик',tank:'Защитник',support:'Поддержка',control:'Контроль'};
const rows=[
['Искра','fox','ember','assault',0,'Лисий выпад','Огненный след','Пламенный танец'],
['Брум','bear','terra','tank',0,'Каменный таран','Медвежья стойка','Землетрясение'],
['Нери','rabbit','tide','support',0,'Водный импульс','Лечебный родник','Прилив жизни'],
['Зик','cat','volt','control',0,'Разряд когтей','Статический капкан','Грозовой прыжок'],
['Ветрик','bird','wind','assault',0,'Режущие перья','Вихрь крыльев','Штормовой полёт'],
['Блик','deer','lumen','support',0,'Светлый рог','Солнечный дар','Сияние рощи'],
['Туман','wolf','shade','control',0,'Теневой клык','Ночная завеса','Безлунная охота'],
['Мох','turtle','terra','tank',0,'Панцирный удар','Корневой щит','Хребет мира'],
['Рокки','dog','ember','tank',0,'Горячий рывок','Стена пепла','Магматический вал'],
['Буль','frog','tide','control',0,'Пузырь','Водяная ловушка','Болотный поток'],
['Флинт','raccoon','volt','assault',0,'Искромёт','Двойная вспышка','Перегрузка'],
['Люма','mouse','lumen','support',0,'Лучик','Звёздная пыль','Лунный источник'],
['Сильф','squirrel','wind','control',0,'Лесной толчок','Ветреная петля','Спираль ветра'],
['Шейд','bat','shade','assault',0,'Ночной писк','Эхо бездны','Теневое затмение'],
['Вулкано','dragon','ember','assault',1,'Дыхание углей','Огненная волна','Сердце вулкана'],
['Корал','axolotl','tide','support',1,'Капля жизни','Рифовая связь','Океанская колыбель'],
['Торн','hedgehog','terra','tank',1,'Колючий шар','Пояс шипов','Каменный ёж'],
['Нимб','owl','wind','control',1,'Удар совы','Порыв тишины','Небесный глаз'],
['Пульс','lynx','volt','assault',1,'Электрокогти','Скачок напряжения','Громовая ось'],
['Нокта','panther','shade','assault',1,'Тихий коготь','Тень хищника','Затмение луны'],
['Солар','lion','lumen','tank',1,'Солнечный рык','Световая броня','Львиный рассвет'],
['Пип','penguin','tide','tank',1,'Ледяной таран','Морозная корка','Полярная глыба'],
['Базз','bee','volt','control',1,'Электрожало','Магнитный рой','Пчелиный гром'],
['Айви','redpanda','wind','support',1,'Бамбуковый вихрь','Дыхание леса','Вечнозелёный круг'],
['Шлак','boar','ember','tank',1,'Жаркий клык','Пламенная кожа','Раскалённый обвал'],
['Обсиди','goat','shade','control',1,'Ночной рог','Печать темноты','Чёрный камень'],
['Кварц','rhino','terra','assault',1,'Кварцевый рог','Кристальный раскол','Таран горы'],
['Пико','hamster','lumen','support',1,'Световой толчок','Тёплый круг','Хранилище света'],
['Аурел','griffin','lumen','assault',2,'Пернатый клинок','Копьё лучей','Золотой рассвет'],
['Кракен','octopus','tide','control',2,'Хлыст волны','Чернильная воронка','Дно океана'],
['Бореас','wolf','wind','assault',2,'Воздушный клык','Ледяной шквал','Северный вихрь'],
['Магма','dragon','terra','tank',2,'Каменное дыхание','Базальтовый купол','Вечная гора'],
['Электра','fox','volt','control',2,'Ионный рывок','Цепной разряд','Плазменный шторм'],
['Сумрак','raven','shade','control',2,'Крыло мрака','Печать ворона','Тёмный хор'],
['Руби','tiger','ember','assault',2,'Укус жара','Красная дуга','Тигриное пламя'],
['Мира','unicorn','lumen','support',2,'Призматический луч','Целебный свет','Небесная корона'],
['Фьорд','seal','tide','tank',2,'Морской удар','Панцирь льда','Глубинный шторм'],
['Гром','gorilla','volt','tank',2,'Грозовой кулак','Ионный барьер','Громовой купол'],
['Песчаник','fennec','terra','control',2,'Песчаный клинок','Пыльная буря','Дюны забвения'],
['Эш','phoenix','ember','support',2,'Угольное перо','Пепельная искра','Возрождение'],
['Веспер','moth','shade','support',2,'Тёмная пыльца','Лунная ткань','Шёлк ночи'],
['Аврора','deer','wind','support',2,'Рог бури','Нежный бриз','Северное сияние'],
['Феникс','phoenix','ember','assault',3,'Золотое перо','Плазменная комета','Вечный огонь'],
['Нептун','dragon','tide','control',3,'Удар глубин','Цунами','Океан без края'],
['Гелиос','lion','lumen','tank',3,'Королевский рык','Щит солнца','Солнечный трон'],
['Райдзен','tiger','volt','assault',3,'Клык грозы','Небесная молния','Божественный разряд'],
['Титан','rhino','terra','tank',3,'Первобытный удар','Континентальный щит','Раскол континента'],
['Морри','raven','shade','control',3,'Клюв затмения','Пустотная клетка','Корона бездны'],
['Анемо','griffin','wind','assault',3,'Небесный рез','Торнадо','Глаз урагана'],
['Селеста','unicorn','lumen','support',3,'Звёздный луч','Галактический дар','Космическое сияние'],
['Нокс','panther','shade','assault',3,'Коготь пустоты','Призрачный прыжок','Бездна'],
['Левиа','axolotl','tide','support',3,'Океанский луч','Глубинный дар','Живая вода'],
['Кайро','goat','terra','control',3,'Разлом рога','Песочный час','Каменная вечность'],
['Сторм','owl','volt','control',3,'Перья молний','Вольтова сеть','Небо грозы'],
['Кицунэ','fox','wind','support',3,'Духовный вихрь','Девять потоков','Танец духов'],
['Инферно','boar','ember','tank',3,'Вулканический клык','Лавовый покров','Последнее извержение']
];
const speciesColors={fox:'#ec934e',bear:'#8d624d',rabbit:'#e3c9b9',cat:'#677caa',bird:'#b9c9b3',deer:'#aa7355',wolf:'#899bb9',turtle:'#67b485',dog:'#c2a277',frog:'#69b98f',raccoon:'#737a8a',mouse:'#c4b8cb',squirrel:'#ca8755',bat:'#917fae',dragon:'#a3a8b8',axolotl:'#f6a8b8',hedgehog:'#907c73',owl:'#ba9a77',lynx:'#b89b70',panther:'#56466e',lion:'#d2a35e',penguin:'#546b94',bee:'#dec16b',redpanda:'#d68560',boar:'#aa7a69',goat:'#b8b2ac',rhino:'#8c99ac',hamster:'#dbad78',griffin:'#d5b078',octopus:'#d985ac',raven:'#565975',tiger:'#e3a65b',unicorn:'#e6d8fa',seal:'#9eb7d0',gorilla:'#676c80',fennec:'#e5ca9e',phoenix:'#ef8758',moth:'#bd9acb'};
export function baseStats(id,role,rarity){
 const hp=Math.round((role==='tank'?140:role==='support'?106:112)*(1+rarity*.13)+(id%5)*3);
 const atk=Math.round((role==='assault'?28:role==='control'?24:role==='tank'?21:20)*(1+rarity*.10)+id%4);
 return {hp,atk};
}
const catalog=rows.map((r,id)=>{
 const [name,species,element,role,rarity,basic,active,ultimate]=r,e=ELEMENTS.find(e=>e.id===element);
 const type={assault:'damage',tank:'shield',support:'heal',control:'stun'}[role];
 const variant=id%3;
 const sig=[
 {label:'Поджог',effect:'burn',desc:'Поджигает цель на 2 хода.'},
 {label:'Очищение',effect:'cleanse',desc:'Снимает отрицательные эффекты с союзника.'},
 {label:'Заряд',effect:'charge',desc:'Восстанавливает 14 энергии.'},
 {label:'Оплот',effect:'ward',desc:'Даёт дополнительный щит себе.'},
 {label:'Ускорение',effect:'haste',desc:'Повышает скорость на 2 следующих раунда.'},
 {label:'Исцеление',effect:'lumen',desc:'Лечит самого раненого союзника.'},
 {label:'Кража энергии',effect:'steal',desc:'Отнимает до 12 энергии у врага.'}
 ][ELEMENTS.findIndex(x=>x.id===element)];
 const {hp,atk}=baseStats(id,role,rarity);
 const speed=(role==='control'?15:role==='assault'?14:role==='support'?12:10)+id%5;
 return {id,name,species,element,role,rarity,e,hp,atk,speed,sig,base:speciesColors[species],variant,skills:[
 {name:basic,cost:0,unlock:1,type:'damage',power:1,desc:'Одиночный удар. Восстанавливает 18 энергии.'},
 {name:active,cost:28,unlock:1,type, power:(role==='assault'?1.65:role==='support'?1.8:role==='tank'?1.35:1.15)+(id%4)*.06,effect:sig.effect,desc:{damage:'Мощный удар стихией.',shield:'Урон цели и щит всему отряду.',heal:'Лечит выбранного союзника.',stun:'Урон и оглушение на один ход.'}[type]+' '+sig.desc},
 {name:['Пробуждение','Резонанс','Дикий ритм'][variant]+' '+({ember:'огня',tide:'воды',terra:'земли',volt:'молнии',lumen:'света',shade:'тени',wind:'ветра'})[e.id],cost:44,unlock:3,type:variant===0?'aoe':variant===1?'drain':'teamheal',power:1.14,desc:['Удар по всем врагам.','Урон и восстановление своего здоровья.','Восстанавливает HP всему отряду.'][variant]},
 {name:ultimate,cost:72,unlock:6,type:role==='support'?'teamheal':'aoe',power:role==='support'?2.4:2.05,desc:'Ультимативная способность стихии. Воздействует на весь отряд.'}
 ]};
});
// IDs are persistent save and art keys. Never use a roster position as an ID.
export const LAUNCH_IDS=Object.freeze([0, 1, 2, 3, 4, 5, 6, 7, 14, 17, 20, 22, 28, 33, 36, 40, 45, 51, 54, 55]);
export const ROSTER=Object.freeze(LAUNCH_IDS.map(id=>catalog[id]));
const byId=new Map(ROSTER.map(b=>[b.id,b]));
export const knownBeastId=id=>(typeof id==='number'||typeof id==='string')&&Object.hasOwn(catalog,id)&&id!=='length';
export const getBeast=id=>knownBeastId(id)?byId.get(Number(id)):undefined;
export const savedRole=id=>knownBeastId(id)?catalog[id].role:undefined;
export const ARENAS=[
 ['Двор сакуры','Святилище луны','Ветер', '#2fc7db'],['Сад отражений','Стеклянная роща','Земля','#6bf0aa'],['Пепельный храм','Красная цитадель','Огонь','#ff6b46'],['Полярный купол','Ледяные руины','Вода','#80b9ff'],['Солнечный пик','Золотые воротá','Свет','#ffc877'],['Лунная бездна','Тёмный разлом','Тень','#af83ff']
];
export const QUESTS=[
 {id:'play',name:'Первые шаги',desc:'Сыграй 3 боя',target:3,reward:{gold:300,xp:50}},
 {id:'wins',name:'Победный ритм',desc:'Одержи 2 победы',target:2,reward:{gold:450,gems:20,xp:75}},
 {id:'upgrade',name:'Тренировка',desc:'Улучши зверька 2 раза',target:2,reward:{gold:350,xp:55}},
 {id:'chest',name:'Сокровища',desc:'Открой 1 капсулу',target:1,reward:{gold:200,gems:10,xp:45}}
];
