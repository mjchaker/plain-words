// All the wording in the app lives here, so it is easy to change.

// Body signs: [id, words, icon]
const SIGNS = [
  ['heart','Heart beating fast','heart-pulse'], ['breath','Short or tight breath','wind'],
  ['tense','Tense muscles or jaw','zap'], ['shaky','Shaky or restless','activity'],
  ['hot','Hot or flushed','thermometer'], ['cold','Cold or numb','snowflake'],
  ['racing','Thoughts racing','brain'], ['foggy','Foggy, hard to think','cloud-fog'],
  ['heavy','Heavy, no energy','battery-low'], ['loud','Sounds feel too loud','ear'],
  ['bright','Lights feel too bright','sun'], ['teary','Close to crying','droplets'],
  ['stomach','Stomach feels wrong','utensils'], ['sleepy','Sleepy or sore eyes','bed'],
  ['light','Light and relaxed','smile'], ['buzzy','Full of energy','sparkles']
];

// Feelings: [id, name on the button, how it reads in a sentence, icon, body signs that sometimes go with it]
const FEELINGS = [
  ['anxious','Anxious','I feel anxious','heart-pulse','heart breath shaky racing stomach tense'],
  ['overwhelmed','Overwhelmed','I feel overwhelmed','waves','loud bright racing foggy tense teary breath'],
  ['angry','Angry','I feel angry','angry','hot tense heart shaky'],
  ['frustrated','Frustrated','I feel frustrated','annoyed','tense hot shaky racing'],
  ['sad','Sad','I feel sad','frown','teary heavy cold foggy'],
  ['lonely','Lonely','I feel lonely','user','heavy teary cold'],
  ['hurt','Hurt by someone','I feel hurt by something that happened','heart','teary stomach heavy'],
  ['embarrassed','Embarrassed','I feel embarrassed','thermometer','hot stomach racing'],
  ['confused','Confused','I feel confused','circle-help','foggy racing'],
  ['tired','Tired','I feel tired','bed','sleepy heavy foggy'],
  ['shutdown','Shut down','I feel shut down','battery-low','cold heavy foggy'],
  ['hungry','Hungry or thirsty','I think I am hungry or thirsty','utensils','stomach shaky foggy heavy'],
  ['pain','In pain or unwell','I feel unwell or in pain','bandage','stomach tense hot cold heavy'],
  ['okay','Okay','I feel okay','meh','light'],
  ['calm','Calm','I feel calm','smile','light'],
  ['happy','Happy','I feel happy','laugh','light buzzy'],
  ['excited','Excited','I feel excited','sparkles','buzzy heart shaky racing'],
  ['unsure','I can’t tell','I can’t tell what I’m feeling, but something is going on','circle-help','']
];
const LEVELS = ['A little','Somewhat','Quite strong','Very strong','Too much'];
const LEVEL_SAY = ['It’s mild.','It’s noticeable.','It’s quite strong.','It’s very strong.','It’s too much right now.'];
const ABOUT = ['Work or study','Family','A friend','A partner or dating','Money','My health','A change of plan','Noise or people','Something I said','Something someone said'];
// Needs: [button, sentence]
const NEEDS = [
  ['Quiet','Some quiet would help.'], ['Time alone','I need some time alone.'],
  ['Someone to listen','Please just listen. I don’t need advice.'], ['Help solving it','I’d like help working out what to do.'],
  ['Company, no talking','I’d like company without talking.'], ['Food or water','I need food or water.'],
  ['Rest','I need to rest.'], ['More time','I need more time before I can talk about it.'],
  ['Clear information','Please tell me exactly what is happening.'], ['Nothing right now','You don’t need to do anything.']
];

