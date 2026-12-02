import {fileURLToPath} from 'url';import fs from 'fs';import vm from 'vm';
const R=fileURLToPath(new URL('../../../../',import.meta.url));
const songs=JSON.parse(fs.readFileSync(R+'data/songs.json','utf8'));
const c={window:{__SONGS:songs},localStorage:{getItem:()=>null,setItem(){}},ART:{},sync:{touch(){}},console};vm.createContext(c);
vm.runInContext(fs.readFileSync(R+'app/src/js/01-data.js','utf8')+fs.readFileSync(R+'app/src/js/02-state.js','utf8')+'globalThis.api={key,PACKS,SONGS,nameHit,visible}',c);
const {key,PACKS,nameHit}=c.api;
for(const [a,b] of [['vaanam','vanam'],['kanmani','kanmani anbodu'],['azhagu','alagu'],['thalapathy','talapathi'],['kadhal','kaadhal'],['sivakarthikeyan','shivakarthikeyan'],['oru','ooru'],['nenjukkul','nenjukul'],['ennai','yennai'],['mazhai','malai'],['thendral','tendral'],['chinna','sinna'],['rahman','rehman'],['yesudas','jesudas'],['vijay','vijai'],['kaathu','kaatru'],['sri','shri'],['pudhu','puthu'],['pattu','paattu'],['bad','pat'],['dhoom','doom'],['pyaar','pyar'],['ishq','ishk'],['phir','fir']])
 console.log(a.padEnd(16),b.padEnd(18),key(a),key(b),key(a)===key(b)?'MATCH':'diff');
const vis=c.api.visible();
for(const [k,p] of Object.entries(PACKS)){let n=0,bad=0;for(const s of vis){try{if(p.test(s))n++}catch(e){bad++}}console.log('pack',k,n,bad?'ERR':'')}
const tags={};vis.forEach(s=>s.tags.forEach(t=>tags[t]=(tags[t]||0)+1));console.log('tag reels:',tags.reels,'viral:',tags.viral,'fresh:',tags.fresh,'singalong',tags.singalong,'throwback',tags.throwback);
