// Artwork ID -> [stable key, x%, y%, English title, Ukrainian title, English observation, Ukrainian observation].
// The first entry uses the room's existing observation. Map addresses can change independently.
LM.romeObjects = {
  magistrate:[],
  archive:[
    ['case',82,43],
    ['order',40,62,'Seal impression','Відбиток печатки','A curl of red wax clings to the fold. There is a grain of incense in it, still fragrant.','До згину прилипла стружка червоного воску. У воску застрягла пахуча крупинка ладану.'],
    ['daybook',65,63,'Empty binding','Порожня палітурка','Only the cover is left. Two neat holes show where the clerk cut the closing sheets free.','Лишилася тільки обкладинка. Дві акуратні дірочки там, де писар вирізав аркуші закриття.'],
    ['copies',32,25,'Receipt bundle','В’язка розписок','The grain receipts are tied with blue cord. One loop hangs loose, just wide enough for a missing slip.','Розписки за зерно перев’язано синім шнуром. Одна петля провисла, наче з неї висмикнули аркуш.'],
  ],
  warehouse:[
    ['slips',30,74],
    ['scale',23,61,'Balance','Терези','The beam bears three ears of wheat above Cassian’s name.','На коромислі три колоски над іменем Кассія.'],
    ['packing',80,76,'Packing boards','Пакувальні дощечки','A porter’s folded note is hidden beneath a loose board.','Під хиткою дощечкою захована записка носія.'],
    ['bundles',79,20,'Dispatch desk','Відправлення','The reply slips have a space for a consignment mark, but none for an address.','На бланках відповідей є місце для знака партії, але немає поля для адреси.']
  ],
  garden:[
    ['tablet',60,80],
    ['pot',22,81,'Water jar','Глек','Two cups stand behind the jar. One still smells of spiced wine.','За глеком стоять два кухлі. Один досі пахне пряним вином.'],
    ['bench',74,42,'Stone bench','Кам’яна лава','The edge of a wax impression survives under the seat. Only one corner of the mark remains.','Під сидінням зберігся шматочок воску з одним кутиком відбитка.'],
    ['pool',54,57,'Pool','Басейн','A copper coin lies under the ripples. Its portrait looks different with every wave.','Під брижами лежить мідна монета. З кожною хвилею портрет змінюється.']
  ],
  residence:[
    ['wrapper',34,79],
    ['chest',19,57,'Chest','Скриня','A pale rectangle in the dust is just wide enough for a bound volume.','У пилюці видно світлий прямокутник завширшки з оправлену книгу.'],
    ['fees',68,63,'Accounts','Рахунки','Beside a list of payments someone wrote “Balance due on release.”','Поряд із переліком платежів хтось написав «Решта суми при видачі».'],
    ['lamp',80,55,'Letter by the lamp','Лист біля лампи','A letter signed by Marcellus lies beneath the lamp.','Під лампою лежить лист із підписом Марцелла.']
  ],
  tavern:[
    ['message',79,57],
    ['amphora',86,29,'Wine jars','Амфори','A chalk mark over each jar records how many cups the innkeeper still owes.','Крейдяні позначки над амфорами показують, скільки кухлів ще винен корчмар.'],
    ['bread',28,68,'Loaves','Хлібини','A crust is tucked into a napkin. The rest of the meal has gone cold.','У серветку загорнута скоринка. Решта вечері вже охолола.'],
    ['mural',35,23,'Vine mural','Виноградна лоза','A guest has scratched an extra bunch of grapes into the plaster. It hangs upside down.','Хтось видряпав на тиньку ще одне гроно винограду. Воно висить догори дриґом.']
  ],
  'visit-A1':[
    ['chalk',22,33],
    ['jug',36,63,'Water jug','Глек','A ring of lime just below the neck marks how full the jug usually is.','Обідок вапна під шийкою показує, скільки води зазвичай наливають у глек.'],
    ['oven',85,31,'Bread oven','Піч','The loaves have little thumbprints. Each family marks its own dough before sharing the oven.','На хлібинах сліди пальців. Кожна сім’я позначає своє тісто перед випіканням у спільній печі.'],
    ['table',70,75,'Supper table','Обідній столик','The smallest loaf has a little hollow where a child has pinched out the soft middle.','У найменшій хлібині ямка. Хтось малий вищипав м’якуш.']
  ],
  'visit-B1':[
    ['tracks',65,83],
    ['bridge',30,39,'Footbridge','Місток','A damp trail ends on one bank and begins again beyond the bridge. The stone in between dries in the sun.','Вологий слід обривається на березі й знову з’являється за містком. Посередині камінь висушило сонце.'],
    ['spring',11,43,'Spring','Джерело','A fig leaf turns in the same little eddy beneath the spout.','Під струменем у маленькому вирі крутиться листок інжиру.'],
    ['urn',66,22,'Stone urn','Кам’яна урна','A few purple petals have collected in the water at the bottom.','На дні у воді плаває кілька фіолетових пелюсток.']
  ],
  'visit-C1':[
    ['wax',71,49,'Charred receipts','Обгорілі розписки','The keeper rescued a bundle of carriers’ receipts from the brazier. A length of burnt red cord still holds the scraps together.','Доглядач витяг із жаровні в’язку розписок носіїв. Клаптики досі тримаються на обгорілій червоній мотузці.'],
    ['shield',57,31,'Shield','Щит','The lower edge shines where generations of visitors have touched it.','Нижній край блищить від дотиків багатьох поколінь відвідувачів.'],
    ['brazier',21,61,'Offering lamp','Жертовна лампа','The same sweet resin clings to the lamp and the keeper’s sleeves.','На лампі й рукавах доглядача той самий солодкий запах смоли.'],
    ['stars',35,20,'Painted stars','Мальовані зорі','One gold star is a little crooked. An older outline shows through the blue paint.','Одна золота зірка трохи крива. Крізь синю фарбу проступає її старий контур.']
  ],
  'visit-D1':[
    ['coin',50,61],
    ['weights',17,51,'Scale weights','Гирі','The smallest weight is stamped with a ship. So is the brass tray it belongs to.','На найменшій гирі викарбувано корабель. Такий самий є на її латунній таці.'],
    ['coffer',12,84,'Closing sheets','Аркуші закриття','A bundle tied to the coffer bears the Archive stamp. Rain has blurred the numbers on the last sheet. Three statements are pinned to it.','На в’язці аркушів біля скрині печатка архіву. На останньому аркуші дощ розмив номери. До нього прикріплено три свідчення.'],
    ['accounts',57,31,'Public accounts','Державні рахунки','Behind the bronze grille, the clerk keeps copies of disputed awards in order of filing.','За бронзовою решіткою писар зберігає копії оскаржених рішень за датою подання.']
  ],
  'visit-A2':[
    ['hinges',19,74],
    ['anvil',77,70,'Anvil','Ковадло','The iron under the hammer still glows orange. A few dark flakes have curled away from its edges.','Залізо під молотом досі жевріє. По краях відшарувалося кілька темних лусочок.'],
    ['tongs',89,34,'Iron tongs','Залізні кліщі','Each pair has a different grip. The smallest jaws could hold a single nail.','Кожні кліщі мають інший захват. Найменшими можна втримати навіть цвях.'],
    ['tub',20,57,'Quenching tub','Діжка для гартування','A film of soot floats on the water. A clean circle shows where the ladle rested.','На воді плаває тонкий шар сажі. Там, де лежав ківш, лишилося чисте коло.']
  ],
  'visit-B2':[
    ['wreath',85,60],
    ['flowers',73,33,'Cut flowers','Зрізані квіти','The stems are wrapped in a scrap of an old shopping list. The ink has run.','Стебла загорнуті в клаптик старого списку покупок. Чорнило розпливлося.'],
    ['basket',29,80,'Rush basket','Кошик','A small stack of wreaths is tied with one long grass stem. The top one is missing a leaf.','Вінки перев’язані однією довгою травинкою. У верхнього бракує листочка.'],
    ['awning',22,21,'Striped awning','Смугастий навіс','The stripes are still bright under the folds. The rest has faded in the afternoon sun.','У складках смуги досі яскраві. Решта тканини вицвіла на сонці.']
  ],
  'visit-A3':[
    ['figs',14,77],
    ['apples',14,58,'Red apples','Червоні яблука','The seller has turned every apple so its reddest side faces the street.','Продавець повернув кожне яблуко найрум’янішим боком до вулиці.'],
    ['scales',75,44,'Brass scales','Латунні терези','Both pans hang level. A tiny olive stone rolls around one pan whenever a cart rattles past.','Шальки врівноважені. Щоразу, коли повз гуркоче віз, по одній із них перекочується оливкова кісточка.'],
    ['fountain',87,72,'Street fountain','Вуличний фонтан','Someone has wedged a copper coin into a crack just below the spout.','Хтось затиснув мідну монету в щілині під самим носиком.']
  ],
  'visit-D3':[
    ['manifest',17,72],
    ['sack',80,76,'Empty grain sack','Порожній мішок для зерна','Two ink marks sit beside the seam. One gives the weight of the sack alone. The other gives its weight full of wheat.','Біля шва чорнилом зроблено дві позначки. Одна вказує вагу самого мішка, друга — мішка з пшеницею.'],
    ['seal',88,45,'Merchant’s seal','Купецька печатка','A profile in red wax hangs from the neck of the amphora. The same face looks up from a copper coin in my purse.','На шийці амфори висить червона воскова печатка з профілем. Те саме обличчя дивиться на мене з мідної монети в гаманці.'],
    ['rope',24,46,'Mooring rope','Швартовий канат','The rope is wet halfway up the post. A strand of green reed is still caught in the twist.','Канат мокрий до середини стовпа. Між волокнами застрягла зелена очеретина.']
  ],
  'visit-B4':[
    ['sandal',83,52],
    ['pool',39,65,'Pool tiles','Плитка басейну','A single white tile breaks the blue border. Someone repaired a crack here.','Серед синьої облямівки одна біла плитка. Тут полагодили тріщину.'],
    ['shelf',86,34,'Changing cubby','Ніша','A clay token rests inside. Its broken edge fits the half hanging from a string above it.','У ніші лежить глиняний жетон. Його злам точно прилягає до половинки на шнурку.'],
    ['spout',41,33,'Shell fountain','Фонтан із мушлею','A thin white ridge follows the old waterline, two fingers above the water today.','Тонка біла смуга позначає давній рівень води, на два пальці вище від теперішнього.']
  ],
  'visit-C4':[
    ['paint',32,87],
    ['wheel',82,34,'Cart wheel','Колесо воза','The new rim is blue on the outside. Its inner edge still shows yesterday’s yellow paint.','Зовні новий обід синій. Зсередини досі видно вчорашню жовту фарбу.'],
    ['fire',24,33,'Forge','Горно','A bent nail is cooling beside the coals. The head bears a tiny flower.','Біля вугілля остигає зігнутий цвях. На голівці крихітна квітка.'],
    ['bench',83,64,'Workbench','Верстак','The spokes are sorted by length. One has been carved into a whistle.','Спиці розкладені за довжиною. З однієї вирізали свисток.']
  ]
};
