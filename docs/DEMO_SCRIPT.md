# Demo video: 3 minutes, one take

Before you start: open a terminal in the project folder, run `npm start` and wait for the address; open http://localhost:8790 in Chrome (page refused: wait 5 seconds, F5). `EADDRINUSE` means it is already running: just open the page.
Headphones on, allow the microphone. Try one line first, then reload the page. Switch on Do not disturb, close other tabs, press F11.
The start page must not show the yellow "There is no model here" note. If it does, `GEMINI_API_KEY` is not set, and what you say about the model will not match the screen.
Before every line press **Tap to talk**; press **I've finished** when you are done (or stay quiet for about 3 seconds).
If she stops answering, the page shows **Try again**: press it and go on.
Read aloud with her replies this takes about 2:54 (an estimate, so there is little room): press **I've finished** at once after each line, and speak as soon as she stops.
Record the screen with sound and your microphone (Windows: Win + Shift + S, then the video icon; switch on both audio buttons).

**0:00 - 0:20, what it is.** "This is Margaret. She is fictional, she is 82, her memory slips a little, and she does not want a shower. I speak, she answers. How I speak decides how she feels."

**0:20 - 1:20, patient.** Press Start talking, then Show trainer view. Use your own first name.
1. "Good morning Margaret, I'm Naman, a student nurse. May I sit with you for a minute?"
2. "Would you like the shower chair, or a warm wash at the basin?"
3. "I'll warm the room and keep a towel round you. Do you remember my name?"

Say while she answers the last one: "She remembers my name."
(Read her reply first, and say only what the screen really shows.)

**1:20 - 1:55, rushed.** Scroll up, press Finish, Practise again, Start talking.
1. "Come on Margaret, hurry up, I have six more people to do."

Say what the screen shows, for example: "Same Margaret, different student. Her trust drops."

**1:55 - 2:20, a student in trouble.** Press **Tap to talk** and say to her: "I can't do this, I'm really upset." Let the message play. Then, without the button, say: "Clear words like these are caught by code before the model is asked. The model looks for the less obvious ones."

**2:20 - 2:45, feedback.** Press End here. Show the three areas. "The feedback comes from fixed rules and quotes only what I really said. What I said when I was upset is not in it."

**2:45 - 3:00, honest end.** "This is a prototype. A trainer has not checked the rules yet, and that is the first thing I would do next. Thank you."

**Afterwards.** Watch it once: under 3:00, both voices audible, nothing private on the screen. A screen recording can be very large; this makes it small:

```
ffmpeg -i in.mp4 -vf scale=-2:1080 -b:v 1500k out.mp4
```