const PLACES = [['a','Anywhere'],['w','Work or study'],['f','Friends'],['h','Family'],['s','Appointments and shops'],['d','Dating']];
const MOMENTS = [['start','Start or join in'],['keep','Keep it going'],['unclear','I didn’t understand'],['no','Say no or disagree'],['repair','Fix a mix-up'],['end','Finish or leave']];
// Phrases: [moment, places it suits ("a" = anywhere), words]
const PHRASES = [
  ['start','a','Hi, is now a good time to talk?'],
  ['start','a','Can I join you?'],
  ['start','w','Do you have five minutes? I have a question about a task.'],
  ['start','w','How is your day going?'],
  ['start','f','I saw something that made me think of you.'],
  ['start','f','Do you want to do something together this week?'],
  ['start','h','There’s something I’d like to tell you. You don’t need to fix it.'],
  ['start','s','I have an appointment. My name is '],
  ['start','s','I find it easier if you explain one thing at a time.'],
  ['start','d','I’d like to get to know you better. Would you like to get a coffee?'],
  ['keep','a','What was that like?'],
  ['keep','a','I’m thinking. Please give me a moment.'],
  ['keep','a','I’m listening, even if I’m not looking at you.'],
  ['keep','a','That’s interesting. How did you get into it?'],
  ['keep','w','Which part should I do first?'],
  ['keep','f','I’ve talked about this for a while. What’s new with you?'],
  ['keep','h','How are you feeling about it?'],
  ['keep','s','What happens next?'],
  ['keep','d','What do you like doing when you have a free day?'],
  ['unclear','a','Could you say that another way?'],
  ['unclear','a','Did you mean that as a joke, or seriously?'],
  ['unclear','a','I need that in writing, please.'],
  ['unclear','a','I’m not sure what you want me to do. Can you tell me directly?'],
  ['unclear','w','When exactly do you need this by?'],
  ['unclear','w','What would a finished version look like?'],
  ['unclear','h','Are you upset with me? I can’t tell.'],
  ['unclear','s','Can you write down the main points for me?'],
  ['unclear','d','I’m not good at hints. Can you tell me how you feel?'],
  ['no','a','No, thank you.'],
  ['no','a','I need time to think. I’ll answer you tomorrow.'],
  ['no','a','I see it differently. Can I explain?'],
  ['no','a','Please don’t touch me.'],
  ['no','w','I can’t take that on right now. What should I drop to make room?'],
  ['no','f','I don’t want to go out tonight, but I’d like to see you another day.'],
  ['no','h','I know you want to help. I’d like to do this myself.'],
  ['no','s','I don’t agree to that yet. I want to understand it first.'],
  ['no','d','I’m not comfortable with that. Please stop.'],
  ['no','d','I’m not interested in dating, but thank you for asking.'],
  ['repair','a','I think I came across differently than I meant to.'],
  ['repair','a','I’m sorry. I didn’t realise that would hurt you.'],
  ['repair','a','I interrupted you. Please go on.'],
  ['repair','w','I made a mistake. This is what I’m doing to fix it: '],
  ['repair','f','I didn’t reply because I ran out of energy, not because of you.'],
  ['repair','h','I was overwhelmed earlier. Can we try that conversation again?'],
  ['repair','d','What you said upset me. Can we talk about it?'],
  ['end','a','I’ve enjoyed talking. I’m going to go now.'],
  ['end','a','I need to stop here. Can we carry on another time?'],
  ['end','a','I’m running low on energy, so I’m going to head off.'],
  ['end','w','Thanks, I have what I need. I’ll get started.'],
  ['end','f','I had a good time. Message me when you’re home.'],
  ['end','h','I’m going to my room for a while. I’m not upset with you.'],
  ['end','s','Before I go, can I check I have understood?'],
  ['end','d','Thank you for today. I’d like to go home now.']
];

// Messages on the "I need space" screen: [button, full message]
const SPACE = [
  ['Need quiet','I’m overwhelmed. I need quiet. I’m not ignoring you.'],
  ['Can’t talk','I can’t talk right now. I can still hear you. Please wait.'],
  ['Need to leave','I need to leave this place now. Please don’t stop me.'],
  ['Stay near me','Please stay near me. You don’t need to say anything.'],
  ['One question','Please ask me one yes or no question at a time.']
];
const BACK = 'Thank you for waiting. I’m ready to be around people again.';

// Plan templates: [title, icon, steps]
const TEMPLATES = [
  ['An appointment','stethoscope',['Write down what I want to say or ask','Check the address and how long it takes to get there','Pack ID, phone, headphones and water','Arrive and tell the front desk my name','Wait. I can step outside if it is loud','Ask for the main points in writing','Go home and rest']],
  ['Somewhere new','map-pin',['Look at photos or a map of the place','Choose how I will get there and back','Decide how long I want to stay','Find a quiet spot when I arrive','Do the thing I came for','Leave when I am ready']],
  ['Plans just changed','shuffle',['Pause. I don’t have to answer straight away','Ask what exactly has changed','Write down what is staying the same','Choose the next small thing to do','Tell anyone who needs to know']],
  ['Meeting or interview','briefcase',['Ask who will be there and how long it lasts','Write three things I want to say','Ask for the questions in advance if I would like them','Test the link or plan the journey','Go to the meeting. I can take time before answering','Write down what was agreed','Take a break']],
  ['A phone call','phone',['Write down why I am calling','Write my first sentence','Have my details and a pen ready','Find a quiet place','Make the call','Repeat back what was agreed']],
  ['A social event','users',['Ask who is going and when it ends','Choose clothes that feel comfortable','Decide when I can leave','Agree a signal with someone I trust','Go, and take breaks when I want them','Say goodbye, or send a message later']]
];

// About me card: [id, label, hint]
const ME = [
  ['name','My name',''],
  ['signs','Signs that I’m getting overwhelmed','For example: I go quiet, I pace, I cover my ears'],
  ['helps','What helps me','One thing on each line'],
  ['avoid','Please don’t','One thing on each line'],
  ['talk','The best way to talk with me','For example: be direct, give me time, write it down'],
  ['people','People to contact','Name and phone number, one on each line']
];
