'use strict';
(() => {
const $=id=>document.getElementById(id);
const shuffle=a=>{a=[...a];for(let i=a.length-1;i>0;i--){const j=Math.floor(Math.random()*(i+1));[a[i],a[j]]=[a[j],a[i]];}return a;};
// Public-domain tunes, independently encoded as MIDI pitch and beat-length pairs.
const tunes=[
['Twinkle, Twinkle, Little Star','A star shines in the night.',[[60,1],[60,1],[67,1],[67,1],[69,1],[69,1],[67,2],[65,1],[65,1],[64,1],[64,1],[62,1],[62,1],[60,2]]],
['Mary Had a Little Lamb','A little animal follows a child.',[[64,1],[62,1],[60,1],[62,1],[64,1],[64,1],[64,2],[62,1],[62,1],[62,2],[64,1],[67,1],[67,2],[64,1],[62,1],[60,1],[62,1],[64,1],[64,1],[64,1],[64,1],[62,1],[62,1],[64,1],[62,1],[60,2]]],
['Row, Row, Row Your Boat','Imagine floating down a stream.',[[60,1.5],[60,1.5],[60,1],[62,.5],[64,1.5],[64,1],[62,.5],[64,1],[65,.5],[67,3],[72,.5],[72,.5],[72,.5],[67,.5],[67,.5],[67,.5],[64,.5],[64,.5],[64,.5],[60,.5],[60,.5],[60,.5],[67,1],[65,.5],[64,1],[62,.5],[60,3]]],
['Frère Jacques','Someone is sleeping when bells ring.',[[60,1],[62,1],[64,1],[60,1],[60,1],[62,1],[64,1],[60,1],[64,1],[65,1],[67,2],[64,1],[65,1],[67,2],[67,.5],[69,.5],[67,.5],[65,.5],[64,1],[60,1],[67,.5],[69,.5],[67,.5],[65,.5],[64,1],[60,1],[60,1],[55,1],[60,2]]],
['London Bridge Is Falling Down','A bridge needs rebuilding.',[[67,1.5],[69,.5],[67,1],[65,1],[64,1],[65,1],[67,2],[62,1],[64,1],[65,2],[64,1],[65,1],[67,2],[67,1.5],[69,.5],[67,1],[65,1],[64,1],[65,1],[67,2],[62,2],[67,2],[64,1],[60,3]]],
['Ode to Joy','A famous melody by Beethoven.',[[64,1],[64,1],[65,1],[67,1],[67,1],[65,1],[64,1],[62,1],[60,1],[60,1],[62,1],[64,1],[64,1.5],[62,.5],[62,2],[64,1],[64,1],[65,1],[67,1],[67,1],[65,1],[64,1],[62,1],[60,1],[60,1],[62,1],[64,1],[62,1.5],[60,.5],[60,2]]],
['Jingle Bells','Think of a winter sleigh ride.',[[64,1],[64,1],[64,2],[64,1],[64,1],[64,2],[64,1],[67,1],[60,1.5],[62,.5],[64,4],[65,1],[65,1],[65,1],[65,1],[65,1],[64,1],[64,1],[64,.5],[64,.5],[64,1],[62,1],[62,1],[64,1],[62,2],[67,2]]],
['Happy Birthday to You','A special day with candles.',[[60,.75],[60,.25],[62,1],[60,1],[65,1],[64,2],[60,.75],[60,.25],[62,1],[60,1],[67,1],[65,2],[60,.75],[60,.25],[72,1],[69,1],[65,1],[64,1],[62,2],[70,.75],[70,.25],[69,1],[65,1],[67,1],[65,2]]],
['Old MacDonald Had a Farm','A farmer has many animals.',[[67,1],[67,1],[67,1],[62,1],[64,1],[64,1],[62,2],[71,1],[71,1],[69,1],[69,1],[67,2],[62,.5],[62,.5],[67,1],[67,1],[67,1],[62,1],[64,1],[64,1],[62,2]]],
['Brahms’ Lullaby','A gentle song for bedtime.',[[64,.5],[64,.5],[67,1.5],[64,.5],[64,1],[67,2],[64,.5],[67,.5],[72,1],[71,1],[69,1],[69,1],[67,1],[62,.5],[64,.5],[65,1],[62,1],[62,.5],[64,.5],[65,2],[62,.5],[65,.5],[71,.5],[69,.5],[67,1],[71,1],[72,2]]]
].map(([name,clue,notes])=>({name,clue,notes}));
const animals=[
{name:'Dog',clue:'A pet that often wags its tail.',kind:'dog'},
{name:'Cat',clue:'A pet that may purr.',kind:'cat'},
{name:'Bird',clue:'This animal has feathers.',kind:'bird'},
{name:'Cow',clue:'A large farm animal.',kind:'cow'},
{name:'Frog',clue:'This animal often lives near ponds.',kind:'frog'}
];
const everyday=[
{name:'Doorbell',clue:'Someone might be at the door.',kind:'bell'},
{name:'Clock ticking',clue:'It helps us tell time.',kind:'clock'},
{name:'Knocking on a door',clue:'A visitor taps to get attention.',kind:'knock'},
{name:'Running water',clue:'You might hear this while washing hands.',kind:'water'},
{name:'Telephone ringing',clue:'Someone wants to talk to you.',kind:'phone'}
];
const library={melody:tunes,animal:animals,everyday};
let ctx,master,clipBus,runId=0,deck=[],index=0,score=0,answered=false,choices=[],clip=null,mode='melody',level='easy';
function say(message){if($('speech').checked && 'speechSynthesis' in window){speechSynthesis.cancel();const u=new SpeechSynthesisUtterance(message);u.lang='en-US';u.rate=.9;speechSynthesis.speak(u);}}
function status(message,spoken=true){$('status').textContent=message;if(spoken)say(message);}
function stop(){runId++;if(clipBus&&ctx){try{clipBus.gain.cancelScheduledValues(ctx.currentTime);clipBus.gain.setValueAtTime(0,ctx.currentTime);clipBus.disconnect();}catch{}clipBus=null;}if('speechSynthesis' in window)speechSynthesis.cancel();}
async function audio(){if(!ctx){const AC=window.AudioContext||window.webkitAudioContext;if(!AC)throw Error('Audio unavailable');ctx=new AC();master=ctx.createGain();master.connect(ctx.destination);}master.gain.value=Number($('volume').value)/100*.45;await ctx.resume();}
function tone(t,d,f,end=f,type='sine',amp=.3){const o=ctx.createOscillator(),g=ctx.createGain();o.type=type;o.frequency.setValueAtTime(f,t);o.frequency.exponentialRampToValueAtTime(Math.max(20,end),t+d);g.gain.setValueAtTime(0,t);g.gain.linearRampToValueAtTime(amp,t+Math.min(.025,d/4));g.gain.exponentialRampToValueAtTime(.001,t+d);o.connect(g).connect(clipBus);o.start(t);o.stop(t+d+.01);}
function noise(t,d,frequency,amp=.3){const b=ctx.createBuffer(1,Math.ceil(ctx.sampleRate*d),ctx.sampleRate),a=b.getChannelData(0);for(let i=0;i<a.length;i++)a[i]=Math.random()*2-1;const s=ctx.createBufferSource(),f=ctx.createBiquadFilter(),g=ctx.createGain();s.buffer=b;f.type='lowpass';f.frequency.value=frequency;g.gain.setValueAtTime(0,t);g.gain.linearRampToValueAtTime(amp,t+Math.min(.025,d/4));g.gain.exponentialRampToValueAtTime(.001,t+d);s.connect(f).connect(g).connect(clipBus);s.start(t);s.stop(t+d);}
function sound(kind,t,reps){for(let i=0;i<reps;i++){const x=t+i*1.25;switch(kind){
case 'dog':noise(x,.18,1100,.35);tone(x,.19,170,95,'triangle',.23);noise(x+.28,.16,900,.32);break;
case 'cat':tone(x,.65,460,240,'triangle',.36);tone(x+.12,.45,710,470,'sine',.12);break;
case 'bird':for(let j=0;j<3;j++)tone(x+j*.19,.13,1500+j*260,2300,'sine',.19);break;
case 'cow':tone(x,1,125,80,'triangle',.36);tone(x,.9,250,160,'sine',.15);break;
case 'frog':for(let j=0;j<3;j++)tone(x+j*.21,.13,105,65,'sawtooth',.15);break;
case 'bell':tone(x,.55,660,660,'sine',.32);tone(x+.45,.65,523,523,'sine',.32);break;
case 'clock':noise(x,.04,2300,.5);noise(x+.62,.04,1500,.4);break;
case 'knock':for(let j=0;j<3;j++){noise(x+j*.16,.08,400,.5);tone(x+j*.16,.08,110,65,'triangle',.2);}break;
case 'water':noise(x,1.15,1800,.35);for(let j=0;j<4;j++)tone(x+j*.22,.08,500+j*80,260,'sine',.06);break;
case 'phone':for(let j=0;j<2;j++){tone(x+j*.35,.25,440,440,'triangle',.16);tone(x+j*.35,.25,480,480,'sine',.16);}break;
}}}
function setupRound(){stop();answered=false;clip=null;if(index>=deck.length){$('game').hidden=true;$('round').textContent='Great listening!';status('Game complete. You guessed '+score+' out of '+deck.length+'. Thank you for playing!');$('start').focus();return;}
$('round').textContent='Round '+(index+1)+' of '+deck.length;$('score').textContent='Score: '+score;$('game').hidden=false;$('next').hidden=true;for(const id of ['play','clue','hear','skip'])$(id).disabled=false;
const current=deck[index],count={easy:2,medium:3,hard:4}[level];choices=shuffle([current,...shuffle(library[mode].filter(x=>x!==current)).slice(0,count-1)]);$('answers').replaceChildren();for(const item of choices){const b=document.createElement('button');b.type='button';b.textContent=item.name;b.addEventListener('click',()=>finish(item));$('answers').append(b);}status('Round '+(index+1)+'. Press Play sound when ready.');$('play').focus();}
function finish(item){if(answered)return;answered=true;stop();const correct=deck[index];if(item===correct)score++;$('score').textContent='Score: '+score;for(const b of $('answers').children)b.disabled=true;for(const id of ['play','clue','hear','skip'])$(id).disabled=true;$('next').hidden=false;status((item===correct?'Well done! ':item?'Good try! ':'No problem! ')+'The answer is '+correct.name+'. Score: '+score+'.');$('next').focus();}
$('start').addEventListener('click',()=>{mode=$('category').value;level=$('level').value;deck=shuffle(library[mode]);index=0;score=0;setupRound();});
$('next').addEventListener('click',()=>{index++;setupRound();});
$('skip').addEventListener('click',()=>finish(null));
$('stop').addEventListener('click',()=>{stop();status('Audio stopped.',false);});
$('volume').addEventListener('input',()=>{if(master&&ctx)master.gain.setTargetAtTime(Number($('volume').value)/100*.45,ctx.currentTime,.03);});
$('speech').addEventListener('change',()=>{if(!$('speech').checked&&'speechSynthesis' in window)speechSynthesis.cancel();});
$('clue').addEventListener('click',()=>{stop();status('Clue: '+deck[index].clue);});
$('hear').addEventListener('click',()=>{stop();const message='Choices: '+choices.map(x=>x.name).join(', ');status(message,false);if('speechSynthesis' in window){const u=new SpeechSynthesisUtterance(message);u.lang='en-US';u.rate=.9;speechSynthesis.speak(u);}});
$('play').addEventListener('click',async()=>{stop();const token=runId;try{await audio();if(token!==runId||answered)return;clipBus=ctx.createGain();clipBus.connect(master);const t=ctx.currentTime+.07, item=deck[index];let duration;if(mode==='melody'){const beat=.38,limit={easy:12,medium:7,hard:4}[level];if(!clip){let n=item.notes;let total=n.reduce((s,p)=>s+p[1]*beat,0);let start=0;if(level!=='easy'&&total>limit){const starts=n.map((_,i)=>i).filter(i=>n.slice(i).reduce((s,p)=>s+p[1]*beat,0)>=limit);start=starts[Math.floor(Math.random()*starts.length)]||0;}clip=n.slice(start);}let elapsed=0;for(const [pitch,beats] of clip){if(elapsed>=limit)break;const len=Math.min(beats*beat,limit-elapsed);tone(t+elapsed,len*.88,440*Math.pow(2,(pitch-69)/12),440*Math.pow(2,(pitch-69)/12),'triangle',.34);elapsed+=len;}duration=elapsed;}else{const reps={easy:4,medium:3,hard:1}[level];sound(item.kind,t,reps);duration=reps*1.25;}status('Playing sound. Listen carefully.',false);setTimeout(()=>{if(token===runId&&!answered)status('Sound finished. Choose an answer or replay.',false);},Math.ceil((duration+.15)*1000));}catch{status('Sound could not play. Check your browser audio settings or try another browser.');}});
window.addEventListener('pagehide',stop);
})();