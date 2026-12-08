function mountEdu({audio, getLevel, openDialog, closeDialog, notify, highlight}) {
  const profile = createEduProfile();
  const strip = document.getElementById('eduStrip');
  const entry = document.getElementById('eduEntry');
  const modeNames = {'off':'关闭 · 纯玩','math-l1':'数学数感 L1','en-l1':'英语工地 L1','mix-l2':'双语进阶 L2'};
  function node(tag, cls, text) {
    const el = document.createElement(tag);
    if (cls) el.className = cls;
    if (text !== undefined) el.textContent = text;
    return el;
  }
  function dots(value, slots=value) {
    const group = node('span','edu-blocks');
    group.setAttribute('aria-hidden','true');
    // Bundle ten blocks into a rod so even the last delivery fits on one line.
    for (let i=0;i<Math.floor(value/10);i++) group.append(node('i','edu-ten'));
    for (let i=0;i<value%10;i++) group.append(node('i','edu-unit'));
    for (let i=value;i<slots;i++) group.append(node('i','edu-empty'));
    return group;
  }
  let orderButton=null;
  function showOrder(cue,replay) {
    orderButton?.remove();orderButton=null;
    if (!cue) return;
    orderButton=node('button','edu-order');
    orderButton.style.setProperty('--soil',cue.color);
    orderButton.setAttribute('aria-label','重听订单 · '+cue.speech);
    orderButton.append(node('i','edu-swatch'),node('b','',cue.label));
    if (cue.mixed) orderButton.append(dots(cue.done,cue.needed),node('small','',cue.done+' / '+cue.needed));
    orderButton.onclick=replay;strip.prepend(orderButton);
  }
  function show(cue, replay, playPlace) {
    const button = node('button','edu-pill');
    button.type='button';button.onclick=replay;
    button.setAttribute('aria-label','重读 · '+cue.speech);
    button.style.setProperty('--soil',cue.color || '#a87443');
    if (cue.kind==='sum') {
      for (const [i,n] of [cue.prevBuilt,cue.addedCount,cue.newBuilt].entries()) {
        if (i) button.append(node('b','edu-sign',i===1?'+':'='));
        const term=node('span','edu-term');
        term.append(dots(n),node('b','',n));button.append(term);
      }
    } else {
      if (cue.kind==='count') button.append(dots(cue.bagCount,cue.capacity));
      if (cue.color && cue.kind==='word') button.append(node('i','edu-swatch'));
      button.append(node('b','',cue.label));
    }
    button.append(node('small','',cue.detail));
    strip.replaceChildren(button);
    if (orderButton) strip.prepend(orderButton);
    if (cue.place) {
      const place=node('button','edu-place',cue.place.label);
      place.onclick=playPlace;place.setAttribute('aria-label','听场景 · '+cue.place.label);strip.append(place);
    }
    strip.hidden=false;
  }
  const dialog=document.getElementById('dlg');
  const engine=createEduEngine(profile,audio,{show,order:showOrder,highlight,inDialog:()=>dialog.open,
    clear(){orderButton=null;strip.hidden=true;strip.replaceChildren()}
  });
  function apply() {
    closeDialog();
    engine.onLevelEnter(...getLevel());
  }
  function panel() {
    openDialog('家长学习设置',`<div class="edu-panel">
      <fieldset><legend>工地学习模式</legend><div class="edu-modes"></div></fieldset>
      <section><h3>今日学习</h3><p id="eduReport"></p><p id="eduWords"></p></section>
      <details><summary>学习档案 · 导出与导入</summary>
      <label for="eduJson">档案 JSON</label><textarea id="eduJson" rows="4" spellcheck="false" placeholder="在这里粘贴学习档案"></textarea>
      <div class="edu-tools"><button id="eduExport">导出 JSON</button><button id="eduImport">导入并应用</button></div>
      <small>导出后可复制文本备份。导入会替换当前学习档案。</small><p id="eduResult" role="status"></p></details>
      <button class="primary" id="eduApply">保存并回到工地</button></div>`);
    const root=document.querySelector('.edu-panel');
    const date=profile.today();
    root.querySelector('#eduReport').textContent='数数与合并 '+date.mathEvents+' 次 · 首次听到 '+date.newWords.length+' 个词 · 答对 '+date.quizzesSolved+' 题 · 完成 '+date.ordersDone+' 单';
    root.querySelector('#eduWords').textContent=date.newWords.join(' · ');
    for (const mode of EDU_MODES) {
      const label=node('label','edu-option'),radio=node('input');
      radio.type='radio';radio.name='eduMode';radio.value=mode;radio.checked=profile.mode===mode;
      label.append(radio,document.createTextNode(modeNames[mode]));root.querySelector('.edu-modes').append(label);
    }
    root.querySelector('#eduApply').onclick=()=>{
      const mode=root.querySelector('input:checked').value;
      if (mode===profile.mode) {closeDialog();return}
      const saved=profile.setMode(mode);
      apply();if(!saved)notify('设置已在本次游戏生效，设备存储不可用。');
    };
    const box=root.querySelector('#eduJson'),result=root.querySelector('#eduResult');
    root.querySelector('#eduExport').onclick=()=>{
      box.value=profile.exportData();box.focus();box.select();result.textContent='学习档案已选中，可以复制保存。';
    };
    root.querySelector('#eduImport').onclick=()=>{
      const imported=profile.importData(box.value);
      if(!imported.ok){result.textContent=imported.error;return}
      apply();notify('学习档案已导入。');
    };
  }
  // A completed egg and a completed finish challenge are independent for each playthrough.
  let quizOpen=false;
  function closeQuiz() {
    if (!quizOpen) return;
    quizOpen=false;
    audio.stopSpeech();
  }
  function challenge(kind,id,round,level,proceed) {
    if (profile.mode==='off' || profile.quizSolved(kind,id,round)) return false;
    const quiz=createEduQuiz(profile.mode,id,level,()=>{
      profile.completeQuiz(kind,id,round);
    });
    if (!quiz) return false;
    openDialog('工地小挑战',`<section class="edu-quiz">
      <button class="edu-listen" aria-label="重听题目">🔊</button>
      <div class="edu-question"></div><div class="edu-answers"></div>
      <button class="edu-skip"></button></section>`);
    quizOpen=true;
    const root=dialog.querySelector('.edu-quiz'),q=quiz.question;
    const listen=root.querySelector('.edu-listen'),skip=root.querySelector('.edu-skip');
    const prompt=root.querySelector('.edu-question'),options=root.querySelector('.edu-answers');
    let leaving=false;
    function live(){return quizOpen && !leaving && dialog.open && root.isConnected}
    function leave(stars=false) {
      if (!live()) return;
      leaving=true;closeQuiz();proceed();
      if (stars) {
        const burst=node('span','edu-stars','★  ✦  ★');burst.setAttribute('aria-hidden','true');
        dialog.append(burst);setTimeout(()=>burst.remove(),1000);
      }
    }
    function pieces(item) {
      const group=node('span','edu-pictures');
      for(let i=0;i<item.count;i++){
        const piece=node('span',i>=item.count-(item.removed || 0)?'edu-removed':'');
        const image=node('img');image.src=ART[item.image];image.alt='';
        piece.append(image);group.append(piece);
      }
      return group;
    }
    skip.textContent=kind==='egg'?'跳过直接看彩蛋':'回到完工庆祝';skip.onclick=()=>leave();
    let listenToken=0;
    const listenAgain=()=>{
      const token=++listenToken;let heard=false;
      const started=audio.speakText({text:q.speech,lang:q.lang,audioKey:q.audioKey,force:true,
        onStart:()=>{heard=true;if(q.word)profile.record([],q.word)}});
      // A matching picture also makes listening questions playable with sound off.
      if (!q.pictures.length) {
        const reveal=()=>{if(live() && token===listenToken && !heard)prompt.replaceChildren(pieces(quiz.reference))};
        if (started) setTimeout(reveal,1500);else reveal();
      }
    };
    listen.onclick=listenAgain;
    for (const [i,item] of q.pictures.entries()) {
      if(i)prompt.append(node('b','edu-plus','+'));
      prompt.append(pieces(item));
    }
    if (!q.pictures.length) prompt.append(node('span','edu-listen-hint','听一听，点图片'));
    for (const [i,choice] of q.choices.entries()) {
      const button=node('button','edu-answer');button.setAttribute('aria-label',choice.label);
      if(choice.number!==undefined){
        const group=node('span','edu-answer-dots');
        for(let j=0;j<choice.number;j++)group.append(node('i'));
        button.append(node('strong','',choice.number),group);
      } else button.append(pieces(choice));
      button.onclick=()=>{
        if (!live()) return;
        const result=quiz.answer(i);
        if(result==='locked')return;
        if(result==='retry'){
          if(button.classList.contains('edu-retry'))return;
          button.classList.add('edu-retry');setTimeout(()=>button.classList.remove('edu-retry'),400);
          audio.speakText({text:'Try again!',lang:'en-US',audioKey:'edu-try-again',force:true});return;
        }
        for(const b of options.children)b.disabled=true;
        listen.disabled=true;skip.disabled=true;
        button.classList.add('edu-correct');button.append(node('span','edu-answer-star','★'));
        const praise=q.lang!=='en-US'?{text:'真棒！'}:
          kind==='win'?{text:'Awesome!',audioKey:'edu-awesome'}:{text:'Great job!',audioKey:'edu-great'};
        audio.speakText({...praise,lang:q.lang,force:true});
        const greeting=audio.speech,deadline=performance.now()+2400;
        function continueAfterPraise(){
          if(!live())return;
          if(greeting && audio.speech===greeting && performance.now()<deadline)setTimeout(continueAfterPraise,120);
          else leave(true);
        }
        setTimeout(continueAfterPraise,950);
      };
      options.append(button);
    }
    listenAgain();
    return true;
  }
  function winButton(parent,id,round,level,back) {
    if(profile.mode==='off')return;
    const done=profile.quizSolved('win',id,round);
    const button=node('button','edu-win-quiz',done?'★ 小河狸问答完成':'🦫 小河狸问答');
    button.disabled=done;button.onclick=()=>challenge('win',id,round,level,back);parent.append(button);
  }
  dialog.addEventListener('close',()=>{
    if (!dialog.open) closeQuiz();
  });
  let press=null, timer=0;
  function cancel() {
    clearTimeout(timer);press=null;entry.classList.remove('edu-holding');
  }
  function begin(id) {
    if(press!==null || document.querySelector('dialog[open]'))return;
    press=id;entry.classList.add('edu-holding');
    timer=setTimeout(()=>{cancel();panel()},1200);
  }
  function release(id) {
    if(press!==id)return;
    cancel();navigator.vibrate?.(12);notify('长按打开家长学习设置');
  }
  entry.onpointerdown=e=>{
    if(!e.isPrimary||e.button!==0)return;
    e.preventDefault();entry.setPointerCapture(e.pointerId);begin(e.pointerId);
  };
  entry.onpointermove=e=>{
    if(press!==e.pointerId)return;
    const r=entry.getBoundingClientRect();
    if(e.clientX<r.left||e.clientX>r.right||e.clientY<r.top||e.clientY>r.bottom)cancel();
  };
  entry.onpointerup=e=>release(e.pointerId);
  entry.onpointerleave=entry.onpointercancel=entry.onlostpointercapture=entry.onblur=cancel;
  entry.oncontextmenu=e=>e.preventDefault();
  entry.onkeydown=e=>{
    if(e.key!=='Enter'&&e.key!==' ')return;
    e.preventDefault();e.stopPropagation();if(!e.repeat)begin('key');
  };
  entry.onkeyup=e=>{if(e.key==='Enter'||e.key===' '){e.preventDefault();release('key')}};
  window.addEventListener('blur',cancel);
  document.addEventListener('visibilitychange',()=>{if(document.hidden)cancel()});
  return Object.assign(engine,{challenge,winButton,closeQuiz});
}
