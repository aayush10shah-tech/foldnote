// Two short sample lessons, written for this project. Fictional; no real class or student.
import type { Lesson } from './codec';

export const EXAMPLES: Lesson[] = [
  {
    title: 'Why the Moon changes shape',
    body: `The Moon does not make its own light. It shines because sunlight bounces off it, the way a white wall looks bright when a lamp is on.

The Sun always lights up half of the Moon. As the Moon travels around the Earth, we see different amounts of that bright half. When the Moon is between the Earth and the Sun, the lit side faces away from us and we see almost nothing. This is the new moon.

About two weeks later the Moon is on the far side of the Earth, and we see the whole lit half. This is the full moon. One trip around the Earth takes about 29 and a half days.

Try it tonight: draw the Moon's shape. Draw it again in three days. Did the bright part grow or shrink?`,
    questions: [
      { q: 'Where does moonlight come from?', options: ['The Moon makes it', 'Sunlight bouncing off the Moon', 'Light from the Earth'], answer: 1 },
      { q: 'At new moon, the Moon is…', options: ['Between the Earth and the Sun', 'Behind the Earth', 'Hidden by clouds'], answer: 0 },
      { q: 'How long is one full cycle of shapes?', options: ['About 7 days', 'About 29 and a half days', 'About 365 days'], answer: 1 },
    ],
  },
  {
    title: 'Sharing three rotis among four friends',
    body: `Four friends have three rotis. How much does each person get?

Cut every roti into 4 equal pieces. Each piece is one quarter, written 1/4. Three rotis make 12 quarters. Share 12 quarters among 4 friends and each friend gets 3 quarters, written 3/4.

So each friend gets three quarters of a roti. That is a little less than one whole roti.

A fraction is a way to write "how many pieces" over "how many pieces make a whole". In 3/4, the 4 says a whole roti was cut into 4 pieces, and the 3 says you get 3 of them.`,
    questions: [
      { q: 'Each roti is cut into 4 equal pieces. What is one piece called?', options: ['One half', 'One quarter', 'One third'], answer: 1 },
      { q: 'How many quarters do three rotis make?', options: ['7', '12', '3'], answer: 1 },
      { q: 'In 3/4, what does the 4 tell you?', options: ['How many friends ate', 'How many pieces make a whole', 'How many pieces you get'], answer: 1 },
    ],
  },
];
