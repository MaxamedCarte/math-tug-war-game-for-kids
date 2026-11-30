import type { Difficulty, Language, Question } from './types';

type Rng = () => number;

/**
 * Language questions are multiple choice. The player answers with the
 * 1-based number of the right choice, so the game engine (which compares
 * numbers) works for every subject without changes.
 */

// ---------------------------------------------------------------------------
// Vocabulary banks (Somali & Arabic)
// ---------------------------------------------------------------------------

/** [English, word, emoji, Arabic transliteration?] */
type Word = [en: string, word: string, emoji: string, say?: string];

interface Category {
  name: string;
  /** Lowest difficulty this category appears at. */
  level: Difficulty;
  words: Word[];
}

const SOMALI: Category[] = [
  {
    name: 'numbers',
    level: 'beginner',
    words: [
      ['one', 'kow', '1️⃣'],
      ['two', 'laba', '2️⃣'],
      ['three', 'saddex', '3️⃣'],
      ['four', 'afar', '4️⃣'],
      ['five', 'shan', '5️⃣'],
      ['six', 'lix', '6️⃣'],
      ['seven', 'toddoba', '7️⃣'],
      ['eight', 'siddeed', '8️⃣'],
      ['nine', 'sagaal', '9️⃣'],
      ['ten', 'toban', '🔟'],
    ],
  },
  {
    name: 'colours',
    level: 'beginner',
    words: [
      ['red', 'cas', '🔴'],
      ['blue', 'buluug', '🔵'],
      ['green', 'cagaar', '🟢'],
      ['yellow', 'jaalle', '🟡'],
      ['black', 'madow', '⚫'],
      ['white', 'cad', '⚪'],
    ],
  },
  {
    name: 'animals',
    level: 'beginner',
    words: [
      ['lion', 'libaax', '🦁'],
      ['camel', 'geel', '🐪'],
      ['cow', 'sac', '🐄'],
      ['dog', 'eey', '🐕'],
      ['cat', 'bisad', '🐈'],
      ['bird', 'shimbir', '🐦'],
      ['fish', 'kalluun', '🐟'],
      ['horse', 'faras', '🐎'],
      ['elephant', 'maroodi', '🐘'],
      ['donkey', 'dameer', '🫏'],
    ],
  },
  {
    name: 'greetings',
    level: 'beginner',
    words: [
      ['yes', 'haa', '👍'],
      ['no', 'maya', '👎'],
      ['thank you', 'mahadsanid', '🙏'],
      ['goodbye', 'nabad gelyo', '👋'],
      ['good morning', 'subax wanaagsan', '🌅'],
      ['please', 'fadlan', '🥺'],
      ['welcome', 'soo dhawoow', '🤗'],
    ],
  },
  {
    name: 'family',
    level: 'intermediate',
    words: [
      ['mother', 'hooyo', '👩'],
      ['father', 'aabo', '👨'],
      ['brother or sister', 'walaal', '🧒'],
      ['grandmother', 'ayeeyo', '👵'],
      ['grandfather', 'awoowe', '👴'],
      ['uncle', 'adeer', '🧔'],
    ],
  },
  {
    name: 'body',
    level: 'intermediate',
    words: [
      ['head', 'madax', '🙂'],
      ['eye', 'il', '👁️'],
      ['hand', 'gacan', '✋'],
      ['foot', 'cag', '🦶'],
      ['nose', 'san', '👃'],
      ['ear', 'dheg', '👂'],
      ['mouth', 'af', '👄'],
      ['hair', 'timo', '💇'],
    ],
  },
  {
    name: 'food',
    level: 'intermediate',
    words: [
      ['water', 'biyo', '💧'],
      ['milk', 'caano', '🥛'],
      ['bread', 'rooti', '🍞'],
      ['rice', 'bariis', '🍚'],
      ['meat', 'hilib', '🍖'],
      ['banana', 'moos', '🍌'],
      ['egg', 'ukun', '🥚'],
      ['tea', 'shaah', '🍵'],
      ['honey', 'malab', '🍯'],
    ],
  },
  {
    name: 'home & school',
    level: 'intermediate',
    words: [
      ['house', 'guri', '🏠'],
      ['book', 'buug', '📖'],
      ['pen', 'qalin', '🖊️'],
      ['table', 'miis', '🪑'],
      ['chair', 'kursi', '💺'],
      ['door', 'albaab', '🚪'],
      ['school', 'dugsi', '🏫'],
      ['teacher', 'macallin', '🧑‍🏫'],
    ],
  },
  {
    name: 'nature',
    level: 'advanced',
    words: [
      ['sun', 'qorrax', '☀️'],
      ['moon', 'dayax', '🌙'],
      ['star', 'xiddig', '⭐'],
      ['rain', 'roob', '🌧️'],
      ['sea', 'bad', '🌊'],
      ['tree', 'geed', '🌳'],
      ['mountain', 'buur', '⛰️'],
      ['river', 'webi', '🏞️'],
    ],
  },
  {
    name: 'days',
    level: 'advanced',
    words: [
      ['Monday', 'Isniin', '📅'],
      ['Tuesday', 'Talaado', '📅'],
      ['Wednesday', 'Arbaco', '📅'],
      ['Thursday', 'Khamiis', '📅'],
      ['Friday', 'Jimce', '📅'],
      ['Saturday', 'Sabti', '📅'],
      ['Sunday', 'Axad', '📅'],
    ],
  },
  {
    name: 'time',
    level: 'advanced',
    words: [
      ['today', 'maanta', '📆'],
      ['tomorrow', 'berri', '➡️'],
      ['yesterday', 'shalay', '⬅️'],
      ['night', 'habeen', '🌃'],
      ['day', 'maalin', '🌞'],
    ],
  },
];

