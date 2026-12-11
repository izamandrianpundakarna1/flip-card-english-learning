(function (global) {
  'use strict';

  const TOPIC_ICONS = {
    routine: `<svg width="40" height="40" viewBox="0 0 40 40" fill="none" aria-hidden="true">
      <rect x="6" y="8" width="28" height="26" rx="5" fill="#FFFFFF" stroke="#174E8A" stroke-width="2.2"/>
      <path d="M6 15H34" stroke="#174E8A" stroke-width="2.2"/>
      <path d="M13 5V11M27 5V11" stroke="#0D6B63" stroke-width="2.4" stroke-linecap="round"/>
      <circle cx="15" cy="22" r="2.2" fill="#0D6B63"/>
      <circle cx="25" cy="22" r="2.2" fill="#0D6B63"/>
      <rect x="13" y="27" width="14" height="3" rx="1.5" fill="#F6C431"/>
    </svg>`,
    trap: `<svg width="40" height="40" viewBox="0 0 40 40" fill="none" aria-hidden="true">
      <rect x="5" y="7" width="22" height="17" rx="4" fill="#FFFFFF" stroke="#174E8A" stroke-width="2.2"/>
      <path d="M13.5 13.2C13.5 11.7 14.7 10.6 16.1 10.6C17.6 10.6 18.6 11.6 18.6 12.9C18.6 14 17.7 14.6 16.8 15.2C16.2 15.6 16 16 16 16.8" stroke="#0D6B63" stroke-width="2.2" stroke-linecap="round"/>
      <circle cx="16" cy="20" r="1.4" fill="#0D6B63"/>
      <rect x="17" y="18" width="18" height="15" rx="4" fill="#F6C431" stroke="#174E8A" stroke-width="2.2"/>
      <path d="M22 25.5H30" stroke="#122132" stroke-width="2.4" stroke-linecap="round"/>
    </svg>`,
    now: `<svg width="40" height="40" viewBox="0 0 40 40" fill="none" aria-hidden="true">
      <circle cx="20" cy="22" r="12" fill="#FFFFFF" stroke="#174E8A" stroke-width="2.2"/>
      <path d="M16 6H24M20 6V10" stroke="#0D6B63" stroke-width="2.4" stroke-linecap="round"/>
      <path d="M20 22V15.5M20 22L25.5 25" stroke="#0D6B63" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round"/>
      <circle cx="20" cy="22" r="2.2" fill="#F6C431"/>
    </svg>`,
    stative: `<svg width="40" height="40" viewBox="0 0 40 40" fill="none" aria-hidden="true">
      <circle cx="20" cy="20" r="13" fill="#FFFFFF" stroke="#174E8A" stroke-width="2.2"/>
      <path d="M13 20H27" stroke="#0D6B63" stroke-width="2.6" stroke-linecap="round"/>
      <path d="M15.5 14.5C17 13 23 13 24.5 14.5" stroke="#174E8A" stroke-width="2" stroke-linecap="round"/>
      <circle cx="20" cy="26" r="2.6" fill="#F6C431" stroke="#122132" stroke-width="1.4"/>
    </svg>`,
    contrast: `<svg width="40" height="40" viewBox="0 0 40 40" fill="none" aria-hidden="true">
      <rect x="5" y="9" width="14" height="22" rx="3.5" fill="#FFFFFF" stroke="#174E8A" stroke-width="2.2"/>
      <circle cx="12" cy="16" r="2" fill="#174E8A"/>
      <circle cx="12" cy="24" r="2" fill="#174E8A"/>
      <rect x="21" y="9" width="14" height="22" rx="3.5" fill="#F6C431" stroke="#174E8A" stroke-width="2.2"/>
      <path d="M25 20L27.5 22.5L31.5 17.5" stroke="#122132" stroke-width="2.3" stroke-linecap="round" stroke-linejoin="round"/>
    </svg>`
  };

  const CARDS = [
    {
      id: 1,
      label: 'Card 1',
      indexTag: '01',
      hint: 'Daily Routines & Verb Endings',
      iconKey: 'routine',
      title: 'Simple Present: Daily Routines & -s/-es Agreement',
      rule: 'Use Simple Present for repeated actions, daily habits, and routines. Add -s, -es, or -ies to the verb when the subject is third-person singular (He, She, It, or a singular name).',
      formula: 'Subject + Base Verb (V1) OR He/She/It + Verb (-s/-es/-ies)',
      signals: ['always', 'usually', 'often', 'sometimes', 'every day'],
      example: 'She usually walks to campus every morning.',
      questions: [
        {
          id: 'c1-q1',
          sentence: 'Raka always _______ his laptop before entering the coding laboratory.',
          options: ['check', 'checking', 'checks', 'is checking'],
          correct: 'checks',
          explanation: "The correct answer is 'checks'. The signal word 'always' shows a daily habit, and 'Raka' is a third-person singular subject (He), which requires adding '-s' to the verb."
        },
        {
          id: 'c1-q2',
          sentence: 'My classmates and I usually _______ in the campus library after morning lectures.',
          options: ['studies', 'study', 'are studying', 'studying'],
          correct: 'study',
          explanation: "The correct answer is 'study'. 'Usually' signals a regular routine in Simple Present, and the plural subject 'My classmates and I' (We) uses the base verb without '-s'."
        },
        {
          id: 'c1-q3',
          sentence: 'Alya _______ her English vocabulary notes every night before sleeping.',
          options: ['review', 'reviews', 'is reviewing', 'reviewing'],
          correct: 'reviews',
          explanation: "The correct answer is 'reviews'. 'Every night' indicates a regular habit, and 'Alya' is a third-person singular subject (She), so we add '-s' to the verb."
        },
        {
          id: 'c1-q4',
          sentence: 'The campus shuttle bus _______ students from the main gate every 15 minutes.',
          options: ['pick up', 'picking up', 'picks up', 'is picking up'],
          correct: 'picks up',
          explanation: "The correct answer is 'picks up'. 'Every 15 minutes' describes a repeated routine, and 'The campus shuttle bus' is a singular subject (It), requiring '-s' on 'pick'."
        }
      ]
    },
    {
      id: 2,
      label: 'Card 2',
      indexTag: '02',
      hint: 'Questions & Negative Traps',
      iconKey: 'trap',
      title: 'Simple Present: The Do / Does Question & Negative Trap',
      rule: "In negative sentences and questions, use do/don't or does/doesn't, and ALWAYS return the main verb to its base form (V1), never add -s to the main verb!",
      formula: "Do/Does + Subject + Base Verb (V1)? | Subject + don't/doesn't + Base Verb (V1)",
      signals: ['do', 'does', "don't", "doesn't"],
      example: 'Does she know the answer? (NOT: Does she knows)',
      questions: [
        {
          id: 'c2-q1',
          sentence: '_______ your lecturer _______ extra points for creative digital projects?',
          options: ['Does / gives', 'Do / give', 'Does / give', 'Is / giving'],
          correct: 'Does / give',
          explanation: "The correct answer is 'Does / give'. Because 'your lecturer' is singular, we use 'Does', and the main verb must return to its base form ('give') without '-s'."
        },
        {
          id: 'c2-q2',
          sentence: 'Nadia _______ coffee because it makes her feel dizzy during class.',
          options: ["don't drink", "doesn't drinks", "isn't drinking", "doesn't drink"],
          correct: "doesn't drink",
          explanation: "The correct answer is 'doesn't drink'. For a singular subject ('Nadia'), negative Simple Present uses 'doesn't' followed by the base verb ('drink') without '-s'."
        },
        {
          id: 'c2-q3',
          sentence: '_______ your teammates _______ the presentation slides before the exhibition starts?',
          options: ['Does / checks', 'Do / check', 'Do / checks', 'Are / check'],
          correct: 'Do / check',
          explanation: "The correct answer is 'Do / check'. 'Your teammates' is plural so we use 'Do', and the main verb must remain in its base form ('check') without '-s'."
        },
        {
          id: 'c2-q4',
          sentence: 'Our group _______ physical paper cards because we chose the digital web format.',
          options: ["don't uses", "doesn't uses", "isn't use", "doesn't use"],
          correct: "doesn't use",
          explanation: "The correct answer is 'doesn't use'. 'Our group' is treated as a singular unit (It) so we use 'doesn't', and the verb 'use' stays in its base form without '-s'."
        }
      ]
    },
    {
      id: 3,
      label: 'Card 3',
      indexTag: '03',
      hint: 'Happening Right Now & -ing',
      iconKey: 'now',
      title: 'Present Continuous: Happening Right Now & -ing Spelling',
      rule: 'Use Present Continuous for actions happening at the exact moment of speaking. Watch -ing spelling: drop silent -e (write → writing) and double the final consonant for short CVC verbs (run → running).',
      formula: 'Subject + am / is / are + Verb-ing',
      signals: ['now', 'right now', 'at the moment', 'Look!', 'Listen!'],
      example: 'Look! The students are presenting their project right now.',
      questions: [
        {
          id: 'c3-q1',
          sentence: 'Look at the athletes on the field! They _______ very fast toward the goal.',
          options: ['is runing', 'are running', 'are runing', 'run'],
          correct: 'are running',
          explanation: "The correct answer is 'are running'. 'Look!' signals an action happening right now (Present Continuous), and one-syllable CVC verbs like 'run' double the final consonant ('-nn-') before '-ing'."
        },
        {
          id: 'c3-q2',
          sentence: 'Please lower your voice; the team leader _______ the presentation script right now.',
          options: ['writes', 'is writeing', 'is writing', 'are writing'],
          correct: 'is writing',
          explanation: "The correct answer is 'is writing'. 'Right now' indicates an ongoing action at this exact moment, and verbs ending in silent '-e' ('write') drop the '-e' before adding '-ing'."
        },
        {
          id: 'c3-q3',
          sentence: 'Listen! Someone _______ on the classroom door while we are practicing.',
          options: ['knocks', 'is knocking', 'are knocking', 'knocking'],
          correct: 'is knocking',
          explanation: "The correct answer is 'is knocking'. 'Listen!' is a clue that the action is happening right now, and 'Someone' takes the singular auxiliary 'is' plus '-ing'."
        },
        {
          id: 'c3-q4',
          sentence: 'At the moment, the students _______ together in front of the projector screen.',
          options: ['are sitting', 'is siting', 'are siting', 'sit'],
          correct: 'are sitting',
          explanation: "The correct answer is 'are sitting'. 'At the moment' signals Present Continuous, and one-syllable CVC verbs like 'sit' double the final consonant ('-tt-') before '-ing'."
        }
      ]
    },
    {
      id: 4,
      label: 'Card 4',
      indexTag: '04',
      hint: 'Stative Verbs (No -ing!)',
      iconKey: 'stative',
      title: 'The Stative Verbs Trap (No -ing!)',
      rule: 'Stative verbs describe feelings, thoughts, senses, or possession (know, understand, want, believe, need, like). They do NOT take -ing, even when the sentence has the word "now"!',
      formula: 'Subject + Base Verb / -s (Use Simple Present instead of -ing)',
      signals: ['know', 'understand', 'want', 'believe', 'need', 'like'],
      example: 'I understand the grammar rule now. (NOT: I am understanding)',
      questions: [
        {
          id: 'c4-q1',
          sentence: 'Can you repeat that example? I still _______ how this grammar rule works.',
          options: ['am not understanding', 'not understand', "don't understand", "isn't understanding"],
          correct: "don't understand",
          explanation: "The correct answer is 'don't understand'. 'Understand' is a stative verb describing a mental state, so it cannot take '-ing' even when talking about right now."
        },
        {
          id: 'c4-q2',
          sentence: 'Bagas _______ a stronger laptop right now because his old one is too slow for coding.',
          options: ['is wanting', 'want', 'wants', 'wanting'],
          correct: 'wants',
          explanation: "The correct answer is 'wants'. 'Want' is a stative verb expressing desire/need, so it stays in the Simple Present form ('wants') despite the clue 'right now'."
        },
        {
          id: 'c4-q3',
          sentence: 'Look at that QR code on the table—I _______ it opens the mobile version of our game.',
          options: ['am believing', 'believe', 'believing', 'is believing'],
          correct: 'believe',
          explanation: "The correct answer is 'believe'. 'Believe' is a stative verb expressing an opinion or thought, so it never takes '-ing' even when reacting to something right now."
        },
        {
          id: 'c4-q4',
          sentence: 'Right now, Sarah _______ a reliable internet connection to test her web prototype.',
          options: ['is needing', 'need', 'needs', 'needing'],
          correct: 'needs',
          explanation: "The correct answer is 'needs'. 'Need' is a stative verb describing necessity, so it uses Simple Present ('needs' for singular 'Sarah') instead of Present Continuous."
        }
      ]
    },
    {
      id: 5,
      label: 'Card 5',
      indexTag: '05',
      hint: 'Habit vs. Happening Now',
      iconKey: 'contrast',
      title: 'Contrast Challenge: Habit vs. Happening Right Now',
      rule: 'Contrast both tenses in one sentence: use Simple Present for a regular habit/routine, and use Present Continuous for a temporary exception happening right now or today.',
      formula: 'Routine (V1 / -s) + but today/now + Exception (am/is/are + Verb-ing)',
      signals: ['usually ... but today', 'normally ... but this week'],
      example: 'He usually walks to campus, but today he is taking the bus.',
      questions: [
        {
          id: 'c5-q1',
          sentence: 'Dimas usually _______ black coffee in the morning, but today he _______ green tea instead.',
          options: ['is drinking / drinks', 'drinks / is drinking', 'drink / is drinking', 'drinks / drinks'],
          correct: 'drinks / is drinking',
          explanation: "The correct answer is 'drinks / is drinking'. The first clause is a regular habit ('usually' → Simple Present), while the second clause is a temporary exception happening 'today' (Present Continuous)."
        },
        {
          id: 'c5-q2',
          sentence: 'We normally _______ physical flashcards in class, but this week we _______ a web game for our exam.',
          options: ['are using / build', 'uses / are building', 'use / are building', 'use / build'],
          correct: 'use / are building',
          explanation: "The correct answer is 'use / are building'. 'Normally' indicates a routine (Simple Present: 'use'), whereas 'this week' signals a temporary project in progress (Present Continuous: 'are building')."
        },
        {
          id: 'c5-q3',
          sentence: 'Tari usually _______ to campus by motorcycle, but today she _______ with her friend.',
          options: ['is going / rides', 'goes / is riding', 'go / is riding', 'goes / rides'],
          correct: 'goes / is riding',
          explanation: "The correct answer is 'goes / is riding'. 'Usually' signals a regular habit (Simple Present: 'goes' for 'Tari'), while 'today' marks a temporary exception (Present Continuous: 'is riding')."
        },
        {
          id: 'c5-q4',
          sentence: "The lecturer normally _______ the theory first, but right now she _______ each group's booth.",
          options: ['explains / is visiting', 'is explaining / visits', 'explain / is visiting', 'explains / visits'],
          correct: 'explains / is visiting',
          explanation: "The correct answer is 'explains / is visiting'. 'Normally' describes a routine (Simple Present: 'explains'), whereas 'right now' shows an action in progress (Present Continuous: 'is visiting')."
        }
      ]
    }
  ];

  global.CARD_CHALLENGE_DATA = {
    CARDS: CARDS,
    TOPIC_ICONS: TOPIC_ICONS
  };
})(window);