# Practise with Margaret

A small voice role play for aged care students. The student speaks with Margaret, a fictional 82-year-old resident with mild memory loss who does not want a shower. A patient student can win her trust. A rushed or forceful one cannot. If the student is struggling, the role play stops and sends them to their trainer. It ends with short feedback on communication, consent and dignity.

## Run it

You need Node 22.18 or newer, and Chrome or Edge for the voice input.

1. `npm install`
2. Set `GEMINI_API_KEY` (a free key from Google AI Studio is enough). Without a key it still runs, with simple word rules in place of the model. They miss threats and distress that the model would hear, so use that only to look around, not with students.
3. `npm start`, then open http://localhost:8790

## What the word rules miss

The word rules are weak, and I want that said plainly. On two sets of invented sentences that were new to them, they caught 34 of 99 distress lines (34%) and 15 of 50 (30%), so they missed about two in three. That was before my latest small fixes, and I have not measured the full sets again. The sentences were written and labelled by an AI model, not said by students, and no care trainer has judged them.

So the rules do not stand in when the model fails. With a key set, a failed call pauses the talk: Margaret does not answer, nothing is marked, the line is kept and the page offers "Try again". The distress words still check that line first, and a line they catch stops the role play as usual. One they miss is read by nothing until the model is back, so a trainer should be close by.

## How it is built

- The browser turns speech into text and reads Margaret's answers aloud (Web Speech API).
- `src/engine` holds the rules: trust, consent, distress, feedback, cost. Plain functions without a model.
- `server` makes two calls per turn to Gemini 3.5 Flash-Lite. The first says what the student's line did. The second speaks as Margaret, in the mood the rules decided.
- Only this computer can reach the server, and the key never goes to the browser.

## Checks

- `npm run ci`: types, 557 tests, build
- `bash scripts/check.sh`: walks the page in a real browser (needs Python with Playwright)
- `npm run eval`: 23 labelled lines and two whole talks against the real model, about 4 minutes. The last result is in [docs/EVAL.md](docs/EVAL.md).

The design choices, limits and cost are in [docs/NOTE.md](docs/NOTE.md).