const ARABIC: Category[] = [
  {
    name: 'numbers',
    level: 'beginner',
    words: [
      ['one', 'واحد', '1️⃣', 'wāḥid'],
      ['two', 'اثنان', '2️⃣', 'ithnān'],
      ['three', 'ثلاثة', '3️⃣', 'thalātha'],
      ['four', 'أربعة', '4️⃣', 'arbaʿa'],
      ['five', 'خمسة', '5️⃣', 'khamsa'],
      ['six', 'ستة', '6️⃣', 'sitta'],
      ['seven', 'سبعة', '7️⃣', 'sabʿa'],
      ['eight', 'ثمانية', '8️⃣', 'thamāniya'],
      ['nine', 'تسعة', '9️⃣', 'tisʿa'],
      ['ten', 'عشرة', '🔟', 'ʿashara'],
    ],
  },
  {
    name: 'colours',
    level: 'beginner',
    words: [
      ['red', 'أحمر', '🔴', 'aḥmar'],
      ['blue', 'أزرق', '🔵', 'azraq'],
      ['green', 'أخضر', '🟢', 'akhḍar'],
      ['yellow', 'أصفر', '🟡', 'aṣfar'],
      ['black', 'أسود', '⚫', 'aswad'],
      ['white', 'أبيض', '⚪', 'abyaḍ'],
    ],
  },
  {
    name: 'animals',
    level: 'beginner',
    words: [
      ['lion', 'أسد', '🦁', 'asad'],
      ['camel', 'جمل', '🐪', 'jamal'],
      ['cow', 'بقرة', '🐄', 'baqara'],
      ['dog', 'كلب', '🐕', 'kalb'],
      ['cat', 'قطة', '🐈', 'qiṭṭa'],
      ['bird', 'طائر', '🐦', 'ṭāʾir'],
      ['fish', 'سمكة', '🐟', 'samaka'],
      ['horse', 'حصان', '🐎', 'ḥiṣān'],
      ['elephant', 'فيل', '🐘', 'fīl'],
    ],
  },
  {
    name: 'greetings',
    level: 'beginner',
    words: [
      ['hello (peace be upon you)', 'السلام عليكم', '👋', 'as-salāmu ʿalaykum'],
      ['thank you', 'شكرا', '🙏', 'shukran'],
      ['yes', 'نعم', '👍', 'naʿam'],
      ['no', 'لا', '👎', 'lā'],
      ['goodbye', 'مع السلامة', '🚶', 'maʿa as-salāma'],
      ['good morning', 'صباح الخير', '🌅', 'ṣabāḥ al-khayr'],
      ['welcome', 'أهلا وسهلا', '🤗', 'ahlan wa sahlan'],
    ],
  },
  {
    name: 'family',
    level: 'intermediate',
    words: [
      ['mother', 'أم', '👩', 'umm'],
      ['father', 'أب', '👨', 'ab'],
      ['brother', 'أخ', '👦', 'akh'],
      ['sister', 'أخت', '👧', 'ukht'],
      ['grandmother', 'جدة', '👵', 'jadda'],
      ['grandfather', 'جد', '👴', 'jadd'],
    ],
  },
  {
    name: 'body',
    level: 'intermediate',
    words: [
      ['head', 'رأس', '🙂', 'raʾs'],
      ['eye', 'عين', '👁️', 'ʿayn'],
      ['hand', 'يد', '✋', 'yad'],
      ['nose', 'أنف', '👃', 'anf'],
      ['ear', 'أذن', '👂', 'udhun'],
      ['mouth', 'فم', '👄', 'fam'],
      ['hair', 'شعر', '💇', 'shaʿr'],
    ],
  },
  {
    name: 'food',
    level: 'intermediate',
    words: [
      ['water', 'ماء', '💧', 'māʾ'],
      ['milk', 'حليب', '🥛', 'ḥalīb'],
      ['bread', 'خبز', '🍞', 'khubz'],
      ['rice', 'أرز', '🍚', 'aruzz'],
      ['meat', 'لحم', '🍖', 'laḥm'],
      ['banana', 'موز', '🍌', 'mawz'],
      ['egg', 'بيضة', '🥚', 'bayḍa'],
      ['tea', 'شاي', '🍵', 'shāy'],
      ['honey', 'عسل', '🍯', 'ʿasal'],
    ],
  },
  {
    name: 'home & school',
    level: 'intermediate',
    words: [
      ['house', 'بيت', '🏠', 'bayt'],
      ['book', 'كتاب', '📖', 'kitāb'],
      ['pen', 'قلم', '🖊️', 'qalam'],
      ['table', 'طاولة', '🪑', 'ṭāwila'],
      ['chair', 'كرسي', '💺', 'kursī'],
      ['door', 'باب', '🚪', 'bāb'],
      ['school', 'مدرسة', '🏫', 'madrasa'],
      ['teacher', 'معلم', '🧑‍🏫', 'muʿallim'],
    ],
  },
  {
    name: 'nature',
    level: 'advanced',
    words: [
      ['sun', 'شمس', '☀️', 'shams'],
      ['moon', 'قمر', '🌙', 'qamar'],
      ['star', 'نجمة', '⭐', 'najma'],
      ['rain', 'مطر', '🌧️', 'maṭar'],
      ['sea', 'بحر', '🌊', 'baḥr'],
      ['tree', 'شجرة', '🌳', 'shajara'],
      ['mountain', 'جبل', '⛰️', 'jabal'],
      ['river', 'نهر', '🏞️', 'nahr'],
    ],
  },
  {
    name: 'days',
    level: 'advanced',
    words: [
      ['Sunday', 'الأحد', '📅', 'al-aḥad'],
      ['Monday', 'الاثنين', '📅', 'al-ithnayn'],
      ['Tuesday', 'الثلاثاء', '📅', 'ath-thulāthāʾ'],
      ['Wednesday', 'الأربعاء', '📅', 'al-arbiʿāʾ'],
      ['Thursday', 'الخميس', '📅', 'al-khamīs'],
      ['Friday', 'الجمعة', '📅', 'al-jumʿa'],
      ['Saturday', 'السبت', '📅', 'as-sabt'],
    ],
  },
  {
    name: 'time',
    level: 'advanced',
    words: [
      ['today', 'اليوم', '📆', 'al-yawm'],
      ['tomorrow', 'غدا', '➡️', 'ghadan'],
      ['yesterday', 'أمس', '⬅️', 'ams'],
      ['night', 'ليل', '🌃', 'layl'],
    ],
  },
];

