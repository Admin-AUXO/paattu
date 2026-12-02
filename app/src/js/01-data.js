const SONGS = window.__SONGS;
const DET = s=>(window.__DETAILS||{})[s.id]||{};
function loadDetails(){if(window.__DETAILS)return Promise.resolve();if(!window.__DETAILS_URL)return Promise.resolve();return (window.__detP||(window.__detP=fetch(window.__DETAILS_URL).then(r=>r.json()).then(d=>{window.__DETAILS=d}).catch(()=>{window.__detP=null})))}
const LANGS = ['Tamil','Telugu','Malayalam','Hindi','Urdu/Punjabi','English','Arabic','World','Sanskrit','Instrumental'];
const LGLYPH = {Tamil:'த',Telugu:'తె',Malayalam:'മ',Hindi:'हि','Urdu/Punjabi':'پ',English:'Aa',Arabic:'ع',World:'◎',Sanskrit:'ॐ',Instrumental:'♪'};
const lgi=l=>'<i class="lgi" style="--h:'+(LHUE[l]??200)+'">'+(LGLYPH[l]||esc(String(l)[0]))+'</i>';
const avi=(n,cls='')=>'<i class="av '+cls+'" data-id="@'+esc(n)+'" style="--h:'+(hash(n)%360)+'">'+esc(String(n).trim()[0]||'?')+'</i>';
const LHUE = {Tamil:32,Telugu:150,Malayalam:190,Hindi:345,'Urdu/Punjabi':300,English:220,Arabic:50,World:265,Sanskrit:20,Instrumental:175};
const LSHORT = {Tamil:'TA',Telugu:'TE',Malayalam:'ML',Hindi:'HI','Urdu/Punjabi':'UR',English:'EN',Arabic:'AR',World:'WR',Sanskrit:'SA',Instrumental:'INST'};
const KINDS = {film:'Film songs',indie:'Indie & singles',pop:'Pop & world',devotional:'Devotional',arabic:'Arabic & Gulf',instrumental:'Instrumental'};
const MOODS = {romantic:['Romantic',345],longing:['Longing',265],heartbreak:['Heartbreak',220],happy:['Happy',48],party:['Party',20],pumped:['Pumped',0],peaceful:['Peaceful',165],nostalgic:['Nostalgic',30],reflective:['Reflective',200],devotional:['Devotional',285]};
const VIBES = {melody:'Melody',indie:'Indie',edm:'EDM',trippy:'Trippy',reggae:'Reggae',jazz:'Jazz',chill:'Lo-fi & chill',afro:'Afrobeats',latin:'Latin',synthwave:'Synthwave',dance:'Dance',anthem:'Mass anthem',folk:'Folk',gaana:'Gaana',rap:'Rap & hip hop',sufi:'Sufi & qawwali',pop:'Pop & rock',chant:'Chants & bhajans',classical:'Classical',instrumental:'Instrumental'};
const PAT = {
  melody:'repeating-radial-gradient(circle at 80% 85%,#fff 0 1px,transparent 1px 7px)',
  dance:'repeating-linear-gradient(115deg,#fff 0 2px,transparent 2px 9px)',
  anthem:'repeating-linear-gradient(90deg,#fff 0 3px,transparent 3px 8px)',
  edm:'repeating-linear-gradient(0deg,#fff 0 1px,transparent 1px 6px),repeating-linear-gradient(90deg,#fff 0 1px,transparent 1px 6px)',
  rap:'repeating-linear-gradient(0deg,#fff 0 2px,transparent 2px 7px)',
  trippy:'repeating-conic-gradient(from 0deg at 70% 70%,#fff 0 10deg,transparent 10deg 30deg)',
  chant:'repeating-radial-gradient(circle at 50% 50%,#fff 0 1.5px,transparent 1.5px 6px)',
  classical:'repeating-linear-gradient(0deg,#fff 0 .8px,transparent .8px 4px)',
  instrumental:'repeating-linear-gradient(0deg,#fff 0 .8px,transparent .8px 4px)',
  gaana:'repeating-linear-gradient(45deg,#fff 0 2px,transparent 2px 6px),repeating-linear-gradient(-45deg,#fff 0 2px,transparent 2px 6px)',
  folk:'radial-gradient(#fff 1.2px,transparent 1.4px) 0 0/7px 7px',
  reggae:'repeating-linear-gradient(160deg,#fff 0 4px,transparent 4px 12px)',
  jazz:'repeating-radial-gradient(circle at 10% 90%,#fff 0 1px,transparent 1px 5px)',
  chill:'radial-gradient(#fff 1px,transparent 1.2px) 0 0/9px 9px'
};
const TAGHUE = {chart:36,hit:36,award:48,cult:300,viral:330,stoner:140,rap:0,'hero-best':20,'artist-best':200,'one-off':170,fifa12:120,indie:260,score:215,tv:215,game:190,anime:340,drinking:25,remix:285,edm:195,trippy:275,reggae:100,jazz:35,afro:60,singalong:150,deep:250,duet:340,throwback:30,fresh:160};
const TAGS = {singalong:'Singalong',deep:'Deep cuts',duet:'Duets',throwback:'Throwbacks',fresh:'New since 2024',remix:'Remixes and mashups',drinking:'Drinking songs',score:'Film, TV & game scores',tv:'TV themes',game:'Game music',anime:'Anime',fifa12:'FIFA 12',chart:'Chart toppers',hit:'Big hits',award:'Award winners','hero-best':"Heroes' best",'artist-best':"Artists' best",cult:'Cult hits',stoner:'Hazy',rap:'Rap',viral:'Viral','one-off':'One-off hits',indie:'Indie',edm:'EDM',trippy:'Trippy',reggae:'Reggae',jazz:'Jazz',afro:'Afrobeats'};
const ROLES = {singers:'Singer',md:'Music director',lyricists:'Lyricist',heroes:'Hero',heroines:'Heroine',director:'Director'};
const WHO = {me:'Just me',her:'Partner',friends:'Friends',family:'Family'};
const WHOHUE = {me:212,her:345,friends:32,family:150};
const NOW=new Date().getFullYear();
const PACKS = {
  stoner:{n:'Haze',sub:'Trippy grooves and slow burners',h:140,test:s=>s.tags.includes('stoner')||s.tags.includes('trippy')||s.vibe==='trippy'},
  rap:{n:'Bars and hooks',sub:'Rap with real melody',h:8,test:s=>s.vibe==='rap'||s.tags.includes('rap')},
  throwback:{n:'Singalong classics',sub:'Everyone knows the words',h:30,test:s=>s.tags.includes('singalong')&&s.tags.includes('throwback')},
  heartbreak:{n:'Heartbreak hours',sub:'Sad songs you already know',h:215,test:s=>(s.mood==='heartbreak'||s.mood2==='heartbreak')&&(s.familiar||0)>=3},
  workout:{n:'High gear',sub:'Fast, loud, nonstop',h:8,test:s=>s.scenes.includes('gym')&&s.energy>=4&&['pumped','party','happy'].includes(s.mood)},
  couple:{n:'Together',sub:'Romantic songs sung as duets',h:345,test:s=>s.vocal==='duet'&&(s.mood==='romantic'||s.mood2==='romantic')},
  chill:{n:'Low key',sub:'Calm, nothing to prove',h:190,test:s=>s.energy<=2&&['chill','jazz','instrumental','classical','indie'].includes(s.vibe)},
  fresh:{n:'New releases',sub:'2024 and later',h:160,test:s=>s.tags.includes('fresh')},
  reels:{n:'Viral hits',sub:'Clips that took off, last five years',h:330,test:s=>(s.tags.includes('viral')||s.tags.includes('reels'))&&s.year>=NOW-5}
};
const OCC = [
  {who:['me'],id:'night-drive',n:'Night drive',sc:['drive-solo'],e:[2,3],arc:[2,3,3,2]},
  {who:['friends'],id:'highway',n:'Road trip',sc:['drive-group'],e:[3,5],arc:[3,4,4,3],sing:4,fam:4},
  {who:['me'],id:'bike',n:'Bike ride',sc:['bike'],e:[3,5],arc:[3,4,5]},
  {who:['me'],id:'train',n:'Window seat',sc:['train'],e:[1,3],arc:[2,2,2]},
  {who:['her'],id:'gf-drive',n:'Long drive',sc:['gf-drive'],e:[2,4],arc:[2,3,3],fam:3},
  {who:['her'],id:'gf-intimate',n:'Low light',sc:['gf-intimate'],e:[1,2],arc:[1,2,1]},
  {who:['me','her'],id:'gf-missing',n:'Missing you',sc:['gf-missing'],e:[1,3],arc:[2,2,2]},
  {who:['friends'],id:'drinks-early',n:'First round',sc:['drinks-early'],e:[2,4],arc:[2,3,3],sing:3,fam:4},
  {who:['friends'],id:'drinks-peak',n:'Full swing',sc:['drinks-peak'],e:[4,5],arc:[4,5,5,4],sing:4,fam:4},
  {who:['friends'],id:'drinks-late',n:'Last call',sc:['drinks-late'],e:[1,3],arc:[3,2,2],sing:4,fam:4},
  {who:['friends'],id:'bonfire',n:'Round the fire',sc:['bonfire'],e:[2,4],arc:[2,3,3,2],sing:4,fam:4},
  {who:['friends','family'],id:'party',n:'House party',sc:['house-party'],e:[3,5],arc:[3,4,5,4],fam:4},
  {who:['family'],id:'parents',n:'Family drive',sc:['parents'],e:[1,4],arc:[2,3,3],fam:4},
  {who:['me','her','family'],id:'rain',n:'Rain and tea',sc:['rain'],e:[1,3],arc:[2,2,2]},
  {who:['me','family'],id:'morning',n:'Sunday morning',sc:['morning'],e:[2,4],arc:[2,3,3]},
  {who:['me','family'],id:'temple',n:'Prayer',sc:['temple'],e:[1,5],arc:[2,3,3]},
  {who:['me'],id:'gym',n:'Gym',sc:['gym'],e:[4,5],arc:[4,5,5,4]},
  {who:['me'],id:'focus',n:'Focus',sc:['focus'],e:[1,4],arc:[2,2,2]},
  {who:['me','her'],id:'sleep',n:'Sleep',sc:['sleep','meditation'],e:[1,2],arc:[2,1,1]},
  {who:['her'],id:'beach',n:'Beach',sc:['beach'],e:[2,4],arc:[2,3,3]},
  {who:['me','her'],id:'river',n:'Getaway',sc:['river'],e:[1,3],arc:[2,2,3,2]}
];
const FAITHS = {hindu:['ॐ','Hindu'],muslim:['☪︎','Islam'],christian:['✝︎','Christian'],sikh:['☬','Sikh'],buddhist:['☸','Buddhist'],jain:['','Jain']};
const flab = k=>(FAITHS[k][0]?FAITHS[k][0]+' ':'')+FAITHS[k][1];
const QF = {
  novoc:['No vocals',s=>s.vocal==='none'||s.kind==='instrumental'],
  duet:['Duets',s=>s.vocal==='duet'],
  soft:['Soft',s=>(s.energy??3)<=2],
  known:['Everyone knows it',s=>(s.familiar??0)>=4],
  sing:['Singalongs',s=>s.tags.includes('singalong')],
  fresh:['New releases',s=>(s.year||0)>=2024],
  rap:['Rap',s=>s.vibe==='rap'||s.tags.includes('rap')],
  anthem:['Mass anthems',s=>s.vibe==='anthem'],
  fast:['Fast',s=>s.energy===5],
  classic:['Classics',s=>!!s.year&&s.year<2000],
  deep:['Deep cuts',s=>s.tags.includes('deep')]
};
const QFSET = {
  focus:['novoc'],sleep:['novoc'],temple:['novoc'],
  'gf-drive':['duet','soft'],'gf-intimate':['duet','soft'],'gf-missing':['duet','soft'],beach:['duet','soft'],river:['duet','soft'],
  highway:['known','sing','fresh'],bonfire:['known','sing','fresh'],party:['known','sing','fresh'],'drinks-early':['known','sing','fresh'],'drinks-peak':['known','sing','fresh'],'drinks-late':['known','sing','fresh'],
  gym:['rap','anthem','fast'],bike:['rap','anthem','fast'],
  'night-drive':['classic','fresh','deep'],train:['classic','fresh','deep'],rain:['classic','fresh','deep'],morning:['classic','fresh','deep'],
  parents:['known','classic']
};
const SACRED = ['river','drinks-early','drinks-peak','drinks-late','party','bonfire','gf-intimate','gym','beach'];
const PLAYERS = {
  spotify:{n:'Spotify',c:'sp',u:q=>'https://open.spotify.com/search/'+encodeURIComponent(q)},
  ytm:{n:'YouTube Music',c:'yt',u:q=>'https://music.youtube.com/search?q='+encodeURIComponent(q)}
};

const store = {get(k,d){try{const v=localStorage.getItem('paattu.'+k);return v?JSON.parse(v):d}catch(e){return d}},set(k,v){try{localStorage.setItem('paattu.'+k,JSON.stringify(v))}catch(e){}}};
const YEARS = SONGS.map(s=>s.year).filter(Boolean);
const YMIN = Math.max(1950, Math.min(...YEARS)), YMAX = Math.max(...YEARS);
const LOVE0 = ['K. J. Yesudas','Ilaiyaraaja','Yuvan Shankar Raja','A. R. Rahman','Anirudh Ravichander'];
const DEFAULTS = {v:2,loves:LOVE0,langs:[],kinds:[],vibes:[],eras:[],people:[],songs:[],yearMin:YMIN,yearMax:YMAX,keepUndated:true,hideUnverified:false,sacred:true,faiths:[],player:'spotify',oneoffTag:true};
