/* COMPASS: one setup screen for every program, matching the Colors program.
   Runs inside the opened program. Layout only: the program's own fields, buttons,
   scoring and saving are moved or clicked, never replaced. */
(function(){
  'use strict';
  if(window.__COMPASS_COLORS_SETUP__)return;
  window.__COMPASS_COLORS_SETUP__=true;

  const doc=document,root=doc.documentElement;
  const $=(s,r)=>(r||doc).querySelector(s);
  const $$=(s,r)=>Array.from((r||doc).querySelectorAll(s));
  const clean=v=>String(v==null?'':v).replace(/\s+/g,' ').trim();
  const label=e=>clean(e&&(e.textContent||e.value));
  const config=()=>window.COMPASS_PROGRAM_CONFIG||{};
  const el=(tag,cls,text)=>{const n=doc.createElement(tag);if(cls)n.className=cls;if(text!=null)n.textContent=text;return n};
  const button=(text,cls,fn)=>{const b=el('button','cc-btn'+(cls?' '+cls:''),text);b.type='button';b.addEventListener('click',fn);return b};
  const studentName=()=>clean(window.__COMPASS_STUDENT_RUNTIME__?.context?.student_name);
  const reveal=()=>root.classList.remove('cc-pending');
  const SUBTITLE='Choose the benchmark and instructional target, then begin the selected DTI chain.';
  const WARNING=/not saved|not connected|no student[- ]?(specific )?(server )?(data|save)|local (program )?preview|\bdemo\b|fictional|saved (only )?(on|in) this (device|browser)|local draft/i;

  function titleText(name){return 'COMPASS · '+name}
  function headingText(name){return name+' — Program Setup'}

  function makeBanner(name){
    const banner=el('div','cc-banner'),text=el('div');
    text.append(el('h2','',headingText(name)),el('p','',SUBTITLE));
    banner.append(text,el('span','cc-pill'));
    return banner;
  }

  /* Benchmark and target shown in the green pill, read from the program's own fields. */
  function pillText(scope){
    const shown=$('#headerBenchmark')||$('#benchmarkPill');
    const pick=re=>$$('select',scope).find(s=>re.test(s.id+' '+s.name+' '+(s.getAttribute('aria-label')||'')));
    const option=s=>s&&s.selectedIndex>=0?clean(s.options[s.selectedIndex].textContent):'';
    const short=v=>v.length>40?v.slice(0,38).trim()+'…':v;
    let bench=(option(pick(/bench|level/i))||clean(shown&&shown.textContent)).split(/\s+[·—|]\s+/)[0];
    if(!/^(benchmark|level|stage|phase|\d)/i.test(bench))bench='';
    const target=short(option(pick(/target/i)));
    if(!target)return short(bench);
    return (bench||'Target')+' · '+target;
  }

  /* ----- save bar: presses the program's own Save Setup button ----- */
  const isSave=b=>!b.classList.contains('cc-btn')&&/^save( level \d+)? setup( locally| \(local\)| \(this device\)| on this device)?$/i.test(label(b));
  /* Was the button showing before this screen hid it? Some programs keep an unused, hidden Save button. */
  function wasShown(b){
    const mine=b.classList.contains('cc-own-gone');
    if(mine)b.classList.remove('cc-own-gone');
    let shown=true;
    for(let n=b;n&&n!==doc.body&&shown;n=n.parentElement)if(n.hidden||getComputedStyle(n).display==='none')shown=false;
    if(mine)b.classList.add('cc-own-gone');
    return shown;
  }
  function findSave(scope){
    const all=$$('button',scope).filter(isSave);
    const own=all.filter(b=>b.id!=='compassV251SaveButton'),shown=own.filter(wasShown);
    return shown.find(b=>b.id==='saveSetupBtn')||shown[0]||own[0]||all[0];
  }
  /* The zero-width mark keeps this stand-in from being mistaken for the program's own button,
     so a press always does exactly what pressing the program's button does. */
  const SAVE_LABEL='Save Setup\u200b';
  function saveNote(original){
    const call=original.getAttribute('onclick')||'';
    const toStudent=!!studentName()&&!!$('#compassV251Tools')&&(/^save setup$/i.test(label(original))||original.id==='compassV251SaveButton');
    if(toStudent)return 'Select Save Setup to save this student’s settings to COMPASS.';
    const localOnly=/local|device/i.test(label(original))||(/\bsaveSetup\(/.test(call)&&typeof window.saveSetup==='function'&&/localStorage/.test(String(window.saveSetup))&&!/securePost|saveSession|fetch\(/.test(String(window.saveSetup)));
    return localOnly?'Select Save Setup to keep these settings on this device.':'';
  }
  /* The program's own button stays in place (hidden) and is what actually saves.
     Some programs add theirs a moment after opening, so it is looked up again as needed. */
  function addSaveDock(card,scope){
    let original=null,first='',base='';
    const dock=el('div','cc-save'),note=el('span'),proxy=button(SAVE_LABEL,'cc-primary',()=>{adopt();original&&original.click()});
    const watch=new MutationObserver(()=>sync());
    function adopt(){
      const found=findSave(scope);
      if(found&&found!==original&&(!original||!original.isConnected||original.id==='compassV251SaveButton'||!wasShown(original))){
        original=found;first=label(found);base=saveNote(found);
        watch.observe(found,{attributes:true,attributeFilter:['disabled'],childList:true,characterData:true,subtree:true});
        if(!dock.isConnected){dock.append(note,proxy);card.append(dock);card.classList.add('cc-has-save')}
      }
      $$('button',scope).filter(isSave).forEach(b=>b.classList.add('cc-own-gone'));
      if(original)original.classList.add('cc-own-gone');
    }
    function sync(){
      if(!original)return;
      const now=label(original),status=$('#compassV251SaveState')||$('#saveSetupStatus');
      const text=now===first?SAVE_LABEL:now,message=clean(status&&status.textContent)||base;
      if(proxy.textContent!==text)proxy.textContent=text;
      if(proxy.disabled!==original.disabled)proxy.disabled=original.disabled;
      if(note.textContent!==message)note.textContent=message;
      if(status&&!status.ccWatched){status.ccWatched=true;watch.observe(status,{childList:true,characterData:true,subtree:true})}
    }
    const check=()=>{adopt();sync()};
    check();[400,1200,2500].forEach(ms=>setTimeout(check,ms));
    card.addEventListener('change',()=>setTimeout(check,0));
  }

  /* ----- instructions: shown as the same numbered list Colors uses ----- */
  const RICH='input,select,textarea,button,img,svg,table,video,audio,canvas,iframe,a[href]';
  const off=n=>n.matches('script,style,template,.cc-gone,.cc-own-gone,summary')||n.hidden||getComputedStyle(n).display==='none';
  const INLINE=/^(B|STRONG|I|EM|U|SPAN|SMALL|A|SUB|SUP|BR|CODE|MARK|KBD|ABBR)$/;
  function readSteps(box){
    $$('button',box).filter(b=>/toggle|fold|acc[-_ ]?head|collapse/i.test(b.className+' '+b.id)).forEach(b=>b.classList.add('cc-own-gone'));
    const rich=$$(RICH,box).some(n=>!n.closest('.cc-gone,.cc-own-gone,summary'));
    if(rich)return null;
    const items=[],seen=new Set();let heading='';
    const add=(text,head)=>{
      text=clean(text);
      if(!text||/^\W*((teaching|program|staff) )?instructions\W*$/i.test(text))return;
      let h=clean(head||heading).replace(/[:.]$/,'');
      if(h&&text.toLowerCase().startsWith(h.toLowerCase()))text=clean(text.slice(h.length).replace(/^\s*[:—–-]\s*/,''));
      if(!head)heading='';
      const key=(h+'|'+text).toLowerCase();
      if(!text||seen.has(key))return;
      seen.add(key);items.push({head:h,text});
    };
    const setHeading=t=>{
      t=t.replace(/[:.]$/,'');
      if(/^((teaching|program|staff) )?instructions$/i.test(t))return;
      heading=heading&&heading!==t?heading+' — '+t:t;
    };
    const walk=node=>{
      Array.from(node.childNodes).forEach(child=>{
        if(child.nodeType===3){add(child.textContent);return}
        if(child.nodeType!==1||off(child))return;
        if(/^H[1-6]$/.test(child.tagName)){
          setHeading(clean(child.textContent).replace(/^[^A-Za-z0-9]+/,''));return;
        }
        const blocks=Array.from(child.children).some(c=>!INLINE.test(c.tagName));
        if(!blocks){
          const lead=child.firstElementChild,text=clean(child.textContent);
          if(/^(B|STRONG)$/.test(child.tagName)&&!child.nextSibling?.textContent.trim()){setHeading(text);return}
          if(text&&text.length<=48&&!/[.?!,;”"]$/.test(text)&&child.tagName!=='LI'&&(parseInt(getComputedStyle(child).fontWeight,10)>=600||(lead&&/^(B|STRONG)$/.test(lead.tagName)&&clean(lead.textContent)===text))){setHeading(text);return}
          if(lead&&/^(B|STRONG)$/.test(lead.tagName)&&text.startsWith(clean(lead.textContent))){
            const title=clean(lead.textContent),next=lead.nextSibling;
            const apart=getComputedStyle(lead).display==='block'||(next&&!/^\s/.test(next.textContent));
            if(/[:.]$/.test(title)){add(text,title);return}
            if(apart){add(text.slice(title.length),title);return}
          }
          add(text);
        }else if(Array.from(child.childNodes).some(c=>c.nodeType===3&&c.textContent.trim()))add(child.innerText||child.textContent);
        else walk(child);
      });
    };
    walk(box);
    if(heading)add(heading,' ');
    return items;
  }
  function list(items){
    const ol=el('ol','cc-steps');
    items.forEach((item,i)=>{
      const li=el('li'),box=el('div');
      if(item.head)box.append(el('strong','',item.head+': '));
      box.append(doc.createTextNode(item.text));
      li.append(el('b','',String(i+1)),box);ol.append(li);
    });
    return ol;
  }
  function numberInstructions(body){
    const source=el('div','cc-source');
    while(body.firstChild)source.appendChild(body.firstChild);
    body.append(source);
    let shown=null,timer=0;
    const render=()=>{
      const items=readSteps(source);
      if(shown){shown.remove();shown=null}
      source.classList.toggle('cc-gone',!!(items&&items.length));
      if(!items||!items.length)return;
      shown=list(items);body.append(shown);
    };
    render();
    const watch=new MutationObserver(()=>{clearTimeout(timer);timer=setTimeout(render,50)});
    const start=()=>watch.observe(source,{childList:true,characterData:true,subtree:true,attributes:true,attributeFilter:['hidden','style']});
    start();
  }

  /* Blank runs of non-breaking spaces in some programs leave empty lines on the setup screen. */
  function tidySpaces(scope){
    const walker=doc.createTreeWalker(scope,NodeFilter.SHOW_TEXT);
    const blank=[];
    for(let n=walker.nextNode();n;n=walker.nextNode()){
      if(n.nodeValue.includes('\u00a0')&&!n.nodeValue.trim()&&n.parentElement&&n.parentElement.firstElementChild&&!INLINE.test(n.parentElement.tagName)&&!/^(LABEL|BUTTON|P|LI|TD)$/.test(n.parentElement.tagName))blank.push(n);
    }
    blank.forEach(n=>{n.nodeValue=' '});
  }

  /* ----- every setup screen shows Colors' boxes, in Colors' order -----
     The program's own fields are only re-ordered on screen. A box the program has no setting for
     says "Not used"; settings Colors does not have follow under "Program Options". */
  const SLOTS=[['benchmark','Benchmark'],['target','Target'],['chain','DTI Chain'],['skill','Skill Type'],['scoring','Scoring Mode'],['array','Array Size'],
    ['distractor','Custom Distractor'],['goal','IEP Goal'],['mastery','Mastery %'],['materials','Materials'],['mode','Teaching Mode'],['trials','Trials per Run'],
    ['days','Mastery Days'],['minopp','Min Opportunities / Day'],['circuit','Circuit']];
  const BY_LABEL={benchmark:/^benchmark( group)?$/i,target:/^(target( \/ short-term goal)?|target skill|starting situation)$/i,chain:/^dti chain$/i,
    skill:/^(skill type( \/ response)?|skill demonstration( type)?|communication mode|communication modality|response mode|skill)$/i,scoring:/^scoring( mode)?$/i,
    array:/^(array size|choice array( size)?|choices \/ array size|answer choices)$/i,distractor:/^(custom distractor|distractor( pool)?)$/i,goal:/^iep goal/i,
    mastery:/^(mastery( ?%| criterion.*)?|suggested mastery.*)$/i,materials:/^(materials|practice materials)$/i,mode:/^(teaching mode|teaching format)$/i,
    trials:/^(trials per run|trials|trials per session|trials \/ opportunities|opportunities \/ trials|number of opportunities)$/i,
    days:/^(mastery days|distinct mastery days|trials to mastery)$/i,minopp:/^min\.? opportunities( \/ day)?$/i,circuit:/^circuit( \/ probe)?$/i};
  const BY_ID={benchmark:/^(?!compassV251)(.*benchmark(select)?|bench|benchsel)$/i,target:/^(targetSelect|setupTarget|target|targetSel|frTarget|piTarget|sdTarget)$/,
    chain:/^(chainSelect|setupChain|chain|chainSel|frChain|dtiChain|wpV4Chain)$/,skill:/^(skillSelect|setupSkillType|skillType|skill|setupSkill)$/,
    scoring:/^(scoringSelect|setupScoring|scoring|scoringMode|phScoring)$/,array:/^(arraySize|setupArray|array)$/,
    distractor:/^(distractorSelect|customDistractor|useCustomDistractor|distractor|distractorSel|distractorType|setupDistractors|setupCauseEffectDistractor|wpV4Distractors)$/,
    goal:/^(goalSelect|setupIepGoal|iepGoal|iep|setupIep|goal|hvGoal|iepSel|phGoal|daGoal|setupGoal)$/,mastery:/^(masterySelect|setupMastery|mastery|phMastery|daMastery|masterySel)$/,
    materials:/^(materialSelect|hvMaterials)$/,mode:/^hvMode$/,trials:/^(trialsSelect|hvTrials|sdTrials|trialCount|piTrials)$/,
    days:/^(masteryTrialsSelect|hvDays)$/,minopp:/^(minOpportunitiesSelect|hvMinimum)$/,circuit:/^(circuitSelect|hvCircuit|compassV251ProbeMode)$/};
  /* Only names that mean exactly the same thing are changed to Colors' wording. */
  const SAME={'skill':'Skill Type','skill demonstration':'Skill Type','skill demonstration type':'Skill Type','skill type':'Skill Type','scoring':'Scoring Mode','scoring mode':'Scoring Mode',
    'answer choices':'Array Size','choice array':'Array Size','choices / array size':'Array Size','array size':'Array Size','distractor':'Custom Distractor',
    'mastery':'Mastery %','mastery %':'Mastery %','mastery criterion':'Mastery %','mastery criterion (%)':'Mastery %','trials':'Trials per Run','trials per session':'Trials per Run',
    'trials per run':'Trials per Run','dti chain':'DTI Chain','iep goal':'IEP Goal','distinct mastery days':'Mastery Days','benchmark group':'Benchmark',
    'circuit / probe':'Circuit','practice materials':'Materials','opportunities':'Min Opportunities / Day'};
  const CONTROL='select,input:not([type=hidden]):not([type=submit]):not([type=button]),textarea';
  const tick=n=>n.matches('input[type=checkbox],input[type=radio]');

  /* The box that holds one control together with its name. */
  function wrapperOf(control,form){
    let w=control;
    while(w.parentElement&&w.parentElement!==form){
      const p=w.parentElement,inside=$$(CONTROL,p);
      const pair=inside.length===2&&inside.filter(i=>i.type==='checkbox').length===1&&inside.some(i=>i.tagName==='SELECT');
      const ticks=inside.length>1&&inside.every(tick)&&tick(control);
      if(!(inside.length===1||pair||ticks))break;
      if(p.tagName==='DETAILS'||$('h1,h2,h3,h4,h5,h6,summary',p)||p.children.length>4&&!ticks)break;
      w=p;
    }
    if(w!==control)return w;
    const box=el('div','cc-wrap'),named=control.id&&$('label[for="'+control.id+'"]',form);
    const before=named||(control.previousElementSibling?.tagName==='LABEL'?control.previousElementSibling:null);
    control.parentElement.insertBefore(box,before&&before.parentElement===control.parentElement?before:control);
    if(before)box.append(before);
    box.append(control);
    return box;
  }
  /* The words that name a box, as one text node so that only the words change. */
  function titleNode(box){
    const own=n=>Array.from(n.childNodes).find(c=>c.nodeType===3&&c.textContent.trim().length>1);
    const places=(box.tagName==='LABEL'?[box]:[]).concat($$('label,strong,span,b',box));
    for(const n of places){
      if(n.closest('select,option,.cc-blank')||$('input[type=checkbox],input[type=radio]',n))continue;
      const node=own(n);if(node)return node;
    }
    return null;
  }
  function nameBox(box,slot,fallback){
    let node=titleNode(box);
    if(!node){
      if(box.classList.contains('cc-titled'))return;
      box.classList.add('cc-titled');box.insertBefore(el('label','',fallback),box.firstChild);return;
    }
    const now=clean(node.textContent),saved=node.parentElement;
    if(saved.dataset.ccWas===now)return; /* the program put its own name back: leave it */
    const suffix=(now.match(/\s*\((not used|fictional)\)\s*$/i)||[''])[0];
    const plain=clean(now.slice(0,now.length-suffix.length));
    const wanted=SAME[plain.toLowerCase()];
    if(!wanted||wanted===plain)return;
    saved.dataset.ccWas=now;
    node.textContent=wanted+(suffix?' '+clean(suffix):'');
  }
  function slotOf(control,title){
    const words=title.replace(/\s*\((not used|fictional)\)\s*$/i,'').replace(/[:*]+$/,'').trim();
    const byWords=SLOTS.find(([key])=>BY_LABEL[key].test(words));
    if(byWords)return byWords[0];
    const byId=SLOTS.find(([key])=>BY_ID[key].test(control.id));
    return byId?byId[0]:'';
  }
  function chainSteps(select){
    if(!select)return null;
    const read=s=>{const m=String(s||'').match(/\b[TD]\b(?:\s*[,·\-–→ ]\s*[TD]\b){2,}/);return m?m[0].match(/[TD]/g):null};
    const option=select.selectedOptions&&select.selectedOptions[0];
    return read(option&&option.textContent)||read(select.value)||(/^[TD]{3,}$/.test(select.value)?select.value.split(''):null);
  }

  function uniform(body){
    const set=(n,k,v)=>{if(n.style.getPropertyValue(k)!==v)n.style.setProperty(k,v,'important')};
    const mark=(n,cls,on)=>{if(n.classList.contains(cls)!==on)n.classList.toggle(cls,on)};
    const write=(n,text)=>{if(n.textContent!==text)n.textContent=text};
    const blanks={},sub=el('div','cc-sub cc-span','Program Options'),squares=el('div','cc-chain cc-span');
    let form=null,signature='',runs=0;

    /* A program may pin its own pieces to a row or column; on this screen they follow the shared order. */
    const place=(n,span)=>{set(n,'grid-row','auto');set(n,'grid-column',span?'1 / -1':'auto')};
    const blank=(key,name)=>{
      if(!blanks[key]){
        const box=el('div','cc-field cc-blankfield');box.dataset.ccSlot=key;
        box.append(el('label','',name),el('div','cc-blank','Not used'));blanks[key]=box;
      }
      return blanks[key];
    };

    /* Layout is set on the element itself so a program's own styles cannot undo it. It is lifted before
       each pass, so that what the program itself hides stays hidden. */
    const mine=new Map();
    const lift=()=>{mine.forEach((value,n)=>{if(n.style.display===value)n.style.removeProperty('display')});mine.clear()};
    const show=(n,value)=>{if(getComputedStyle(n).display==='none'||n.hidden)return;n.style.setProperty('display',value,'important');mine.set(n,value)};

    const notesSay=words=>Array.from(form.children).some(n=>n!==squares&&!n.classList.contains('cc-field')&&words.test(n.textContent));

    function apply(){
      lift();
      if(!form||form.parentElement!==body){form=el('div','cc-std');body.insertBefore(form,body.firstChild)}
      [['display','grid'],['grid-template-columns','repeat(2, minmax(0px, 1fr))'],['grid-template-areas','none'],['grid-template-rows','none'],['grid-auto-flow','row']].forEach(([k,v])=>set(form,k,v));
      Array.from(body.children).filter(n=>n!==form&&!n.matches('.setup-save-dock,script,style')).forEach(n=>form.append(n));

      const controls=$$(CONTROL,form);
      form.querySelectorAll('.cc-off').forEach(n=>n.classList.remove('cc-off'));
      const hidden=n=>{for(;n&&n!==form;n=n.parentElement)if(n.hidden||getComputedStyle(n).display==='none')return true;return false};
      const boxes=[],seen=new Map();
      controls.forEach(c=>{
        const box=wrapperOf(c,form);
        if(!seen.has(box)){seen.set(box,{box,controls:[]});boxes.push(seen.get(box))}
        seen.get(box).controls.push(c);
      });

      /* who sits where */
      const taken={},extras=[];
      let probeBench=null;
      const probing=$('#compassV251ProbeMode',form)?.value==='probe';
      boxes.forEach(item=>{
        const main=item.controls.find(c=>c.tagName==='SELECT')||item.controls[0];
        item.main=main;
        if(main.id==='compassV251Benchmark'){probeBench=item;return}
        /* a setting the program keeps in its own fold-out stays there */
        const fold=item.box.closest('details');
        if(fold&&form.contains(fold)&&!$(':scope > summary.cc-gone, :scope > summary.cc-own-gone',fold)){item.gone=true;return}
        item.gone=hidden(item.box)||item.controls.every(c=>hidden(c)&&(!c.closest('label')||hidden(c.closest('label'))));
        if(item.gone){set(item.box,'order','950');place(item.box,false);if(!item.box.innerText.trim())mark(item.box,'cc-off',true);return}
        const node=titleNode(item.box);
        const group=item.controls.length>1&&item.controls.every(tick);
        const key=group?'':slotOf(main,node?clean(node.textContent):'');
        item.key=key;
        if(key&&!taken[key])taken[key]=item;
        else if(key&&taken[key].main.id==='compassV251ProbeMode'&&main.id!=='compassV251ProbeMode'){extras.push(taken[key]);taken[key]=item}
        else extras.push(item);
      });
      /* a program may use its own word for the benchmark or the target */
      [['benchmark',/^(program level|level|instructional level|grade level)$/i],['target',/^(question family \/ target|targets|target range)$/i]].forEach(([key,words])=>{
        if(taken[key])return;
        const found=extras.find(i=>{const n=titleNode(i.box);return n&&words.test(clean(n.textContent))});
        if(found){taken[key]=found;extras.splice(extras.indexOf(found),1)}
      });

      /* flatten the program's own containers so every box shares one two-column grid */
      const fields=new Set(boxes.map(i=>i.box));
      const notes=[];
      const walk=parent=>Array.from(parent.children).forEach(n=>{
        if(n===sub||n===squares||n.classList.contains('cc-blankfield')||n.matches('script,style,template'))return;
        if(fields.has(n)){mark(n,'cc-field',true);show(n,'flex');return}
        const holds=boxes.some(i=>n.contains(i.box));
        const fold=n.tagName==='DETAILS'&&!$(':scope > summary.cc-gone, :scope > summary.cc-own-gone',n);
        if(holds&&!fold){mark(n,'cc-flat',true);walk(n);show(n,'contents');return}
        notes.push(n);
      });
      walk(form);

      SLOTS.forEach(([key,name],i)=>{
        const order=String((i+1)*10),item=taken[key];
        if(item){
          set(item.box,'order',order);
          mark(item.box,'cc-span',false);place(item.box,false);
          if(item.main.id==='compassV251ProbeMode'){const o=item.main.options[0];if(o&&o.textContent==='Teaching')o.textContent='N/A — Teaching'}
          nameBox(item.box,key,name);
          item.controls.filter(c=>!tick(c)).forEach(c=>{if(item.controls.length===1){set(c,'width','100%');set(c,'max-width','100%')}for(let a=c.parentElement;a&&a!==item.box&&item.box.contains(a);a=a.parentElement){set(a,'width','100%');set(a,'max-width','100%')}});
          if(blanks[key]&&blanks[key].isConnected)blanks[key].remove();
        }else{
          const box=blank(key,name);
          if(box.parentElement!==form)form.append(box);
          set(box,'order',order);place(box,false);
        }
      });

      /* T / D squares under the DTI Chain box */
      const own=$$('.chain-preview',form).find(n=>$('.chain-preview-heading',n));
      /* the program's own drawing is kept only when it shows squares, as Colors does */
      const ownShows=!!own&&body.classList.contains('setup-body')&&!hidden(own)&&$$('*',own).filter(n=>/^[TD]$/.test(n.textContent.trim())&&getComputedStyle(n).backgroundColor!=='rgba(0, 0, 0, 0)').length>=3;
      $$('.chain-preview',form).forEach(n=>{
        mark(n,'cc-off',!(ownShows&&n===own));
        if(ownShows&&n===own){set(n,'order','35');mark(n,'cc-span',true);place(n,true)}
      });
      if(ownShows){if(squares.isConnected)squares.remove()}
      else{
        const select=taken.chain&&taken.chain.main,steps=chainSteps(select);
        const text=select?clean(select.selectedOptions?.[0]?.textContent):'';
        const meaning=notesSay(/D\s*=\s*[a-z -]{0,30}maintenance/i)?'Maintenance':'Distractor';
        const key=(select?text:'-')+'|'+(steps||[]).join('')+'|'+meaning;
        if(squares.dataset.key!==key){
          squares.dataset.key=key;squares.textContent='';
          const heading=el('div','cc-chain-head');
          heading.append(el('strong','',!select?'DTI Chain':/default/i.test(text)||select.selectedIndex===0?'Default DTI Chain':'Selected DTI Chain'),
            el('small','',steps?'T = Target · D = '+meaning+' · '+steps.length+' steps':select?text:'This program does not use a DTI chain'));
          squares.append(heading);
          if(steps){const row=el('div','cc-chain-steps');steps.forEach((s,i)=>{const b=el('span','cc-step'+(s==='D'?' is-d':''),s);b.title='Step '+(i+1)+': '+(s==='D'?meaning:'Target');row.append(b)});squares.append(row)}
        }
        mark(squares,'cc-muted',!steps);
        if(squares.parentElement!==form)form.append(squares);
        set(squares,'order','35');place(squares,true);
      }
      if(!taken.trials&&taken.chain)write($('.cc-blank',blanks.trials),'1 complete DTI chain per run');
      else if(!taken.trials&&blanks.trials)write($('.cc-blank',blanks.trials),'Not used');
      if(!taken.mode&&blanks.mode)write($('.cc-blank',blanks.mode),'Teaching');
      if(!taken.circuit&&blanks.circuit)write($('.cc-blank',blanks.circuit),'N/A — Teaching');

      if(probeBench){
        const box=probeBench.box,node=titleNode(box);
        /* only asked for when probing; set on the box itself, which the shared grid also does */
        mark(box,'cc-off',!probing);set(box,'order','160');place(box,false);
        if(!probing){box.style.setProperty('display','none','important');mine.set(box,'none')}
        if(node&&clean(node.textContent)==='Benchmark')node.textContent='Probe Benchmark';
      }
      const more=extras.filter(i=>!i.gone);
      if(more.length){if(sub.parentElement!==form)form.append(sub);set(sub,'order','199');place(sub,true)}
      else if(sub.isConnected)sub.remove();
      more.forEach((item,i)=>{
        set(item.box,'order',String(200+i));
        const wide=item.controls.length>1&&item.controls.every(tick)||!!$('textarea',item.box);
        mark(item.box,'cc-span',wide);place(item.box,wide);
      });

      /* whatever is left: summaries and captions Colors does not have are put away */
      notes.forEach((n,i)=>{
        if(n.classList.contains('chain-preview'))return;
        const t=clean(n.textContent);
        const summary=/(^|\s)setupPreview(\s|$)/.test(n.id)||/^current:/i.test(t);
        const heading=(/^COMPASS V25\.1/i.test(t)&&t.length<60)||n.matches('.setup-header')||(/^(h[1-6]|strong)$/i.test(n.tagName)&&/^\W*(program )?setup\W*$|individualized setup/i.test(t));
        const probeHint=n.id==='compassV251ProbeHint'&&!probing;
        /* a second drawing of the chain: the squares under DTI Chain already show it */
        const again=!!taken.chain&&!$(CONTROL+',button',n)&&/^(dti chain\b|selected sequence\b|[\w ]{0,20}· dti chain\b)/i.test(t);
        mark(n,'cc-off',summary||heading||probeHint||again);
        mark(n,'cc-span',true);place(n,true);set(n,'position','static');
        set(n,'order',String(900+i));
      });
      $$('button',form).filter(b=>/^[▾▸▼▲⌄›]+$/.test(label(b))).forEach(b=>mark(b,'cc-own-gone',true));
    }

    const watch=new MutationObserver(()=>later());
    let timer=0;
    const run=()=>{
      /* a program that keeps redrawing itself is left alone after a while rather than fought */
      if(++runs>400){watch.disconnect();return}
      try{apply()}catch(error){console.error('COMPASS setup screen',error)}
      watch.takeRecords();
    };
    const later=()=>{clearTimeout(timer);timer=setTimeout(run,60)};
    /* A program's own layout caption ("four columns / two rows") no longer describes the screen. */
    $$('*',body).filter(n=>!n.children.length&&/columns?\s*\/\s*\w+ rows/i.test(n.textContent)).forEach(n=>{n.textContent=n.textContent.replace(/\s*[·—-]\s*\w+ columns?\s*\/\s*\w+ rows/i,'')});
    run();
    watch.observe(body,{childList:true,subtree:true,attributes:true,attributeFilter:['style','hidden','class','disabled']});
    body.addEventListener('change',()=>setTimeout(run,0));
    [400,900,1800,3000].forEach(ms=>setTimeout(run,ms));
  }

  /* A panel's own "Program Setup" title repeats the card heading. */
  function hideOwnTitle(body){
    const title=/^\W*(program )?(setup|instructions)\W*$/i;
    $$('summary',body).filter(n=>title.test(clean(n.textContent))).forEach(n=>n.classList.add('cc-own-gone'));
    $$('h1,h2,h3,h4',body).filter(n=>title.test(clean(n.textContent))).forEach(n=>{
      const wrap=n.parentElement;
      const header=wrap!==body&&!$('select,input,textarea,button,ol,ul,p',wrap)&&clean(wrap.textContent).length<90;
      (header?wrap:n).classList.add('cc-own-gone');
    });
  }

  /* ----- trial screen with no scroll bar -----
     For the programs listed, on a tablet or computer held sideways: the top bar is
     put away and its buttons move into the scoring column. The program's own
     buttons are moved, never replaced, so scoring and saving work as before. */
  const RUN_FIT=['CP-COLORS','CP-1TO1-COUNT'];
  function runFit(){
    if(!RUN_FIT.includes(config().program_code))return;
    const page=$('#runPage'),grid=$('#runGrid'),card=grid&&$('.score-card',grid);
    const head=card&&$('.score-head',card),top=grid&&$('.material-top',grid),list=card&&$('#behaviorList',card);
    if(!page||!head||!top||!list||!$('#saveNextBtn',card))return;
    const query=window.matchMedia('(orientation:landscape) and (min-width:700px) and (min-height:520px)');
    const foot=el('div','cc-foot');
    const moves=[['backBtn',head],['endBtn',head],['resetViewBtn',top],['correctLastBtn',foot],['saveNextBtn',foot],['nextProgramBtn',foot]];
    let marks=null;
    const apply=()=>{
      const on=query.matches&&page.classList.contains('active');
      if(on===!!marks)return;
      if(on){
        card.append(foot);
        marks=moves.map(([id,to])=>{
          const n=doc.getElementById(id);if(!n)return null;
          const mark=doc.createComment(id);n.before(mark);to.append(n);return [mark,n];
        }).filter(Boolean);
      }else{
        marks.forEach(([mark,n])=>mark.replaceWith(n));foot.remove();marks=null;
      }
      root.classList.toggle('cc-runfit',on);
      window.dispatchEvent(new Event('resize'));
    };
    /* The mark goes on its own line above the words, so three buttons fit side by side. */
    const stack=()=>$$('[data-score]',card).forEach(b=>{
      if(b.firstElementChild)return;
      const parts=clean(b.textContent).match(/^([^A-Za-z0-9\s]+)\s+(.+)$/);
      if(parts)b.replaceChildren(el('span','cc-mark',parts[1]),doc.createTextNode(' '+parts[2]));
    });
    /* "Score Target Step" repeats the buttons. A distractor or probe step is still announced. */
    const heading=$('.score-buttons',card)?.previousElementSibling;
    const plain=()=>heading&&heading.classList.toggle('cc-plain',/^score (teaching|target) step$/i.test(clean(heading.textContent)));
    const crowd=()=>{const many=$$('.behavior-row',list).length>6;list.classList.toggle('cc-many',many);card.classList.toggle('cc-crowded',many)};
    const watch=(node,fn)=>{fn();new MutationObserver(fn).observe(node,{childList:true,characterData:true,subtree:true})};
    watch($('.score-buttons',card),stack);
    if(heading)watch(heading,plain);
    watch(list,crowd);
    new MutationObserver(apply).observe(page,{attributes:true,attributeFilter:['class']});
    query.addEventListener?query.addEventListener('change',apply):query.addListener(apply);
    apply();
  }

  /* ----- 1. Programs already built like Colors: only make sure they show their own name ----- */
  function nameOnly(name){
    const apply=()=>{
      const h1=$('#appTitle'),h2=$('#setupPage .setup-banner h2');
      if(h1&&h1.textContent!==titleText(name))h1.textContent=titleText(name);
      if(h2&&h2.textContent!==headingText(name))h2.textContent=headingText(name);
    };
    apply();
    [$('#appTitle'),$('#setupPage .setup-banner h2')].filter(Boolean).forEach(n=>new MutationObserver(apply).observe(n,{childList:true,characterData:true,subtree:true}));
    /* 1:1 Count adds its Save bar above the cards; Colors keeps Save at the foot of Program Setup. */
    const bar=$('#countingSaveToolbar'),card=$('#setupPage .setup-columns > :first-child');
    if(bar&&card){bar.classList.add('cc-docked');card.append(bar)}
    /* Colors pins Save to the foot of Program Setup; do the same where a program leaves it at the end of the scroll. */
    const pin=()=>$$('#setupPage .setup-columns .setup-body>.setup-save-dock').forEach(dock=>{
      if(getComputedStyle(dock).position==='sticky')return;
      const pad=getComputedStyle(dock.parentElement);
      dock.classList.add('cc-pinned');
      dock.style.setProperty('bottom','-'+pad.paddingBottom,'important');
      dock.style.setProperty('margin','12px -'+pad.paddingRight+' -'+pad.paddingBottom+' -'+pad.paddingLeft,'important');
    });
    pin();setTimeout(pin,400);
    const body=$('#setupPage .setup-columns > :first-child .setup-body');
    if(body)uniform(body);
    runFit();
  }

  /* ----- 2. Programs that already have a setup screen and a run screen: restyle the setup screen ----- */
  function dress(name,page){
    root.classList.add('cc-dress');
    page.classList.add('cc-dressed-page','cc-block');
    const ownHeader=$(':scope > header',page);
    const sharedHeader=ownHeader?null:$(':scope > header',page.parentElement);
    const runButton=$('#runBtn')||$$('button',page).find(b=>/^run program/i.test(label(b)));

    const head=el('div','cc-header'),actions=el('div','cc-actions');
    head.append(el('h1','cc-title',titleText(name)),actions);
    if(studentName())actions.append(el('span','cc-student','Student: '+studentName()));
    if(sharedHeader)$$('button,a[href]',sharedHeader).filter(b=>b!==runButton&&!/setup|run program/i.test(label(b))).forEach(own=>{
      actions.append(button(label(own),'',()=>own.click()));
    });
    const proxyRun=button('Run Program →','cc-primary',()=>runButton&&runButton.click());
    if(runButton)actions.append(proxyRun);
    if(ownHeader)ownHeader.classList.add('cc-own-gone');

    const banner=makeBanner(name);
    let columns=$(':scope > .setup-columns',page);
    const panels=$$(':scope > .hv-panel, :scope > .hv-guide, :scope > .add-panel, :scope > .add-guide',page);
    if(!columns&&panels.length>=2){columns=el('div');page.insertBefore(columns,panels[0]);panels.forEach(n=>columns.append(n))}
    const cards=columns?$$(':scope > .card, :scope > .hv-panel, :scope > .hv-guide, :scope > .add-panel, :scope > .add-guide',columns):[];

    /* Program Setup on the left, Instructions on the right, with Colors card headings. */
    let setupCard=null,instrBody=null,scope=page;
    if(columns&&columns!==page&&cards.length>=2){
      columns.classList.add('cc-columns');
      cards.slice(0,2).forEach((card,i)=>{
        const title=el('div','cc-card-head',i?'☷  Instructions':'⚙  Program Setup'),body=el('div','cc-card-body '+(i?'cc-instr-slot':'cc-slot cc-setup-slot'));
        while(card.firstChild)body.appendChild(card.firstChild);
        $$('details',body).forEach(d=>d.open=true);
        card.classList.add('cc-card');
        card.append(title,body);
        hideOwnTitle(body);
        if(i)instrBody=body;else{setupCard=card;uniform(body)}
      });
    }
    const top=ownHeader?[head,banner]:[banner];
    const anchor=page.firstChild;
    top.forEach(n=>page.insertBefore(n,anchor));
    if(sharedHeader)page.parentElement.insertBefore(head,sharedHeader);
    if(runButton)runButton.classList.add('cc-own-gone');
    addSaveDock(setupCard||page,page);
    tidySpaces(page);
    if(instrBody)numberInstructions(instrBody);

    const syncRun=()=>{
      const showing=!page.hidden&&getComputedStyle(page).display!=='none'&&!$('#runPage.active');
      proxyRun.disabled=!!runButton&&runButton.disabled;
      if(sharedHeader){head.hidden=!showing;head.style.display=showing?'':'none';sharedHeader.classList.toggle('cc-own-gone',showing)}
    };
    const watch=new MutationObserver(syncRun);
    watch.observe(page,{attributes:true,attributeFilter:['hidden','class','style']});
    if($('#runPage'))watch.observe($('#runPage'),{attributes:true,attributeFilter:['hidden','class','style']});
    if(runButton)watch.observe(runButton,{attributes:true,attributeFilter:['disabled']});

    const pill=$('.cc-pill',banner);
    const syncPill=()=>{pill.textContent=pillText(page)};
    page.addEventListener('change',()=>setTimeout(syncPill,0));
    syncPill();setTimeout(syncPill,600);
    syncRun();setTimeout(syncRun,600);
  }

  /* ----- 3. One-page programs: build the setup screen and show the trial screen on Run ----- */
  const SETUP=['section.program-setup','details#setupPanel','details#setupFold','details#setupDisclosure','details#setup','section.setup','div.box.setup','section.panel.setup'];
  const INSTRUCTIONS=['section.alpha-instructions','details#compassWordProblemsInstructions','details#instructionsPanel','details#instructionsFold','details#instructionsDisclosure','details#instructions','section.program-instructions','section.instructions','section.panel.instructions','details[id*="nstructions"]','section[id*="nstructions"]','div#instructionsFold'];
  const CONTAINER='section,details,article,.card,.panel,.box';

  function find(list,toggleIds,headingRe){
    for(const s of list){const n=$(s);if(n)return n}
    for(const id of toggleIds){const n=doc.getElementById(id);if(n)return n.closest(CONTAINER)}
    const h=$$('h1,h2,h3,h4,summary,.setup-title,b,strong').find(n=>headingRe.test(clean(n.textContent)));
    return h?h.closest(CONTAINER):null;
  }

  /* Open a moved panel and hide its own fold header, keeping any real buttons in it. */
  function open(section){
    section.classList.add('cc-moved');
    section.classList.remove('collapsed','closed','is-collapsed');
    if(section.tagName==='DETAILS')section.open=true;
    const isToggle=b=>/^[▾▸▼▲+−\-⌄›>]?$/.test(label(b))||/^(show|hide) /i.test(label(b))||/toggle|collapse|fold-head|accHead/i.test(b.className+' '+b.id);
    const kids=Array.from(section.children).filter(k=>!/^(SCRIPT|STYLE)$/.test(k.tagName));
    let header=null;
    if(section.tagName==='DETAILS')header=$(':scope > summary',section);
    else if(kids.length>1){
      const first=kids[0];
      const looksLikeHeader=/head|bar|title|toggle|acc/i.test(first.className)||first.tagName==='BUTTON'||!!$$('button',first).find(isToggle);
      if(looksLikeHeader&&!$('select,input,textarea',first))header=first;
    }
    if(header){
      const real=$$('button',header).filter(b=>b!==header&&!isToggle(b));
      if(!real.length)header.classList.add('cc-gone');
      else Array.from(header.children).forEach(c=>{if(!real.some(b=>c===b||c.contains(b)))c.classList.add('cc-gone')});
    }
    kids.filter(k=>k!==header).forEach(body=>{
      const folded=body.hidden||body.classList.contains('hide')||getComputedStyle(body).display==='none'||kids.length<=2;
      if(!folded)return;
      body.hidden=false;body.classList.remove('hide');
      body.classList.add('cc-open');
      if(/grid/i.test(body.className))body.classList.add('cc-grid');
    });
    $$('details',section).forEach(d=>d.open=true);
  }

  function makeSteps(){
    const items=[];
    const live=$('#instruction');
    const steps=$$('.trialchain .step, .flow .step').map(s=>{
      const copy=s.cloneNode(true);
      if(copy.firstElementChild&&/^\d+$/.test(clean(copy.firstElementChild.textContent)))copy.firstElementChild.remove();
      return clean(copy.textContent).replace(/^\d+[.)]?\s*/,'');
    }).filter(Boolean);
    const description=clean(config().description)||clean($('.program-title p, .program-card p')?.textContent);
    const sd=()=>{const t=clean(live&&live.textContent).replace(/^[“"]|[”"]$/g,'');return t?'“'+t+'”':''};
    let sdItem=null;
    const addSd=()=>{if(sd()){sdItem={sd:true};items.push(sdItem)}};
    if(steps.length){
      items.push({text:steps[0]});
      addSd();
      if(description)items.push({text:description});
      steps.slice(1).filter(t=>!/^deliver sd/i.test(t)).forEach(t=>items.push({text:t}));
    }else{
      addSd();
      if(description)items.push({text:description});
    }
    const own=config().instructions||config().program_instructions;
    const flatten=(v,key)=>{
      if(typeof v==='string')items.push({head:key,text:clean(v)});
      else if(Array.isArray(v))v.forEach(x=>flatten(x,key));
      else if(v&&typeof v==='object')Object.entries(v).forEach(([k,x])=>flatten(x,k.replace(/_/g,' ').replace(/^./,c=>c.toUpperCase())));
    };
    if(own)flatten(own);
    const list=el('ol','cc-steps');
    items.forEach((item,i)=>{
      const li=el('li'),box=el('div');
      if(item.sd){
        const value=el('span','',sd());
        box.append(el('strong','','SD: '),value);
        if(live)new MutationObserver(()=>{value.textContent=sd()}).observe(live,{childList:true,characterData:true,subtree:true});
      }else{
        if(item.head)box.append(el('strong','',item.head+': '));
        box.append(doc.createTextNode(item.text));
      }
      li.append(el('b','',String(i+1)),box);list.append(li);
    });
    return list;
  }

  function chainSpaces(from){
    for(let n=from.parentElement;n&&n!==doc.documentElement;n=n.parentElement){
      Array.from(n.childNodes).forEach(c=>{if(c.nodeType===3&&c.nodeValue.includes('\u00a0')&&!c.nodeValue.trim())c.nodeValue=' '});
    }
  }

  function split(name){
    const setup=find(SETUP,['setupToggle','toggleSetup'],/^\W{0,3}\s*program setup/i);
    if(!setup||setup===doc.body)return;
    let instructions=find(INSTRUCTIONS,['instructionToggle','instructionsToggle','toggleInstructions'],/^\W{0,3}\s*(program )?instructions$/i);
    if(instructions&&(instructions===setup||instructions.contains(setup)||setup.contains(instructions)))instructions=null;
    const home=setup.parentElement;

    /* Short honesty notices (demo, not saved) must stay visible on the setup screen. */
    const notices=[];
    $$('body *').forEach(n=>{
      if(n.closest('script,style,select,#compassV25ReviewLauncher')||setup.contains(n)||(instructions&&instructions.contains(n)))return;
      const t=clean(n.textContent);
      if(n.closest('button')||$('button',n)||t.length<12||t.length>190||!WARNING.test(t))return;
      if(Array.from(n.children).some(c=>WARNING.test(c.textContent)&&clean(c.textContent).length>=8))return;
      if(n.hidden||getComputedStyle(n).display==='none')return;
      const text=t.replace(/^[·\s]*\d+ total recorded\s*·\s*/i,'');
      if(!notices.includes(text))notices.push(text);
    });

    const head=el('div','cc-header'),actions=el('div','cc-actions');
    head.id='ccHeader';
    head.append(el('h1','cc-title',titleText(name)),actions);
    if(studentName())actions.append(el('span','cc-student','Student: '+studentName()));

    const page=el('div');page.id='ccPage';
    const banner=makeBanner(name);
    page.append(banner);
    notices.slice(0,2).forEach(t=>page.append(el('div','cc-notice',t)));

    const card=(title,slotClass)=>{
      const c=el('article','cc-card'),body=el('div','cc-card-body cc-slot '+slotClass);
      c.append(el('div','cc-card-head',title),body);
      return [c,body];
    };
    const [left,leftBody]=card('⚙  Program Setup','cc-setup-slot');
    const [right,rightBody]=card('☷  Instructions','cc-instr-slot');
    const columns=el('div','cc-columns');columns.append(left,right);page.append(columns);

    const steps=instructions?null:makeSteps();
    home.insertBefore(head,setup);
    home.insertBefore(page,setup);
    leftBody.append(setup);open(setup);
    if(instructions){rightBody.append(instructions);open(instructions)}else rightBody.append(steps);

    tidySpaces(page);
    chainSpaces(head);
    hideOwnTitle(leftBody);
    uniform(leftBody);
    if(instructions){hideOwnTitle(rightBody);numberInstructions(rightBody)}
    addSaveDock(left,setup);

    /* "Apply Setup" happens for you: live until the first run, and again on Run after a change. */
    const applyButtons=()=>$$('button',setup).filter(b=>/^apply\b.*setup/i.test(label(b)));
    const applyNow=()=>{
      const list=applyButtons(),visible=list.filter(b=>b.offsetParent!==null||b.classList.contains('cc-gone'));
      const pick=visible.find(b=>/^apply setup$/i.test(label(b)))||visible[0]||list[0];
      if(pick)pick.click();
    };
    applyButtons().filter(b=>/^apply setup$/i.test(label(b))).forEach(b=>b.classList.add('cc-gone'));

    let dirty=false,hasRun=false;
    const pill=$('.cc-pill',banner);
    const syncPill=()=>{pill.textContent=pillText(setup)};
    setup.addEventListener('change',()=>{
      dirty=true;
      setTimeout(()=>{if(!hasRun&&applyButtons().length){applyNow();dirty=false}syncPill()},0);
    });
    syncPill();setTimeout(syncPill,600);

    const show=mode=>{
      root.classList.toggle('cc-setup',mode==='setup');
      root.classList.toggle('cc-run',mode==='run');
      window.scrollTo(0,0);
      window.dispatchEvent(new Event('resize'));
    };
    actions.append(
      button('← Setup','cc-back',()=>show('setup')),
      button('Run Program →','cc-primary cc-run-btn',()=>{
        const old=$('#ccProbe',page);if(old)old.remove();
        if($('#compassV251ProbeMode')?.value==='probe'){
          const warn=el('div','cc-notice','Probe review only: clinical probe scoring is not yet activated. Switch to Teaching to run trials.');
          warn.id='ccProbe';page.insertBefore(warn,columns);return;
        }
        if(dirty){applyNow();dirty=false}
        hasRun=true;show('run');
      })
    );

    /* Everything that is not on the setup screen belongs to the trial screen. */
    const keep=n=>/^(SCRIPT|STYLE|LINK|TEMPLATE|NOSCRIPT|DIALOG)$/.test(n.tagName)||n===head||n===page||
      /toast|modal|overlay|dialog|offline/i.test(n.id+' '+(typeof n.className==='string'?n.className:''))||
      getComputedStyle(n).position==='fixed'||(studentName()&&/footer-nav/.test(n.className));
    const chain=[];
    for(let n=page;n&&n!==doc.body;n=n.parentElement)chain.push(n);
    const tag=()=>chain.forEach(n=>{
      if(n!==page)n.classList.add('cc-anc');
      Array.from(n.parentElement.children).forEach(s=>{
        if(s!==n&&!chain.includes(s)&&!s.classList.contains('cc-hide')&&!keep(s))s.classList.add('cc-hide');
      });
    });
    root.classList.add('cc-split');
    tag();
    chain.forEach(n=>new MutationObserver(tag).observe(n.parentElement,{childList:true}));
    show('setup');
  }

  function init(){
    const name=clean(config().program_name);
    if(!name)return;
    const page=$('#setupPage');
    if(page&&$('#appTitle')&&$('.setup-banner',page)&&$('.setup-columns',page))return nameOnly(name);
    if(page&&$('#runPage'))return dress(name,page);
    return split(name);
  }

  function fitCards(){
    const columns=$('.cc-columns');
    if(!columns||!columns.getBoundingClientRect().height)return;
    const room=window.innerHeight-(columns.getBoundingClientRect().top+window.scrollY)-26;
    root.style.setProperty('--cc-card-h',Math.max(440,Math.round(room))+'px');
  }
  window.addEventListener('resize',fitCards);
  [0,300,1200].forEach(ms=>setTimeout(fitCards,ms+60));

  const start=()=>setTimeout(()=>{try{init()}catch(error){console.error('COMPASS setup screen',error)}finally{reveal()}},0);
  if(doc.readyState==='loading')doc.addEventListener('DOMContentLoaded',start,{once:true});else start();
})();