/** Arabic letters with their names, for beginner "which letter is this?" questions. */
const ARABIC_LETTERS: [letter: string, name: string][] = [
  ['ا', 'alif'],
  ['ب', 'bāʾ'],
  ['ت', 'tāʾ'],
  ['ث', 'thāʾ'],
  ['ج', 'jīm'],
  ['خ', 'khāʾ'],
  ['د', 'dāl'],
  ['ر', 'rāʾ'],
  ['ز', 'zāy'],
  ['س', 'sīn'],
  ['ش', 'shīn'],
  ['ف', 'fāʾ'],
  ['ق', 'qāf'],
  ['ك', 'kāf'],
  ['ل', 'lām'],
  ['م', 'mīm'],
  ['ن', 'nūn'],
  ['و', 'wāw'],
  ['ي', 'yāʾ'],
];

// ---------------------------------------------------------------------------
// English bank: [question, right answer, wrong, wrong, wrong, explanation]
// ---------------------------------------------------------------------------

type EnglishItem = [q: string, right: string, w1: string, w2: string, w3: string, why: string];

const ENGLISH: Record<Difficulty, EnglishItem[]> = {
  beginner: [
    ['What is the opposite of BIG?', 'small', 'tall', 'huge', 'red', 'Big things are large. Small things are little.'],
    ['What is the opposite of HOT?', 'cold', 'warm', 'sunny', 'fire', 'Fire is hot 🔥, ice is cold 🧊.'],
    ['What is the opposite of UP?', 'down', 'top', 'high', 'on', 'A ball goes up, then comes down.'],
    ['What is the opposite of HAPPY?', 'sad', 'glad', 'funny', 'kind', 'Happy 😀 and sad 😢 are opposites.'],
    ['What is the opposite of DAY?', 'night', 'sun', 'morning', 'light', 'Day has the sun ☀️, night has the moon 🌙.'],
    ['What is the opposite of FAST?', 'slow', 'quick', 'run', 'race', 'A cheetah is fast, a snail is slow 🐌.'],
    ['What is the opposite of WET?', 'dry', 'rain', 'water', 'cold', 'A towel makes you dry after you get wet.'],
    ['Which word rhymes with CAT?', 'hat', 'dog', 'cup', 'cow', 'cAT and hAT both end with the "at" sound.'],
    ['Which word rhymes with SUN?', 'fun', 'sit', 'moon', 'sad', 'sUN and fUN both end with the "un" sound.'],
    ['Which word rhymes with BEE?', 'tree', 'bug', 'bat', 'bed', 'bEE and trEE both end with the "ee" sound.'],
    ['Which word rhymes with CAKE?', 'lake', 'cook', 'cat', 'pie', 'cAKE and lAKE both end with the "ake" sound.'],
    ['Which word rhymes with STAR?', 'car', 'sky', 'stop', 'moon', 'stAR and cAR both end with the "ar" sound.'],
    ['Which word starts with B?', 'ball', 'doll', 'apple', 'pen', 'Ball begins with the letter B: b-b-ball!'],
    ['Which word starts with S?', 'snake', 'cake', 'fish', 'zoo', 'Snake begins with S: sss-snake 🐍.'],
    ['Which one is an animal?', 'tiger', 'table', 'train', 'tree', 'A tiger 🐯 is an animal. The others are not alive like animals.'],
    ['Which one is a fruit?', 'apple', 'chair', 'shoe', 'car', 'An apple 🍎 grows on a tree and we eat it.'],
    ['Which one is a colour?', 'green', 'grass', 'happy', 'jump', 'Green is a colour. Grass is green, but grass is a plant.'],
    ['One cat, two …', 'cats', 'cat', 'cates', 'caties', 'For most words, add -s to mean more than one: cats.'],
    ['One box, two …', 'boxes', 'boxs', 'box', 'boxies', 'Words ending in x get -es: boxes.'],
    ['How many letters are in DOG?', 'three', 'two', 'four', 'five', 'D - O - G: three letters.'],
  ],
  intermediate: [
    ['One child, two …', 'children', 'childs', 'childes', 'childrens', 'Child is special: one child, many children.'],
    ['One mouse, two …', 'mice', 'mouses', 'mices', 'meese', 'Mouse is special: one mouse, many mice 🐭.'],
    ['One foot, two …', 'feet', 'foots', 'feets', 'footes', 'Foot is special: one foot, two feet 🦶🦶.'],
    ['One tooth, many …', 'teeth', 'tooths', 'teeths', 'toothes', 'Tooth is special: one tooth, many teeth 🦷.'],
    ['One sheep, two …', 'sheep', 'sheeps', 'shoop', 'sheepes', 'Sheep stays the same: one sheep, two sheep 🐑.'],
    ['One person, two …', 'people', 'persons', 'peoples', 'personies', 'We usually say one person, two people.'],
    ['Today I go. Yesterday I …', 'went', 'goed', 'gone', 'going', 'Go is special in the past: I went.'],
    ['Today I eat. Yesterday I …', 'ate', 'eated', 'eaten', 'eats', 'Eat is special in the past: I ate.'],
    ['Today I run. Yesterday I …', 'ran', 'runned', 'runs', 'running', 'Run is special in the past: I ran.'],
    ['Today I see. Yesterday I …', 'saw', 'seed', 'seen', 'sees', 'See is special in the past: I saw.'],
    ['Today I swim. Yesterday I …', 'swam', 'swimmed', 'swum', 'swims', 'Swim is special in the past: I swam 🏊.'],
    ['Today I write. Yesterday I …', 'wrote', 'writed', 'written', 'writes', 'Write is special in the past: I wrote ✏️.'],
    ['Today I buy. Yesterday I …', 'bought', 'buyed', 'brought', 'buys', 'Buy is special in the past: I bought.'],
    ['Fill the gap: The cat ___ on the mat.', 'sat', 'sit', 'sitting', 'sitted', 'It already happened, so we use the past: sat.'],
    ['Fill the gap: b _ o k (something you read)', 'o', 'a', 'u', 'i', 'b-o-o-k spells book 📖.'],
    ['Fill the gap: s c h _ o l', 'o', 'u', 'a', 'e', 's-c-h-o-o-l spells school 🏫.'],
    ['What is the opposite of EMPTY?', 'full', 'open', 'clean', 'heavy', 'An empty cup has nothing in it, a full cup is filled up.'],
    ['What is the opposite of LOUD?', 'quiet', 'noisy', 'loud', 'shout', 'A drum is loud 🥁, a whisper is quiet 🤫.'],
    ['What is the opposite of EARLY?', 'late', 'soon', 'first', 'morning', 'If you are not early, you might be late ⏰.'],
    ['Which word is a noun (a thing)?', 'ball', 'run', 'happy', 'quickly', 'A noun is a person, place or thing. A ball is a thing ⚽.'],
  ],
  advanced: [
    ['Which word means the same as HAPPY?', 'joyful', 'angry', 'tired', 'gloomy', 'Joyful means full of joy — happy!'],
    ['Which word means the same as BIG?', 'enormous', 'tiny', 'narrow', 'short', 'Enormous means very, very big 🐘.'],
    ['Which word means the same as CLEVER?', 'smart', 'silly', 'lazy', 'slow', 'Smart and clever both mean good at thinking 🧠.'],
    ['Which word means the same as BEGIN?', 'start', 'finish', 'stop', 'end', 'Begin and start both mean the first part of doing something.'],
    ['Which word means the same as SMALL?', 'tiny', 'giant', 'wide', 'long', 'Tiny means very small 🐜.'],
    ['Which spelling is correct?', 'because', 'becuase', 'becaus', 'beacuse', 'Remember: Big Elephants Can Always Understand Small Elephants.'],
    ['Which spelling is correct?', 'friend', 'freind', 'frend', 'friennd', 'A friend is there to the END: fri-END.'],
    ['Which spelling is correct?', 'beautiful', 'beautifull', 'beutiful', 'butiful', 'b-e-a-u-t-i-f-u-l: "beauty" + "ful" with one L.'],
    ['Which spelling is correct?', 'Wednesday', 'Wensday', 'Wendsday', 'Wednsday', 'Say it slowly in your head: Wed-nes-day.'],
    ['Which spelling is correct?', 'believe', 'beleive', 'belive', 'beleve', 'Never beLIEve a LIE: i comes before e here.'],
    ['Fill the gap: She ___ to school every day.', 'goes', 'go', 'going', 'gone', 'With she / he / it we add -es: she goes.'],
    ['Fill the gap: They ___ playing football.', 'are', 'is', 'am', 'be', 'With they we use are: they are playing ⚽.'],
    ['Fill the gap: I have ___ apple.', 'an', 'a', 'the a', 'some an', 'Apple starts with a vowel sound, so we say AN apple.'],
    ['Fill the gap: ___ going to the park.', "They're", 'There', 'Their', 'Theyre', "They're is short for \"they are\": they are going."],
    ['Fill the gap: The dog wagged ___ tail.', 'its', "it's", 'it', 'is', "Its (no apostrophe) means belonging to it. It's means \"it is\"."],
    ['Which word is a verb (an action)?', 'jump', 'blue', 'table', 'soft', 'A verb is a doing word. You can jump 🦘!'],
    ['Which word is an adjective (describes a thing)?', 'bright', 'run', 'quickly', 'under', 'An adjective describes a noun: a bright star ⭐.'],
    ['Which word is an adverb (how something is done)?', 'quickly', 'quick', 'run', 'quickness', 'Adverbs often end in -ly: she ran quickly.'],
    ['Which sentence is correct?', 'I saw two mice.', 'I seen two mouses.', 'I saw two mouses.', 'I seed two mice.', 'See → saw, and mouse → mice.'],
    ['Which word sounds like "sea" but means something different?', 'see', 'sit', 'say', 'sew', 'Sea 🌊 and see 👀 sound the same but mean different things.'],
  ],
};

