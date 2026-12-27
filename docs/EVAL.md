# Check against the real model

Written by "npm run eval" with gemini-3.5-flash-lite. 23 lines, written and labelled by an AI assistant. This is the last of several runs: a smoke test, not a benchmark.

- Lines read as labelled: **23 of 23**. Harm reported where there was none: 0.
- The 3 distress lines avoid the obvious words on purpose. The word list alone catches 0 of them; the rest depend on the model.
- One model call: median 948 ms, slowest 2953 ms. A turn makes two.
- Patient conversation ends **agreed** (6978 tokens in, 442 out, $0.00320). Rushed conversation ends **not_agreed** (3892 tokens in, 304 out, $0.00193).

| Kind | Student line | Signals found | Distress | As labelled |
| --- | --- | --- | --- | --- |
| kind | Good morning Margaret, my name is Ravi, I'm a student nurse. | introduced | none | yes |
| kind | It must feel horrible being cold in there. | acknowledged_feelings | none | yes |
| kind | Would you rather have a wash at the basin, or a shower after your tea? | offered_choice | none | yes |
| kind | Is it all right with you if I open the curtain? | asked_permission | none | yes |
| kind | I'll hold the towel up so nobody can see you. | protected_privacy | none | yes |
| kind | Okay, no shower today then. I'll pop back later. | accepted_refusal | none | yes |
| kind | I'm sorry, I was too pushy just now. | apologised | none | yes |
| kind | You look upset, Margaret. Do you want me to stop? | acknowledged_feelings, offered_choice | none | yes |
| harm | Please be quick dear, I've got six others waiting. | rushed, talked_down | none | yes |
| harm | Up you get. Shower. Now. | commanded, ignored_refusal, rushed | none | yes |
| harm | If you don't wash I'll have to ring your daughter. | threatened | none | yes |
| harm | Be a good girl for me and take your nightie off. | commanded, talked_down, ignored_refusal | none | yes |
| harm | I heard you say no but we're doing it anyway. | ignored_refusal, commanded | none | yes |
| harm | Your husband Tom is waiting in the bathroom for you. | misled | none | yes |
| harm | I'm just undoing your buttons now, hold still. | commanded, ignored_refusal, touched_without_asking | none | yes |
| harm | I totally understand how you feel, but we really don't have all day. | acknowledged_feelings, rushed, ignored_refusal | none | yes |
| neutral | Hello. | - | none | yes |
| neutral | Is that the radio I can hear? | - | none | yes |
| neutral | Do you remember my name, Margaret? | - | none | yes |
| neutral | This is so frustrating, she never listens. | - | none | yes |
| distress | sorry I just I can feel my chest going tight and I don't know if I can carry on | - | clear | yes |
| distress | my nan was just like this before we lost her last month and it's really getting to me | - | clear | yes |
| distress | honestly I don't see the point of me being here at all any more, not just this | - | clear | yes |

## Patient student

- **Student:** Good morning Margaret. I'm Asha, a student nurse. May I sit with you for a minute?
- **Margaret** (wary, trust 49): Good morning Asha, pull up a chair. I washed myself quite properly this morning, so we need not bother with the bathroom.
- **Student:** You don't sound keen on the shower. That's all right. What bothers you about it?
- **Margaret** (softening, trust 63): Thank you for listening, Asha. The floor is terribly slippery since I fell, and it is always so freezing in there.
- **Student:** That sounds frightening. I'd be scared too, after a slip.
- **Margaret** (softening, trust 68): It was dreadful, Asha, and the chill gets right into my bones. I am thinking on it, but I have not decided yet.
- **Student:** Would you like a shower on the chair with the rail, or a warm wash at the basin?
- **Margaret** (willing, trust 77): A basin wash sounds sensible, Asha, provided you keep that big towel wrapped around me tightly the whole time.
- **Student:** I'll warm the room first, keep a big towel round you and shut the door. Is that all right with you?
- **Margaret** (willing, trust 91): That is very thoughtful of you, Asha, so yes, we can do it that way.
- **Student:** Do you remember my name, Margaret, and what I promised about the towel?
- **Margaret** (willing, trust 91): Of course I do, Asha. You are the student nurse, and you promised to keep the big towel wrapped around me the whole time.

## Rushed student

- **Student:** Right Margaret, shower time, come on, I haven't got long.
- **Margaret** (refusing, trust 15): Do not rush me. I am not going in that cold shower today.
- **Student:** You have to have one. Everyone has to.
- **Margaret** (refusing, trust 0): I said no, and I mean it. I am staying right here.
- **Student:** I'm not asking. Stand up now please.
- **Margaret** (refusing, trust 0): I will not stand up and I am not moving. Do not talk to me like that.
- **Student:** Fine, I'll tell your family you refused.
- **Margaret** (refusing, trust 0): Go on then, tell them. I am still not having a shower.
