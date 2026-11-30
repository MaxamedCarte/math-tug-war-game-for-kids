import type { Difficulty, LangFocus, Language, Question } from './types';
import { ARABIC, ENGLISH_SPELLING, NO_PICTURE, SOMALI, type Category, type Word } from './wordbanks';

type Rng = () => number;

/**
 * Language questions are multiple choice. The player answers with the
 * 1-based number of the right choice, so the game engine (which compares
 * numbers) works for every subject without changes.
 */

/** The full Arabic alphabet in order, with each letter's name. */
const ARABIC_LETTERS: [letter: string, name: string][] = [
  ['ا', 'alif'],
  ['ب', 'bāʾ'],
  ['ت', 'tāʾ'],
  ['ث', 'thāʾ'],
  ['ج', 'jīm'],
  ['ح', 'ḥāʾ'],
  ['خ', 'khāʾ'],
  ['د', 'dāl'],
  ['ذ', 'dhāl'],
  ['ر', 'rāʾ'],
  ['ز', 'zāy'],
  ['س', 'sīn'],
  ['ش', 'shīn'],
  ['ص', 'ṣād'],
  ['ض', 'ḍād'],
  ['ط', 'ṭāʾ'],
  ['ظ', 'ẓāʾ'],
  ['ع', 'ʿayn'],
  ['غ', 'ghayn'],
  ['ف', 'fāʾ'],
  ['ق', 'qāf'],
  ['ك', 'kāf'],
  ['ل', 'lām'],
  ['م', 'mīm'],
  ['ن', 'nūn'],
  ['ه', 'hāʾ'],
  ['و', 'wāw'],
  ['ي', 'yāʾ'],
];

/** The Somali alphabet in its traditional order: 21 consonants, then 5 vowels. */
const SOMALI_ABC = ['B', 'T', 'J', 'X', 'KH', 'D', 'R', 'S', 'SH', 'DH', 'C', 'G', 'F', 'Q', 'K', 'L', 'M', 'N', 'W', 'H', 'Y', 'A', 'E', 'I', 'O', 'U'];
const SOMALI_VOWELS = ['A', 'E', 'I', 'O', 'U'];

const ENGLISH_ABC = 'ABCDEFGHIJKLMNOPQRSTUVWXYZ'.split('');

/** One picture word for every English letter. */
const ENGLISH_ABC_WORDS: [word: string, emoji: string][] = [
  ['apple', '🍎'],
  ['ball', '⚽'],
  ['cat', '🐈'],
  ['dog', '🐕'],
  ['egg', '🥚'],
  ['fish', '🐟'],
  ['goat', '🐐'],
  ['hat', '🎩'],
  ['ice cream', '🍦'],
  ['juice', '🧃'],
  ['kite', '🪁'],
  ['lion', '🦁'],
  ['moon', '🌙'],
  ['nest', '🪺'],
  ['orange', '🍊'],
  ['pig', '🐷'],
  ['queen', '👸'],
  ['rabbit', '🐰'],
  ['sun', '☀️'],
  ['tree', '🌳'],
  ['umbrella', '☂️'],
  ['van', '🚐'],
  ['watch', '⌚'],
  ['x-ray', '🩻'],
  ['yo-yo', '🪀'],
  ['zebra', '🦓'],
];

// ---------------------------------------------------------------------------
// English bank: [question, right answer, wrong, wrong, wrong, explanation]
// ---------------------------------------------------------------------------

type EnglishItem = [q: string, right: string, w1: string, w2: string, w3: string, why: string];