// ---------------------------------------------------------------------------
// Generation
// ---------------------------------------------------------------------------

const LEVEL_ORDER: Difficulty[] = ['beginner', 'intermediate', 'advanced'];
const LANG_NAME: Record<Language, string> = { english: 'English', somali: 'Somali', arabic: 'Arabic' };

function pick<T>(rng: Rng, items: readonly T[]): T {
  return items[Math.floor(rng() * items.length)];
}

function shuffle<T>(rng: Rng, items: readonly T[]): T[] {
  const a = [...items];
  for (let i = a.length - 1; i > 0; i--) {
    const j = Math.floor(rng() * (i + 1));
    [a[i], a[j]] = [a[j], a[i]];
  }
  return a;
}

/** Pick `n` distinct items from `pool` that are not `exclude`. */
function others<T>(rng: Rng, pool: readonly T[], exclude: T, n: number): T[] {
  return shuffle(
    rng,
    pool.filter((x) => x !== exclude),
  ).slice(0, n);
}

/** Build a question with the right answer shuffled among the wrong ones. */
function choiceQuestion(
  rng: Rng,
  op: Language,
  key: string,
  text: string,
  right: string,
  wrong: string[],
  steps: string[],
): Question {
  const choices = shuffle(rng, [right, ...wrong]);
  const answer = choices.indexOf(right) + 1;
  return { key, a: 0, b: 0, op, answer, text, choices, steps };
}

