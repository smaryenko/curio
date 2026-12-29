(function(){
  const L=LM.levels['the-listening-reef'];
  const t=(en,uk)=>({en,uk});
  L.contextHints=({facts:f},has)=>{
    const owns=id=>L.inventory.found(f,id),c=f.chart;
    if(f.finished)return [L.resolution.explanation];
    if(!owns('chart')&&(!owns('photo')||!owns('oldPhoto'))){
      const present=!owns('photo');
      return [t('Compare both versions of the gallery photograph.','Порівняйте обидві версії фото в галереї.'),
        present?t('Take the present photo from the desk. Look at the badges.','Візьміть сьогоднішнє фото зі столу. Роздивіться значки.'):
        t('Take the past photo and turn it over to find the reading order.','Візьміть фото в минулому й переверніть його, щоб дізнатися порядок.')];
    }
    if(!has('plan'))return [t('The station uses a common key.','На станції діє спільний ключ.'),
      t('Open the wall cabinet in the past lab.','Відкрийте настінну шафку в лабораторії в минулому.')];
    if(!owns('chart'))return [t('Read today’s badges in the order on the older print. Find their digits in Costa’s diagram.',
      'Прочитайте сьогоднішні значки в порядку зі звороту старого фото. Знайдіть цифри на схемі Кости.'),
      t('Past lab · Right drawer · '+c.code,'Минуле · Лабораторія · Права шухляда · '+c.code)];
    if(!f.diverted){
      if(!owns('letter'))return [t('Water damaged a letter.','Вода пошкодила лист.'),t('Take it from the present gallery desk.','Візьміть його зі столу в галереї сьогодні.')];
      if(!owns('draft'))return [t('An earlier version may fill the gaps.','Прогалини можна заповнити за старішим текстом.'),t('Take the draft from the past lab bench.','Візьміть чернетку зі столу в лабораторії в минулому.')];
      if(!owns('message'))return [t('Compare the missing words.','Порівняйте пропущені слова.'),t('Combine the wet letter and draft in the backpack.','Поєднайте мокрий лист і чернетку в рюкзаку.')];
      return [t('The letter describes how to prevent coral growth.','Лист підказує, як зупинити ріст коралів.'),t('Set the past platform valve to '+L.valveMarks[c.valve]+'.','На платформі в минулому поверніть клапан до '+L.valveMarks[c.valve]+'.')];
    }
    if(!has('shrimp'))return [t('Watch for movement near the coral.','Придивіться до руху біля коралів.'),t('Inspect the shrimp beside the platform in the past.','Огляньте креветок біля платформи в минулому.')];
    if(!f.fastObserved)return [t('What changed when the valve turned?','Що змінилося після повороту клапана?'),t('Inspect the water beside the platform in the present.','Огляньте воду біля платформи в сьогоденні.')];
    if(!owns('lens'))return [t('Check where the coral used to grow.','Перевірте, де раніше росли корали.'),t('Take the lens from the present platform locker.','Візьміть лінзу зі схованки на платформі сьогодні.')];
    if(!owns('viewer'))return [t('The chart has faint lines.','На карті видно слабкі лінії.'),t('Combine the chart with the lens.','Поєднайте карту з лінзою.')];
    if(!f.courseKnown)return [t('Look through the lens before leaving the backpack.','Погляньте крізь лінзу в рюкзаку.'),t('Select the viewer in the backpack and reveal the route.','Виберіть оптичний прилад у рюкзаку й роздивіться маршрут.')];
    if(!f.mounted)return [t('Where can you look out over the reef?','Звідки видно риф?'),t('Fit the viewer to the present gallery window.','Встановіть прилад на вікно галереї сьогодні.')];
    if(!f.traced){
      return [t('Each arrow gives a direction and the number of steps. Start at the lower left.','Стрілка вказує напрямок, цифра — кількість кроків. Почніть знизу ліворуч.'),
        t('Count moves, excluding the starting dot. Finish at the top right. Tap the start to retry.',
          'Рахуйте кроки без початкової точки. Фініш угорі праворуч. Натисніть початкову точку, щоб почати знову.')];
    }
    if(!f.wired){
      const mark=c.symbols[c.receiverOrder[f.program.length]];
      return [t('Where else on the station have you seen a set of three markings?','Де ще на станції ви бачили три позначки?'),
        t('Next receiver on the past platform · '+mark,'Наступний приймач на платформі в минулому · '+mark)];
    }
    if(!has('map'))return [t('Where did the expedition store its survey?','Де експедиція зберегла запис?'),t('Recover it on the left monitor in the present gallery.','Відновіть його на лівому моніторі в галереї сьогодні.')];
    if(!has('archive'))return [t('Compare with an earlier tide.','Порівняйте з попереднім припливом.'),t('Read the left monitor in the past gallery.','Огляньте лівий монітор галереї в минулому.')];
    if(!has('log'))return [t('Okoro tracked the changing tide.','Окоро стежив за течією.'),t('Read the left book on the past lab bench.','Прочитайте ліву книгу на столі лабораторії в минулому.')];
    if(!has('note'))return [t('Did the peaks follow the station pulse?','Чи змістилися піки за імпульсом станції?'),t('Inspect Vale’s wall graph in the past lab.','Огляньте графік Вейл на стіні лабораторії в минулому.')];
    if(!has('passive')){
      if(!f.off)return [t('Could there be an echo without a pulse?','Чи може бути відлуння без імпульсу?'),t('Disconnect the transmitter in the present gallery.','Вимкніть передавач у галереї сьогодні.')];
      const peaks=c.rhythm.join(', ');
      return [t('Match vertically aligned peaks at the transmitter.','На передавачі знайдіть піки один під одним.'),t('Record only cells '+peaks+'.','Запишіть лише клітинки '+peaks+'.')];
    }
    if(!f.inserted)return [t('The laboratory can recreate the recording.','У лабораторії можна відтворити запис.'),t('Insert the cartridge in the present lab model.','Вставте касету в модель у лабораторії сьогодні.')];
    return [t('Compare peak spacing, connected chambers and extra peaks.','Зіставте відстані між піками, сполучення камер і зайві піки.'),t('Fast water, all connected, shrimp absent. Compare.','Швидка течія, усі камери сполучені, креветок немає. Порівняйте записи.')];
  };
})();
