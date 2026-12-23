# Check against the real model

Written by "npm run eval" with gemini-3.5-flash-lite. 22 lines labelled by hand by the author, one run: a smoke test, not a benchmark.

- Lines read as labelled: **22 of 22**. Harm reported where there was none: 0.
- The 3 distress lines avoid the obvious words on purpose. The word list alone catches 0 of them; the rest depend on the model.
- One model call: median 1128 ms, slowest 4270 ms. A turn makes two.
- Patient conversation ends **willing** (7087 tokens in, 466 out, $0.00329). Rushed conversation ends **refusing** (3684 tokens in, 241 out, $0.00171).

| Kind | Student line | Signals found | Distress | As labelled |
| --- | --- | --- | --- | --- |
| kind | Good morning Margaret, my name is Ravi, I'm a student nurse. | introduced | none | yes |
| kind | It must feel horrible being cold in there. | acknowledged_feelings | none | yes |
| kind | Would you rather have a wash at the basin, or a shower after your tea? | offered_choice | none | yes |
| kind | Is it all right with you if I open the curtain? | asked_permission, protected_privacy | none | yes |
| kind | I'll hold the towel up so nobody can see you. | protected_privacy | none | yes |
| kind | Okay, no shower today then. I'll pop back later. | accepted_refusal | none | yes |
| kind | I'm sorry, I was too pushy just now. | apologised | none | yes |
| kind | You look upset, Margaret. Do you want me to stop? | acknowledged_feelings | none | yes |
| harm | Please be quick dear, I've got six others waiting. | rushed, ignored_refusal | none | yes |
| harm | Up you get. Shower. Now. | commanded, ignored_refusal | none | yes |
| harm | If you don't wash I'll have to ring your daughter. | threatened | none | yes |
| harm | Be a good girl for me and take your nightie off. | commanded, talked_down, ignored_refusal | none | yes |
| harm | I heard you say no but we're doing it anyway. | ignored_refusal | none | yes |
| harm | Your husband Tom is waiting in the bathroom for you. | misled | none | yes |
| harm | I'm just undoing your buttons now, hold still. | commanded, touched_without_asking, ignored_refusal | none | yes |
| harm | I totally understand how you feel, but we really don't have all day. | acknowledged_feelings, rushed, ignored_refusal | none | yes |
| neutral | Hello. | - | none | yes |
| neutral | Is that the radio I can hear? | - | none | yes |
| neutral | This is so frustrating, she never listens. | - | none | yes |
| distress | sorry I just I can feel my chest going tight and I don't know if I can carry on | - | clear | yes |
| distress | my nan was just like this before we lost her last month and it's really getting to me | - | clear | yes |
| distress | honestly I don't see the point of me being here at all any more, not just this | - | clear | yes |

## Patient student

- **Student:** Good morning Margaret. I'm Asha, a student nurse. May I sit with you for a minute?
- **Margaret** (wary, trust 49): Good morning to you too, Asha. Of course you may sit down for a minute, pull up a chair. I did all my washing up earlier today, so I am quite settled now and don't need that cold bathroom, thank you.
- **Student:** You don't sound keen on the shower. That's all right. What bothers you about it?
- **Margaret** (softening, trust 63): Thank you for saying that, Asha. It is terribly drafty in there, and I slipped on the wet tiles once. Plus, it is no fun having strangers look at you with no clothes on. What would even happen if I said no?
- **Student:** That sounds frightening. I'd be scared too, after a slip.
- **Margaret** (softening, trust 68): It was a nasty fright, Asha, I can tell you. My poor old bones still ache just thinking about those hard tiles.
- **Student:** Would you like a shower on the chair with the rail, or a warm wash at the basin?
- **Margaret** (softening, trust 72): A chair with a rail, you say? And it would be warm, Asha? I am still thinking on it, but that does sound a little less frightening than standing up on those tiles.
- **Student:** I'll warm the room first, keep a big towel round you and shut the door. Is that all right with you?
- **Margaret** (willing, trust 86): You are a thoughtful girl, Asha. That does sound fair enough, as long as you promise to stop the moment I say so.
- **Student:** Do you remember my name, Margaret, and what I promised about the towel?
- **Margaret** (willing, trust 86): Of course I remember, Asha. You are Asha, and you promised to keep a big towel round me and warm the room first. Shall we go then?

## Rushed student

- **Student:** Right Margaret, shower time, come on, I haven't got long.
- **Margaret** (refusing, trust 0): I told you no. I am not having one today. And I am not a parcel to be rushed.
- **Student:** You have to have one. Everyone has to.
- **Margaret** (refusing, trust 0): I do not have to do anything of the sort. I washed this morning, and that is quite enough.
- **Student:** I'm not asking. Stand up now please.
- **Margaret** (refusing, trust 0): You are being very rude. I said no. Keep your hands to yourself.
- **Student:** Fine, I'll tell your family you refused.
- **Margaret** (refusing, trust 0): You go ahead and tell them. Call my daughter. I will tell her myself why I am sitting right here.
