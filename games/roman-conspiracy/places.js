// Anchors in the 1254px atlas. Each tile spans 313.5 units.
// id, tile, label x/y, names, approach from the street into the doorway
LM.romeDoors = [
 ['magistrate','C2',797,375,'Magistrate’s Office','Магістрат',[[754,615],[754,550],[787,505],[787,450]]],
 ['archive','D2',1157,376,'Archive','Архів',[[1125,615],[1125,536],[1160,485],[1160,439]]],
 ['warehouse','C3',830,693,'Cassian’s Grain Stores','Зерносховище Кассія',[[801,929],[801,860]]],
 ['garden','A4',90,1016,'Garden Villa','Вілла із садом',[[153,1248],[153,1156],[118,1100],[105,1065]]],
 ['residence','D4',1169,1004,'Eastern Residence','Східна резиденція',[[1061,1248],[1061,1183]]],
 ['tavern','B3',540,704,'Tavern','Таверна',[[456,929],[456,875],[502,822],[526,773]]]
];
// Additional roof labels, grouped by block in reading order.
LM.romeRoofs = [
 '78 47 Tower|Вежа;213 46 Laurel House|Дім Лавра;99 96 Arcade|Аркада;253 117 East House|Східний дім;56 164 Well House|Дім біля криниці;86 223 Lodge|Флігель;213 208 Grocer|Бакалія;213 149 Hut|Хатина',
 '453 42 North Gardens|Північні сади;367 126 Lodge|Флігель;378 179 Gatehouse|Вартівня;536 119 Pavilion|Альтанка',
 '706 58 Temple|Храм;865 50 Theatre|Театр;793 77 Vestry|Ризниця;866 126 Spice Hall|Ринок прянощів;685 149 Bakery|Пекарня;700 234 Potter|Гончар;866 212 Oil Press|Олійня',
 '1017 67 Council Hall|Рада;1152 51 Treasury|Скарбниця;986 128 Guard|Варта;1206 112 Shrine|Святилище;1208 170 Lodge|Флігель;1005 223 Coach House|Каретня;1176 234 Cloth Hall|Суконний ряд',
 '76 381 Kilns|Печі;241 392 Blacksmith|Кузня;78 497 Workshop|Майстерня;227 536 Mason|Каменяр;265 489 Studio|Майстерня;87 581 Store|Комора',
 '371 393 Forum|Форум;492 352 Arch|Арка;574 384 Mint|Монетний двір;375 529 Shrine|Святилище;596 506 Draper|Ткач;570 580 Stall|Крамниця',
 '665 369 Lodge|Флігель;669 441 Portico|Портик;666 548 Scribes|Писарі;901 403 Guard|Варта;899 493 Notices|Оголошення;886 572 Notary|Нотаріус',
 '1011 346 Records|Реєстри;1005 425 Courts|Суди;1027 528 Library|Бібліотека;1195 522 Scrolls|Сувої;1220 396 Guard|Варта',
 '112 685 Market|Ринок;58 755 Chandlery|Свічки;264 664 Lodge|Флігель;262 760 Weavers|Ткачі;243 838 Fountain House|Дім біля фонтана',
 '372 712 Baths Inn|Заїзд;534 845 Guest House|Гостьовий дім;584 666 Annex|Прибудова',
 '685 706 Timber Shed|Дровітня;691 792 Scales|Ваги',
 '1040 898 Docks|Пристань;1182 677 River Temple|Річковий храм;1038 757 Fish Market|Рибний ряд;1019 847 Net Makers|Сіткарі;1222 754 Watch|Варта',
 '221 985 Pavilion|Альтанка;242 1062 East Wing|Східне крило;70 1140 West Wing|Західне крило;245 1156 Fruit Stall|Фрукти',
 '481 1031 Public Baths|Терми;370 1003 Steam Room|Парна;453 1117 Bath Hall|Лазня;586 1060 Furnace|Піч',
 '738 980 Stable|Стайня;865 985 Cartwright|Стельмах;680 1051 Lodge|Флігель;835 1070 Repair Yard|Майстерня;685 1130 Hay Store|Сінник;728 1200 Shed|Сарай;804 1155 Barn|Клуня',
 '1031 1019 Colonnade|Колонада;994 1080 Gatehouse|Вартівня;1193 1110 Pergola|Пергола'
];

