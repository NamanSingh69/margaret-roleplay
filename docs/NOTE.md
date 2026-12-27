# Margaret: design note

**What it is.** A student speaks with Margaret, a fictional resident who does not want a shower. It runs in Chrome or Edge on one computer.

## Design choices

1. **The model finds the words. Code decides what they mean for Margaret.** For each line, one model call says what the student did: asked permission, rushed her, ignored her no. Plain code turns that into trust, and trust into a mood. A second call speaks as Margaret in that mood. She cannot be flattered into a yes by one clever sentence.
2. **Trust is slow to earn and quick to lose.** Repeating a kind phrase stops working. One clumsy line can be repaired, and an apology helps.
3. **A respected no is a good ending.** The tool never treats the shower as the goal. It says Margaret agreed only if she really said yes, and the yes is lost if the student turns harsh.
4. **Distress is checked in code first.** Clear words stop the role play before any model is asked. The model looks for less obvious signs. The message that sends the student to their trainer is fixed text, never written by a model. What the student said at that moment is not marked, quoted or used again.
5. **Feedback comes from fixed rules.** It covers communication, consent and dignity, and quotes only what the student said. A trainer can read and change every sentence.
6. **It pauses when the model does not answer.** Nothing is scored, the student's line is kept, and the page offers to try again. Simple built-in lines are only for the demo without a key.

## Limitations

- No trainer has checked the trust rules, the feedback or the distress words. They were written with an AI coding assistant, and I am not a care professional.
- Missed distress is the most serious risk. This does not replace a trainer in the room.
- The model was tested on 23 lines plus two full talks. An AI assistant wrote the lines and their labels, and similar lines were used while the prompt was being improved. That shows it works. It does not prove how often. See [EVAL.md](EVAL.md).
- Speech recognition can mishear accents, and a wrong word can cost trust. Margaret's voice depends on the computer.
- Chrome may send speech to Google to turn it into text, and the text goes to Google's Gemini. On the free plan Google may use it to improve its products, so real students need a paid plan and an agreement first.
- There is no login. The server answers only to the computer it runs on.

## Cost per session

Measured: a talk of 6 exchanges used about 7,000 tokens in and 440 out, which is **$0.003 (about 30 paise)** at the paid price of Gemini 3.5 Flash-Lite. A 10-minute talk of about 15 exchanges should cost around 1 US cent (an estimate). The voice runs in the browser and costs nothing. The feedback page shows the cost of each talk.

## Next steps

1. Sit with two or three trainers, compare their marks with the tool's on the same recordings, and correct the rules.
2. Test the distress check on many more sentences written by other people.
3. Give the trainer a summary, with the student's consent.
4. Use a better voice, and add more residents and situations, such as refusing medicine or asking to go home.
