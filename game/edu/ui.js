function mountEdu({audio, getLevel, openDialog, closeDialog, notify}) {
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
    if (cue.place) {
      const place=node('button','edu-place',cue.place.label);
      place.onclick=playPlace;place.setAttribute('aria-label','听场景 · '+cue.place.label);strip.append(place);
    }
    strip.hidden=false;
  }
  const engine=createEduEngine(profile,audio,{show,clear(){strip.hidden=true;strip.replaceChildren()}});
  function apply() {
    engine.reset();
    closeDialog();
    const [id,level]=getLevel();
    engine.onLevelEnter(id,level);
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
    root.querySelector('#eduReport').textContent='数数与合并 '+date.mathEvents+' 次 · 首次听到 '+date.newWords.length+' 个词';
    root.querySelector('#eduWords').textContent=date.newWords.join(' · ');
    for (const mode of EDU_MODES) {
      const label=node('label','edu-option'),radio=node('input');
      radio.type='radio';radio.name='eduMode';radio.value=mode;radio.checked=profile.mode===mode;
      label.append(radio,document.createTextNode(modeNames[mode]));root.querySelector('.edu-modes').append(label);
    }
    root.querySelector('#eduApply').onclick=()=>{
      const saved=profile.setMode(root.querySelector('input:checked').value);
      apply();if(!saved)notify('设置已在本次游戏生效，设备存储不可用。');
    };
    const box=root.querySelector('#eduJson'),result=root.querySelector('#eduResult');
    root.querySelector('#eduExport').onclick=()=>{
      box.value=profile.exportData();box.focus();box.select();result.textContent='学习档案已选中，可以复制保存。';
    };
    root.querySelector('#eduImport').onclick=()=>{
      const imported=profile.importData(box.value);
      if(!imported.ok){result.textContent=imported.error;return}
      apply();notify(imported.saved?'学习档案已导入。':'已载入本次游戏，设备存储不可用。');
    };
  }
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
  entry.onpointercancel=entry.onlostpointercapture=entry.onblur=cancel;
  entry.oncontextmenu=e=>e.preventDefault();
  entry.onkeydown=e=>{
    if(e.key!=='Enter'&&e.key!==' ')return;
    e.preventDefault();e.stopPropagation();if(!e.repeat)begin('key');
  };
  entry.onkeyup=e=>{if(e.key==='Enter'||e.key===' '){e.preventDefault();release('key')}};
  window.addEventListener('blur',cancel);
  document.addEventListener('visibilitychange',()=>{if(document.hidden)cancel()});
  return engine;
}