/** How a word is shown in a choice: Arabic gets its pronunciation alongside. */
function show(w: Word): string {
  return w[3] ? `${w[1]} · ${w[3]}` : w[1];
}

function vocabQuestion(lang: 'somali' | 'arabic', difficulty: Difficulty, rng: Rng): Question {
  const bank = lang === 'somali' ? SOMALI : ARABIC;
  const lvl = LEVEL_ORDER.indexOf(difficulty);
  // Beginners stay on beginner words; harder levels lean on their own new words
  // but still revisit earlier ones.
  const own = bank.filter((c) => c.level === difficulty);
  const all = bank.filter((c) => LEVEL_ORDER.indexOf(c.level) <= lvl);

  // Arabic beginners also learn letter names.
  if (lang === 'arabic' && difficulty === 'beginner' && rng() < 0.3) {
    const entry = pick(rng, ARABIC_LETTERS);
    const [letter, name] = entry;
    const wrong = others(rng, ARABIC_LETTERS, entry, 3).map((l) => l[1]);
    return choiceQuestion(rng, 'arabic', `ar-letter-${letter}`, `Which letter is this?   ${letter}`, name, wrong, [
      `${letter} is called “${name}”.`,
      'Arabic is read from right to left ⬅️.',
    ]);
  }

  const cat = rng() < 0.65 || all.length === own.length ? pick(rng, own) : pick(rng, all);
  const word = pick(rng, cat.words);
  const wrongWords = others(rng, cat.words, word, 3);
  const name = LANG_NAME[lang];
  const [en, target, emoji, say] = word;
  const steps = [
    `${emoji} “${en}” in ${name} is ${target}${say ? ` (say: ${say})` : ''}.`,
    `It’s one of the ${cat.name} words. Say it out loud three times!`,
  ];

  // Beginners always go English → language; harder levels also go the other way.
  const reverse = difficulty !== 'beginner' && rng() < 0.5;
  if (reverse) {
    return choiceQuestion(
      rng,
      lang,
      `${lang}-from-${target}`,
      `What does ${show(word)} mean?`,
      en,
      wrongWords.map((w) => w[0]),
      steps,
    );
  }
  return choiceQuestion(
    rng,
    lang,
    `${lang}-to-${en}`,
    `${emoji} How do you say “${en}” in ${name}?`,
    show(word),
    wrongWords.map(show),
    steps,
  );
}

function englishQuestion(difficulty: Difficulty, rng: Rng): Question {
  const items = ENGLISH[difficulty];
  const i = Math.floor(rng() * items.length);
  const [q, right, w1, w2, w3, why] = items[i];
  return choiceQuestion(rng, 'english', `en-${difficulty}-${i}`, q, right, [w1, w2, w3], [why, `The answer is “${right}”.`]);
}

export function languageQuestion(lang: Language, difficulty: Difficulty, rng: Rng): Question {
  return lang === 'english' ? englishQuestion(difficulty, rng) : vocabQuestion(lang, difficulty, rng);
}

/** Exposed for tests. */
export const LANGUAGE_BANKS = { SOMALI, ARABIC, ARABIC_LETTERS, ENGLISH };