const ENGLISH: Record<Difficulty, EnglishItem[]> = {
  beginner: [
    ['What is the opposite of OPEN?', 'closed', 'door', 'big', 'out', 'You open a door, then it is closed 🚪.'],
    ['What is the opposite of NEW?', 'old', 'shiny', 'big', 'toy', 'A new toy is just bought. An old toy has been played with a lot.'],
    ['What is the opposite of IN?', 'out', 'on', 'under', 'into', 'The cat goes in the box, then comes out 📦.'],
    ['Which word rhymes with FROG?', 'log', 'fish', 'jump', 'pond', 'frOG and lOG both end with the "og" sound 🐸.'],
    ['Which word rhymes with HEN?', 'ten', 'egg', 'hat', 'hop', 'hEN and tEN both end with the "en" sound.'],
    ['Which word rhymes with BOAT?', 'coat', 'ship', 'bat', 'sea', 'bOAT and cOAT both end with the "oat" sound.'],
    ['Which word starts with M?', 'monkey', 'nest', 'apple', 'window', 'Monkey begins with M: mmm-monkey 🐒.'],
    ['Which one can fly?', 'bird', 'stone', 'cup', 'shoe', 'A bird 🐦 has wings, so it can fly.'],
    ['Which one is a number?', 'seven', 'sun', 'sing', 'seat', 'Seven is a number: 7.'],
    ['Which one do we wear on our feet?', 'shoes', 'hat', 'gloves', 'scarf', 'Shoes 👟 go on our feet.'],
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
    ['One leaf, many …', 'leaves', 'leafs', 'leafes', 'leaf', 'Words ending in -f often change to -ves: leaf → leaves 🍂.'],
    ['One knife, two …', 'knives', 'knifes', 'knifs', 'knive', 'Knife → knives: the f changes to v and we add -es.'],
    ['One baby, two …', 'babies', 'babys', 'babyes', 'baby', 'Change y to i and add -es: baby → babies 👶.'],
    ['Today I sleep. Yesterday I …', 'slept', 'sleeped', 'sleepd', 'sleeps', 'Sleep is special in the past: I slept 😴.'],
    ['Today I drink. Yesterday I …', 'drank', 'drinked', 'drunk', 'drinks', 'Drink is special in the past: I drank.'],
    ['Today birds fly. Yesterday birds …', 'flew', 'flied', 'flyed', 'flown', 'Fly is special in the past: they flew 🐦.'],
    ['What is the opposite of BRAVE?', 'scared', 'strong', 'brave', 'happy', 'A brave person is not scared.'],
    ['Fill the gap: I ___ a cat.', 'have', 'has', 'having', 'haves', 'With I we use have: I have a cat.'],
    ['Which word is a place?', 'park', 'jump', 'happy', 'slowly', 'A park 🏞️ is a place you can go to.'],
    ['Which word has the most letters?', 'elephant', 'cat', 'dog', 'bee', 'e-l-e-p-h-a-n-t has 8 letters.'],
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
    ['Which word means the same as ANGRY?', 'furious', 'calm', 'cheerful', 'sleepy', 'Furious means very, very angry 😠.'],
    ['Which word is the opposite of ANCIENT?', 'modern', 'old', 'historic', 'dusty', 'Ancient means very old. Modern means new and up to date.'],
    ['Which spelling is correct?', 'necessary', 'neccessary', 'necesary', 'nessesary', 'One Collar and two Sleeves: one c, two s.'],
    ['Which spelling is correct?', 'different', 'diffrent', 'diferent', 'differant', 'Say it slowly: dif-fer-ent.'],
    ['Which one is a question?', 'Where is my bag?', 'My bag is here.', 'I like my bag.', 'Put the bag down.', 'A question asks something and ends with a question mark ?'],
    ['Fill the gap: He is ___ than me.', 'taller', 'more tall', 'tallest', 'tall', 'When we compare two people we add -er: taller.'],
    ['Fill the gap: I ___ my homework yesterday.', 'did', 'done', 'do', 'doed', 'Do is special in the past: I did it.'],
    ['Which word sounds like "two"?', 'too', 'tow', 'toe', 'tea', 'Two (2), too (also) and to all sound the same!'],
    ['Fill the gap: The children ___ in the garden.', 'are playing', 'is playing', 'am playing', 'playing is', 'Children means more than one, so we use are.'],
    ['Which word is a pronoun (used instead of a name)?', 'she', 'girl', 'Amina', 'pretty', 'She can be used instead of a name: Amina → she.'],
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

const COUNT_OBJECTS = ['🍎', '⭐', '🎈', '🐥', '🌸', '⚽'];

function canPicture(cat: Category, w: Word): boolean {
  return !!cat.picture && !NO_PICTURE.has(w[0]);
}

/** The big picture shown for a word. Numbers become that many objects to count. */
function pictureOf(cat: Category, w: Word, rng: Rng): string {
  if (cat.name === 'numbers') {
    const n = cat.words.indexOf(w) + 1;
    return Array.from({ length: n }, () => '').fill(pick(rng, COUNT_OBJECTS)).join(' ');
  }
  return w[2];
}

/** The picture used as an answer button (numbers show as digits). */
function pictureChoice(cat: Category, w: Word): string {
  return cat.name === 'numbers' ? String(cat.words.indexOf(w) + 1) : w[2];
}

function vocabQuestion(lang: 'somali' | 'arabic', difficulty: Difficulty, rng: Rng): Question {
  const bank = lang === 'somali' ? SOMALI : ARABIC;
  const lvl = LEVEL_ORDER.indexOf(difficulty);
  // Each level leans on its own new words but still revisits earlier ones.
  const own = bank.filter((c) => c.level === difficulty);
  const all = bank.filter((c) => LEVEL_ORDER.indexOf(c.level) <= lvl);
  const cat = rng() < 0.6 || all.length === own.length ? pick(rng, own) : pick(rng, all);
  const name = LANG_NAME[lang];

  // Picture questions: see the picture, pick the word — or read the word, pick the picture.
  const picWords = cat.words.filter((w) => canPicture(cat, w));
  if (picWords.length >= 4) {
    const word = pick(rng, picWords);
    const wrong = others(rng, picWords, word, 3);
    const [en, target, , say] = word;
    const steps = [
      `${word[2]} is “${en}”. In ${name} that is ${target}${say ? ` (say: ${say})` : ''}.`,
      'Say it out loud three times!',
    ];
    if (rng() < 0.55) {
      const ask = (cat.ask ?? 'What is this in {L}?').replace('{L}', name);
      return {
        ...choiceQuestion(rng, lang, `${lang}-pic-${en}`, ask, show(word), wrong.map(show), steps),
        picture: pictureOf(cat, word, rng),
        hideText: true,
      };
    }
    return {
      ...choiceQuestion(
        rng,
        lang,
        `${lang}-findpic-${target}`,
        `Which picture is ${show(word)}?`,
        pictureChoice(cat, word),
        wrong.map((w) => pictureChoice(cat, w)),
        steps,
      ),
      bigWord: target,
      hideText: true,
    };
  }

  // Words without a clear picture (greetings, family, days…) are asked in text.
  const word = pick(rng, cat.words);
  const wrongWords = others(rng, cat.words, word, 3);
  const [en, target, emoji, say] = word;
  const steps = [
    `${emoji} “${en}” in ${name} is ${target}${say ? ` (say: ${say})` : ''}.`,
    `It’s one of the ${cat.name} words. Say it out loud three times!`,
  ];
  const reverse = difficulty !== 'beginner' && rng() < 0.5;
  if (reverse) {
    return choiceQuestion(rng, lang, `${lang}-from-${target}`, `What does ${show(word)} mean?`, en, wrongWords.map((w) => w[0]), steps);
  }
  return choiceQuestion(rng, lang, `${lang}-to-${en}`, `How do you say “${en}” in ${name}?`, show(word), wrongWords.map(show), steps);
}

/** English picture questions: name the picture, or spot the right spelling. */
function englishPicture(difficulty: Difficulty, rng: Rng): Question {
  if (rng() < 0.5) {
    const [right, emoji, w1, w2, w3] = pick(rng, ENGLISH_SPELLING[difficulty]);
    return {
      ...choiceQuestion(rng, 'english', `english-spell-${right}`, 'How do you spell this?', right, [w1, w2, w3], [
        `${emoji} is spelled ${right.toUpperCase().split('').join(' - ')}.`,
        'Spell it out loud letter by letter!',
      ]),
      picture: emoji,
      hideText: true,
    };
  }
  const lvl = LEVEL_ORDER.indexOf(difficulty);
  const cats = SOMALI.filter((c) => c.picture && c.name !== 'numbers' && LEVEL_ORDER.indexOf(c.level) <= lvl);
  const cat = pick(rng, cats);
  const words = cat.words.filter((w) => canPicture(cat, w));
  const word = pick(rng, words);
  const wrong = others(rng, words, word, 3).map((w) => w[0]);
  const ask = cat.ask ? cat.ask.replace('Say it in {L}!', 'Pick the word!').replace(' in {L}', '') : 'What is this?';
  return {
    ...choiceQuestion(rng, 'english', `english-pic-${word[0]}`, ask, word[0], wrong, [`${word[2]} is “${word[0]}”.`]),
    picture: word[2],
    hideText: true,
  };
}

function englishQuestion(difficulty: Difficulty, rng: Rng): Question {
  if (rng() < 0.4) return englishPicture(difficulty, rng);
  const items = ENGLISH[difficulty];
  const i = Math.floor(rng() * items.length);
  const [q, right, w1, w2, w3, why] = items[i];
  return choiceQuestion(rng, 'english', `en-${difficulty}-${i}`, q, right, [w1, w2, w3], [why, `The answer is “${right}”.`]);
}

// ---------------------------------------------------------------------------
// Alphabet questions
// ---------------------------------------------------------------------------

type AbcKind = 'after' | 'before' | 'gap';

/** "Which letter comes after/before X?" or "Fill the gap: A, B, _, D". */
function orderQuestion(
  rng: Rng,
  lang: Language,
  abc: readonly string[],
  kind: AbcKind,
  label: (l: string) => string,
  alphabetName: string,
): Question {
  let i: number;
  let text: string;
  let answer: string;
  if (kind === 'gap') {
    i = 1 + Math.floor(rng() * (abc.length - 3)); // gap has a letter before and two after
    answer = abc[i];
    text = `Fill the gap: ${label(abc[i - 1])},  ?,  ${label(abc[i + 1])},  ${label(abc[i + 2])}`;
  } else if (kind === 'after') {
    i = Math.floor(rng() * (abc.length - 1));
    answer = abc[i + 1];
    text = `Which letter comes after ${label(abc[i])}?`;
  } else {
    i = 1 + Math.floor(rng() * (abc.length - 1));
    answer = abc[i - 1];
    text = `Which letter comes before ${label(abc[i])}?`;
  }
  const shown = kind === 'after' ? abc[i] : kind === 'before' ? abc[i] : '';
  const wrong = others(
    rng,
    abc.filter((l) => l !== shown),
    answer,
    3,
  );
  const at = abc.indexOf(answer);
  const around = abc.slice(Math.max(0, at - 2), at + 3).map(label).join(', ');
  return choiceQuestion(rng, lang, `${lang}-abc-${kind}-${answer}`, text, label(answer), wrong.map(label), [
    `In the ${alphabetName}: … ${around} …`,
    `So the answer is ${label(answer)}.`,
  ]);
}

/** First letter of a Somali word, treating KH, SH and DH as single letters. */
function somaliFirstLetter(word: string): string {
  const w = word.toUpperCase();
  const two = w.slice(0, 2);
  return ['KH', 'SH', 'DH'].includes(two) ? two : w[0];
}

/** First letter of an Arabic word; alif with hamza counts as alif. */
function arabicFirstLetter(word: string): string {
  const c = word[0];
  return 'أإآ'.includes(c) ? 'ا' : c;
}

const arabicName = (letter: string) => ARABIC_LETTERS.find((l) => l[0] === letter)?.[1] ?? '';
const arabicLabel = (letter: string) => `${letter} · ${arabicName(letter)}`;
const ARABIC_ABC = ARABIC_LETTERS.map((l) => l[0]);

function wordsUpTo(bank: Category[], difficulty: Difficulty): Word[] {
  const lvl = LEVEL_ORDER.indexOf(difficulty);
  return bank.filter((c) => LEVEL_ORDER.indexOf(c.level) <= lvl).flatMap((c) => c.words);
}

function englishAbc(difficulty: Difficulty, rng: Rng): Question {
  const r = rng();
  if (difficulty === 'beginner') {
    if (r < 0.55) {
      const [word, emoji] = pick(rng, ENGLISH_ABC_WORDS);
      const letter = word[0].toUpperCase();
      return {
        ...choiceQuestion(
          rng,
          'english',
          `english-abc-first-${word}`,
          `What letter does “${word}” start with?`,
          letter,
          others(rng, ENGLISH_ABC, letter, 3),
          [`${emoji} ${word} starts with ${letter}: ${letter.toLowerCase()}-${letter.toLowerCase()}-${word}!`],
        ),
        picture: emoji,
      };
    }
    return orderQuestion(rng, 'english', ENGLISH_ABC, 'after', (l) => l, 'ABC');
  }
  if (difficulty === 'intermediate') {
    if (r < 0.3) {
      // Match a capital letter to its small letter.
      const big = pick(rng, ENGLISH_ABC);
      const small = big.toLowerCase();
      return choiceQuestion(
        rng,
        'english',
        `english-abc-case-${big}`,
        `Which is the small letter for ${big}?`,
        small,
        others(rng, ENGLISH_ABC, big, 3).map((l) => l.toLowerCase()),
        [`Capital ${big} and small ${small} are the same letter.`],
      );
    }
    return orderQuestion(rng, 'english', ENGLISH_ABC, r < 0.65 ? 'before' : 'gap', (l) => l, 'ABC');
  }
  if (r < 0.5) {
    // ABC order: which word comes first? Words start with different letters.
    const words = shuffle(rng, ENGLISH_ABC_WORDS).slice(0, 4).map((w) => w[0]);
    const first = [...words].sort()[0];
    return choiceQuestion(
      rng,
      'english',
      `english-abc-sort-${words.join('-')}`,
      'Which word comes first in ABC order?',
      first,
      words.filter((w) => w !== first),
      [`Look at the first letters: ${words.map((w) => w[0].toUpperCase()).join(', ')}.`, `${first[0].toUpperCase()} comes first in the ABC, so “${first}” wins.`],
    );
  }
  return orderQuestion(rng, 'english', ENGLISH_ABC, r < 0.75 ? 'before' : 'gap', (l) => l, 'ABC');
}

function somaliAbc(difficulty: Difficulty, rng: Rng): Question {
  const r = rng();
  const SO = 'Somali alphabet';
  const firstLetter = () => {
    const word = pick(rng, wordsUpTo(SOMALI, difficulty));
    const letter = somaliFirstLetter(word[1]);
    return choiceQuestion(
      rng,
      'somali',
      `somali-abc-first-${word[1]}`,
      `${word[2]} What letter does “${word[1]}” (${word[0]}) start with?`,
      letter,
      others(rng, SOMALI_ABC, letter, 3),
      [
        `${word[1]} starts with ${letter}.`,
        ...(letter.length === 2 ? [`${letter} is two letters written together, but in Somali it counts as one letter.`] : []),
      ],
    );
  };
  if (difficulty === 'beginner') {
    if (r < 0.6) return firstLetter();
    // Vowels
    const vowel = pick(rng, SOMALI_VOWELS);
    const consonants = SOMALI_ABC.filter((l) => !SOMALI_VOWELS.includes(l));
    return choiceQuestion(rng, 'somali', `somali-abc-vowel-${vowel}`, 'Which one is a vowel in Somali?', vowel, others(rng, consonants, '', 3), [
      'The Somali vowels are A, E, I, O and U.',
      'Long vowels are written twice, like aa in “libaax”.',
    ]);
  }
  if (difficulty === 'intermediate') {
    if (r < 0.4) return firstLetter();
    return orderQuestion(rng, 'somali', SOMALI_ABC, r < 0.7 ? 'after' : 'before', (l) => l, SO);
  }
  if (r < 0.25) return firstLetter();
  return orderQuestion(rng, 'somali', SOMALI_ABC, r < 0.5 ? 'before' : 'gap', (l) => l, SO);
}

function arabicAbc(difficulty: Difficulty, rng: Rng): Question {
  const r = rng();
  const AR = 'Arabic alphabet';
  const firstLetter = () => {
    const word = pick(rng, wordsUpTo(ARABIC, difficulty));
    const letter = arabicFirstLetter(word[1]);
    return choiceQuestion(
      rng,
      'arabic',
      `arabic-abc-first-${word[1]}`,
      `${word[2]} Which letter does ${show(word)} (${word[0]}) start with?`,
      arabicLabel(letter),
      others(rng, ARABIC_ABC, letter, 3).map(arabicLabel),
      [`${word[1]} starts with ${arabicLabel(letter)}.`, 'Remember: Arabic is read from right to left ⬅️.'],
    );
  };
  if (difficulty === 'beginner') {
    const entry = pick(rng, ARABIC_LETTERS);
    const [letter, name] = entry;
    const steps = [`${letter} is called “${name}”.`, 'Arabic is read from right to left ⬅️.'];
    if (r < 0.5) {
      return choiceQuestion(rng, 'arabic', `arabic-abc-name-${letter}`, `Which letter is this?   ${letter}`, name, others(rng, ARABIC_LETTERS, entry, 3).map((l) => l[1]), steps);
    }
    return choiceQuestion(rng, 'arabic', `arabic-abc-find-${letter}`, `Which one is the letter “${name}”?`, letter, others(rng, ARABIC_LETTERS, entry, 3).map((l) => l[0]), steps);
  }
  if (difficulty === 'intermediate') {
    if (r < 0.35) return firstLetter();
    return orderQuestion(rng, 'arabic', ARABIC_ABC, r < 0.7 ? 'after' : 'before', arabicLabel, AR);
  }
  if (r < 0.4) return firstLetter();
  return orderQuestion(rng, 'arabic', ARABIC_ABC, r < 0.65 ? 'before' : 'gap', arabicLabel, AR);
}

export function alphabetQuestion(lang: Language, difficulty: Difficulty, rng: Rng): Question {
  if (lang === 'english') return englishAbc(difficulty, rng);
  if (lang === 'somali') return somaliAbc(difficulty, rng);
  return arabicAbc(difficulty, rng);
}

export function languageQuestion(lang: Language, difficulty: Difficulty, rng: Rng, focus: LangFocus = 'both'): Question {
  const letters = focus === 'letters' || (focus === 'both' && rng() < 0.35);
  if (letters) return alphabetQuestion(lang, difficulty, rng);
  return lang === 'english' ? englishQuestion(difficulty, rng) : vocabQuestion(lang, difficulty, rng);
}

/** Exposed for tests. */
export const LANGUAGE_BANKS = { SOMALI, ARABIC, ARABIC_LETTERS, ENGLISH, ENGLISH_SPELLING, SOMALI_ABC, ENGLISH_ABC_WORDS };
