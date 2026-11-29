import './style.css';
import {drawCourtyard, drawFallback, renderSculpture} from './scene.js';

drawCourtyard(document.querySelector('#courtyard'));
drawFallback(document.querySelector('#sculpture-fallback'));
renderSculpture(document.querySelector('#sculpture')).then(ok=>{if(ok)document.querySelector('#sculpture-fallback').hidden=true;}).catch(()=>{});

const sections=[
['universities','Universities','Explore Korean architecture institutions and program profiles.'],
['studios','Studio DNA','Explore documented studio briefs, methods, teaching credits and student cohorts.'],
['projects','Project Atlas','Discover source-linked student projects, publication years, disciplines and documented media.'],
['evolution','Design Evolution','Compare documented cohorts and design themes with explicit coverage limits.'],
['competitions','Competitions','Browse historical competition editions, briefs and source-linked results.'],
['opportunities','Opportunities','Explore documented exchange, event and opportunity records; live availability remains unverified.'],
['research','Research Intelligence','Connect research topics, labs, publications and graduate researcher profiles.'],
['pathways','Graduate Pathways','Explore documented graduate degrees, supervisors and funding sources.'],
['practice','Architect Network','Explore source-supported professional practice and built-project connections.']
];
function link(section){const a=document.createElement('a');a.href='#'+section[0];a.textContent=section[1];return a;}
for(const section of sections){const article=document.createElement('article');article.id=section[0];const h=document.createElement('h3');h.textContent=section[1];const div=document.createElement('div');const p=document.createElement('p');p.textContent=section[2];const small=document.createElement('small');small.textContent='P0.1 evidence available locally · interface integration pending';div.append(p,small);article.append(h,div);document.querySelector('#feature-directory').append(article);document.querySelector('#menu-links').append(link(section));}
const search=document.querySelector('#feature-search');const results=document.querySelector('#search-results');function filter(){results.replaceChildren();const q=search.value.toLowerCase().trim();const matched=sections.filter(s=>s.join(' ').toLowerCase().includes(q));for(const s of matched)results.append(link(s));if(!matched.length)results.textContent='No matching sections.';}
search.addEventListener('input',filter);filter();
const dialogs=[['search-open','search-dialog'],['menu-open','menu-dialog'],['intro-open','intro-dialog'],['structure-open','structure-dialog']];
for(const [buttonId,dialogId] of dialogs){const button=document.getElementById(buttonId);const dialog=document.getElementById(dialogId);button.addEventListener('click',()=>{dialog.showModal();if(buttonId==='menu-open')button.setAttribute('aria-expanded','true');if(buttonId==='search-open')search.focus();});dialog.addEventListener('close',()=>{if(buttonId==='menu-open')button.setAttribute('aria-expanded','false');button.focus();});dialog.addEventListener('click',event=>{if(event.target.closest('a[href^="#"]'))dialog.close();else if(event.target===dialog)dialog.close();});}
document.addEventListener('keydown',e=>{if((e.ctrlKey||e.metaKey)&&e.key.toLowerCase()==='k'){e.preventDefault();const d=document.querySelector('#search-dialog');if(!d.open&&!document.querySelector('dialog[open]')){d.showModal();search.focus();}}});
