// kind: weight — вес × повторы; body — повторы, вес дополнительный; time — секунды
// bar: упражнение со штангой, для него показываем раскладку блинов
export const GROUPS = {
  chest: 'Грудь', back: 'Спина', legs: 'Ноги', shoulders: 'Плечи', arms: 'Руки', core: 'Пресс',
};

const list = (group, rows) => rows.map(([id, name, kind = 'weight', bar = false]) => ({ id, name, group, kind, bar }));

export const EXERCISES = [
  ...list('chest', [
    ['bench', 'Жим штанги лёжа', 'weight', true],
    ['incline-bench', 'Жим штанги на наклонной скамье', 'weight', true],
    ['db-bench', 'Жим гантелей лёжа'],
    ['db-incline', 'Жим гантелей на наклонной скамье'],
    ['chest-press', 'Жим в тренажёре сидя'],
    ['fly', 'Разводка гантелей лёжа'],
    ['pec-deck', 'Сведение рук в тренажёре'],
    ['crossover', 'Сведение рук в кроссовере'],
    ['dips', 'Отжимания на брусьях', 'body'],
    ['pushups', 'Отжимания от пола', 'body'],
  ]),
  ...list('back', [
    ['deadlift', 'Становая тяга', 'weight', true],
    ['row', 'Тяга штанги в наклоне', 'weight', true],
    ['pullups', 'Подтягивания', 'body'],
    ['lat-pulldown', 'Тяга верхнего блока'],
    ['cable-row', 'Тяга нижнего блока'],
    ['db-row', 'Тяга гантели в наклоне'],
    ['t-row', 'Тяга Т-грифа'],
    ['hyper', 'Гиперэкстензия', 'body'],
    ['shrugs', 'Шраги с гантелями'],
  ]),
  ...list('legs', [
    ['squat', 'Приседания со штангой', 'weight', true],
    ['front-squat', 'Фронтальные приседания', 'weight', true],
    ['rdl', 'Румынская тяга', 'weight', true],
    ['hip-thrust', 'Ягодичный мост со штангой', 'weight', true],
    ['leg-press', 'Жим ногами'],
    ['hack', 'Гакк-приседания'],
    ['leg-ext', 'Разгибание ног'],
    ['leg-curl', 'Сгибание ног'],
    ['lunges', 'Выпады с гантелями'],
    ['bulgarian', 'Болгарские выпады'],
    ['calf', 'Подъём на носки'],
  ]),
  ...list('shoulders', [
    ['ohp', 'Жим штанги стоя', 'weight', true],
    ['db-ohp', 'Жим гантелей сидя'],
    ['lateral', 'Махи гантелями в стороны'],
    ['rear-delt', 'Махи в наклоне'],
    ['face-pull', 'Тяга к лицу'],
    ['upright-row', 'Тяга к подбородку'],
  ]),
  ...list('arms', [
    ['curl', 'Подъём штанги на бицепс', 'weight', true],
    ['db-curl', 'Подъём гантелей на бицепс'],
    ['hammer', 'Молотки'],
    ['preacher', 'Сгибание на скамье Скотта'],
    ['pushdown', 'Разгибание рук на блоке'],
    ['skull', 'Французский жим лёжа'],
    ['close-bench', 'Жим узким хватом', 'weight', true],
  ]),
  ...list('core', [
    ['plank', 'Планка', 'time'],
    ['crunch', 'Скручивания', 'body'],
    ['leg-raise', 'Подъём ног в висе', 'body'],
    ['cable-crunch', 'Скручивания на блоке'],
  ]),
];

const items = (...rows) => rows.map(([exId, sets]) => ({ exId, sets }));

export const STARTER_PROGRAMS = [
  { id: 'starter-push', name: 'Грудь и трицепс', items: items(['bench', 4], ['db-incline', 3], ['dips', 3], ['pushdown', 3]) },
  { id: 'starter-pull', name: 'Спина и бицепс', items: items(['pullups', 4], ['row', 4], ['cable-row', 3], ['db-curl', 3]) },
  { id: 'starter-legs', name: 'Ноги и плечи', items: items(['squat', 4], ['leg-press', 3], ['leg-curl', 3], ['db-ohp', 3], ['lateral', 3]) },
];
