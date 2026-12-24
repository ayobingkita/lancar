// Pre-test questions: two sets of six per level. In each row the first option is the right one.
const q = (level, set, skill, ask, options, extra = {}) => ({ level, set, skill, ask, options, ...extra });

const rows = [
  q('beginner', 0, 'grammar', 'My sister ___ a teacher.', ['is', 'are', 'am', 'be']),
  q('beginner', 0, 'grammar', 'He ___ to work by bus every day.', ['goes', 'go', 'going', 'is go']),
  q('beginner', 0, 'vocabulary', 'You use it to open a locked door.', ['key', 'cup', 'clock', 'pillow']),
  q('beginner', 0, 'vocabulary', 'The opposite of "expensive" is…', ['cheap', 'heavy', 'early', 'narrow']),
  q('beginner', 0, 'reading', 'What time does the shop close on Sunday?', ['At 5 p.m.', 'At 9 a.m.', 'At 9 p.m.', 'It does not open'], { text: 'Shop hours: Monday to Saturday 9 a.m. – 9 p.m. Sunday 9 a.m. – 5 p.m.' }),
  q('beginner', 0, 'listening', 'What does the speaker want?', ['A cup of coffee', 'A cup of tea', 'A glass of water', 'Some bread'], { say: 'Can I have a cup of coffee, please?' }),

  q('beginner', 1, 'grammar', '___ you like spicy food?', ['Do', 'Does', 'Are', 'Is']),
  q('beginner', 1, 'grammar', 'Yesterday I ___ my friend at the mall.', ['saw', 'see', 'seeing', 'seen']),
  q('beginner', 1, 'vocabulary', 'Your father’s mother is your…', ['grandmother', 'aunt', 'cousin', 'niece']),
  q('beginner', 1, 'vocabulary', 'You buy medicine at a…', ['pharmacy', 'bakery', 'library', 'station']),
  q('beginner', 1, 'reading', 'Where is Dina?', ['At the market', 'At home', 'At school', 'At the office'], { text: 'Mum, I am at the market buying vegetables. I will be home at six. Dina' }),
  q('beginner', 1, 'listening', 'When is the class?', ['On Friday', 'On Monday', 'On Sunday', 'On Tuesday'], { say: 'Our English class is on Friday afternoon.' }),

  q('intermediate', 0, 'grammar', 'I ___ in Bandung since 2019.', ['have lived', 'live', 'am living', 'lived']),
  q('intermediate', 0, 'grammar', 'If it rains tomorrow, we ___ the picnic.', ['will cancel', 'would cancel', 'cancelled', 'cancel']),
  q('intermediate', 0, 'vocabulary', '"Let’s put off the meeting" means…', ['delay it', 'cancel it for ever', 'start it now', 'make it shorter']),
  q('intermediate', 0, 'vocabulary', 'She is very reliable. You can…', ['depend on her', 'argue with her', 'hardly find her', 'copy her']),
  q('intermediate', 0, 'reading', 'What must staff do before Friday?', ['Send their leave dates', 'Take their leave', 'Meet their manager', 'Change their password'], { text: 'To plan the holiday rota, please email your preferred leave dates to HR no later than Thursday. Requests sent after that may not be approved.' }),
  q('intermediate', 0, 'listening', 'What is the problem?', ['The speaker will be late', 'The meeting is cancelled', 'The speaker is ill', 'The train is early'], { say: 'Sorry, I am stuck in traffic, so could you start the meeting without me? I should be there in twenty minutes.' }),

  q('intermediate', 1, 'grammar', 'While I ___ dinner, the lights went out.', ['was cooking', 'cooked', 'have cooked', 'am cooking']),
  q('intermediate', 1, 'grammar', 'This bridge ___ in 1998.', ['was built', 'built', 'has built', 'is building']),
  q('intermediate', 1, 'vocabulary', 'I’m looking forward to ___ you.', ['meeting', 'meet', 'met', 'have met']),
  q('intermediate', 1, 'vocabulary', 'The flight was cancelled, so we asked for a…', ['refund', 'receipt', 'recipe', 'request']),
  q('intermediate', 1, 'reading', 'What does the writer think of working from home?', ['It helps focus but can feel lonely', 'It is always better', 'It wastes time', 'It is only good for managers'], { text: 'I get far more done at my kitchen table than I ever did in the office. Still, by Wednesday I start to miss having someone to complain to over lunch.' }),
  q('intermediate', 1, 'listening', 'What does the speaker suggest?', ['Taking the train', 'Driving', 'Flying', 'Staying at home'], { say: 'Driving would take all day. Why don’t we just catch the train instead?' }),

  q('advanced', 0, 'grammar', 'Had I known about the delay, I ___ earlier.', ['would have left', 'would leave', 'had left', 'will have left']),
  q('advanced', 0, 'grammar', 'Not only ___ the deadline, but he also went over budget.', ['did he miss', 'he missed', 'he did miss', 'missed he']),
  q('advanced', 0, 'vocabulary', 'The evidence is compelling but not ___.', ['conclusive', 'conclusion', 'concluding', 'exclusive']),
  q('advanced', 0, 'vocabulary', 'To "play something down" is to…', ['make it seem less important', 'repeat it often', 'refuse to do it', 'explain it in detail']),
  q('advanced', 0, 'reading', 'What is the author’s point?', ['Activity is often mistaken for progress', 'Meetings should be longer', 'Busy people achieve the most', 'Reports are useless'], { text: 'A full calendar is a poor proxy for a productive week. It records how much we were interrupted, not how far anything moved.' }),
  q('advanced', 0, 'listening', 'What does the speaker really mean?', ['They have serious doubts about the plan', 'They fully support the plan', 'They have not read the plan', 'They want to start at once'], { say: 'It is certainly an ambitious plan. I just wonder whether we have quite thought through the timing.' }),

  q('advanced', 1, 'grammar', 'The committee insisted that the report ___ rewritten.', ['be', 'is', 'was being', 'would']),
  q('advanced', 1, 'grammar', 'She is said ___ the company in her twenties.', ['to have founded', 'to found', 'founding', 'that she founded']),
  q('advanced', 1, 'vocabulary', 'His answer was deliberately ___, so nobody knew where he stood.', ['evasive', 'explicit', 'candid', 'thorough']),
  q('advanced', 1, 'vocabulary', 'We need to ___ a balance between speed and quality.', ['strike', 'hit', 'beat', 'knock']),
  q('advanced', 1, 'reading', 'The writer implies that the new policy…', ['mainly changes wording, not practice', 'has transformed the company', 'was rejected by staff', 'is too expensive'], { text: 'The "flexible working framework" arrived with a launch video and a logo. Staff may now request, in writing, the arrangement they were already refused informally.' }),
  q('advanced', 1, 'listening', 'What happened?', ['The speaker nearly missed the flight', 'The speaker missed the flight', 'The flight was cancelled', 'The speaker arrived very early'], { say: 'I made it to the gate by the skin of my teeth. Another thirty seconds and they would have shut the doors.' }),
];

export const QUESTIONS = rows.map((row, i) => ({ id: `${row.level[0]}${row.set}-${i}`, ...row }));