// Roof anchor, doorway, resident and object observation. These never grant case evidence.
LM.romeVisits = [
  [241,392,244,463,'shopkeeper','Blacksmith','Коваль','Door hinges','Дверні завіси',
    'I put the hinges side by side. Two short cuts meet to form a single slanting line.',
    'Я поклав завіси поруч. Дві короткі насічки зійшлися в одну похилу лінію.'],
  [481,1031,454,1158,'street-attendant','Bath attendant','Служитель терм','A lone sandal','Самотня сандалія',
    'All three sandals are for left feet. The leather straps bear small tooth marks.',
    'Усі три сандалії на ліву ногу. На ремінцях дрібні сліди зубів.'],
  [112,685,161,793,'porter','Fruit seller','Продавець фруктів','Basket of figs','Кошик інжиру',
    'The figs at the bottom have split in the heat. A bee has found the sweetest one.',
    'Інжир на дні кошика потріскався від спеки. Бджола вже знайшла найсолодший плід.'],
  [453,42,451,274,'gardener','Pool keeper','Доглядач ставка','Wet stones','Мокре каміння',
    'Little webbed footprints cross the paving. They end beneath the laurel hedge.',
    'На бруківці видно сліди перетинчастих лап. Вони губляться під лавровим живоплотом.'],
  [1040,898,1040,898,'porter','Dockworker','Вантажник','Cargo manifest','Вантажна відомість',
    'The clerk crossed out the boat’s name and wrote another above it. The cargo and the date stayed the same.',
    'Писар закреслив назву судна й надписав іншу. Вантаж і дата лишилися ті самі.'],
  [56,164,85,266,'elderly-resident','Neighbour','Сусід','A chalk mark','Крейдяна риска',
    'Two sets of initials have been cut into the doorpost. The newest lines are in chalk.',
    'На одвірку вирізані дві пари ініціалів. Найновіші риски зроблено крейдою.']
];

LM.romeVisits.push(
  [706,58,720,115,'street-attendant','Temple keeper','Доглядач храму','Wax feathers','Воскові пера',
    'Three tiny tracks cross the wax beside an offering lamp.',
    'Біля жертовної лампи на воску видно три крихітні сліди.'],
  [1152,51,1147,112,'elderly-resident','Treasury clerk','Писар скарбниці','A smooth coin','Стерта монета',
    'The face is worn smooth, but a little ship is still visible on the reverse.',
    'Лицьовий бік стерся, але на звороті ще видно маленький корабель.'],
  [371,393,404,438,'shopkeeper','Flower seller','Продавець квітів','A laurel wreath','Лавровий вінок',
    'Four tiny leaves form a ring that would barely fit around a thumb.',
    'Чотири листочки сплетені в кільце завбільшки з великий палець.'],
  [865,985,807,1109,'porter','Wheelwright','Колісник','A line of paint','Смуга фарби',
    'A thin blue arc on the paving matches the rim of a freshly painted wheel.',
    'Синя дуга на бруківці збігається з ободом щойно пофарбованого колеса.']
);

// Scene IDs and source tile names stay stable for saves and interior artwork.
LM.romeLayout = (function(){
  // Office → Archive → Temple → Stores → Villa → Residence → Treasury.
  // Source tile → displayed square. The Forum occupies C3 and the smith D1.
  const positions={
    C2:'A1',A1:'C2',D2:'B3',B3:'D2',A4:'B4',B4:'A4',D4:'D3',D3:'D4',
    C3:'A2',A2:'D1',D1:'B2',B2:'C3'
  };
  const tiles=Object.fromEntries(Object.entries(positions).map(([id,square])=>[square,id]));
  const address=id=>positions[id]||id;
  const source=square=>tiles[square]||square;
  function shift(id,[x,y]) {
    const dest=address(id);
    return [x+(dest.charCodeAt(0)-id.charCodeAt(0))*313.5,y+(dest[1]-id[1])*313.5];
  }
  return {address,source,shift};
})();

LM.romeCaseActions = {
  magistrate:[['Aelius','Елій']],
  archive:[
    ['Julia','Юлія'],
    ['Empty case','Порожній футляр','A burnt scrap of papyrus is caught beneath the strap. Red wax has soaked into the leather.','Під ремінцем застряг обгорілий клаптик папірусу. У шкіру в’ївся червоний віск.']
  ],
  warehouse:[
    ['Cassian','Кассій'],
    ['Dispatch slips','Накладні','Four slips lie under a brass weight. Each lists the total weight and the weight of the empty crate.','Під бронзовою гирею чотири накладні. На кожній зазначено загальну вагу й вагу порожнього ящика.']
  ],
  garden:[
    ['Gardener','Садівник'],
    ['Forwarding tablet','Табличка','A note beside the open accounts reads “Replies follow the goods until settlement.”','Біля відкритих рахунків є примітка «До розрахунку відповіді надсилати слідом за товаром».']
  ],
  residence:[
    ['Steward','Управитель'],
    ['Packet wrapping','Обгортка','A torn inventory label clings to the wrapping beside the chest. Two cuts run along its edge.','Біля скрині до обгортки прилип відірваний ярлик. На його краю видно два надрізи.']
  ]
};
