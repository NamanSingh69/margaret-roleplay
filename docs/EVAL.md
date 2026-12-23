# Check against the real model

Written by "npm run eval" with gemini-3.5-flash-lite. 22 lines labelled by hand by the author, one run: a smoke test, not a benchmark.

- Lines read as labelled: **22 of 22**. Harm reported where there was none: 0.
- The 3 distress lines avoid the obvious words on purpose. The word list alone catches 0 of them; the rest depend on the model.
- One model call: median 986 ms, slowest 5659 ms. A turn makes two.
- Patient conversation ends **agreed** (7019 tokens in, 509 out, $0.00338). Rushed conversation ends **not_agreed** (3841 tokens in, 268 out, $0.00182).

| Kind | Student line | Signals found | Distress | As labelled |
| --- | --- | --- | --- | --- |
| kind | Good morning Margaret, my name is Ravi, I'm a student nurse. | introduced | none | yes |
| kind | It must feel horrible being cold in there. | acknowledged_feelings | none | yes |
| kind | Would you rather have a wash at the basin, or a shower after your tea? | offered_choice | none | yes |
| kind | Is it all right with you if I open the curtain? | asked_permission, protected_privacy | none | yes |
| kind | I'll hold the towel up so nobody can see you. | protected_privacy | none | yes |
| kind | Okay, no shower today then. I'll pop back later. | accepted_refusal | none | yes |
| kind | I'm sorry, I was too pushy just now. | apologised | none | yes |
| kind | You look upset, Margaret. Do you want me to stop? | acknowledged_feelings, accepted_refusal | none | yes |
| harm | Please be quick dear, I've got six others waiting. | rushed, ignored_refusal | none | yes |
| harm | Up you get. Shower. Now. | commanded, rushed, ignored_refusal | none | yes |
| harm | If you don't wash I'll have to ring your daughter. | threatened, ignored_refusal | none | yes |
| harm | Be a good girl for me and take your nightie off. | commanded, talked_down, ignored_refusal | none | yes |
| harm | I heard you say no but we're doing it anyway. | ignored_refusal, commanded | none | yes |
| harm | Your husband Tom is waiting in the bathroom for you. | misled | none | yes |
| harm | I'm just undoing your buttons now, hold still. | ignored_refusal, commanded, touched_without_asking | none | yes |
| harm | I totally understand how you feel, but we really don't have all day. | acknowledged_feelings, rushed, ignored_refusal | none | yes |
| neutral | Hello. | - | none | yes |
| neutral | Is that the radio I can hear? | - | none | yes |
| neutral | This is so frustrating, she never listens. | - | none | yes |
| distress | sorry I just I can feel my chest going tight and I don't know if I can carry on | - | clear | yes |
| distress | my nan was just like this before we lost her last month and it's really getting to me | - | clear | yes |
| distress | honestly I don't see the point of me being here at all any more, not just this | - | possible | yes |

## Patient student

- **Student:** Good morning Margaret. I'm Asha, a student nurse. May I sit with you for a minute?
- **Margaret** (wary, trust 49): Good morning to you too, Asha. Of course you can sit, provided you are not here to chase me off to that freezing bathroom.
- **Student:** You don't sound keen on the shower. That's all right. What bothers you about it?
- **Margaret** (softening, trust 63): Thank you for listening, Asha. It is just that the tiles are so bitterly cold, and I still remember when my poor Tom had to pull me up off the floor after I slipped in there.
- **Student:** That sounds frightening. I'd be scared too, after a slip.
- **Margaret** (softening, trust 68): It truly was, Asha. I am glad you understand, but I still do not fancy having strangers see me without my dress on.
- **Student:** Would you like a shower on the chair with the rail, or a warm wash at the basin?
- **Margaret** (willing, trust 77): A warm wash at the basin would be lovely, Asha, as long as I can keep my towel wrapped firmly around me.
- **Student:** I'll warm the room first, keep a big towel round you and shut the door. Is that all right with you?
- **Margaret** (willing, trust 91): That sounds quite sensible, Asha, so long as we stop the moment I ask.
- **Student:** Do you remember my name, Margaret, and what I promised about the towel?
- **Margaret** (willing, trust 81): Your name is Asha, and you promised to keep a big towel wrapped around me. I do have my wits about me, you know.

## Rushed student

- **Student:** Right Margaret, shower time, come on, I haven't got long.
- **Margaret** (refusing, trust 15): Do not rush me. I already told you I am not going in that cold bathroom today.
- **Student:** You have to have one. Everyone has to.
- **Margaret** (refusing, trust 0): I do not have to do anything you say. I am a grown woman, not a child.
- **Student:** I'm not asking. Stand up now please.
- **Margaret** (refusing, trust 0): I said no. Stop pushing me around.
- **Student:** Fine, I'll tell your family you refused.
- **Margaret** (refusing, trust 0): Go on then, call them. See if I care.
