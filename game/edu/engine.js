// Lessons publish a view model. Neither lesson logic nor the profile knows about the canvas.
function createEduEngine(profile, audio, ui) {
  let current = null, scene = null, awaitingGesture = false;
  function play(force=false, cue=current) {
    if (!cue || profile.mode === 'off') return;
    audio.speakText({
      text:cue.speech, lang:cue.lang, force,
      onStart:() => { if (cue.word && profile.mode !== 'off') profile.record([],cue.word) }
    });
  }
  function present(cue) {
    current = cue;
    awaitingGesture = !audio.active;
    ui.show(cue, () => play(true), () => play(true,cue.place));
    if (!awaitingGesture) play();
  }
  function onLevelEnter(levelIndex, level) {
    if (profile.mode === 'off') return;
    const entry = scene = EDU_LEVELS[levelIndex];
    if (profile.mode === 'math-l1') { current=null; awaitingGesture=false; ui.clear(); return }
    present({kind:'goal', label:entry.home, detail:level.home, word:entry.home, lang:'en-US',
      place:{label:entry.env,word:entry.env,lang:'en-US',speech:entry.env+'. '+entry.envPhrase},
      speech:EDU_PROMPTS.build(entry.home)});
  }
  function onDig(materialIdx, bagCount, capacity, totalLeft) {
    if (profile.mode === 'off') return;
    const math = profile.mode !== 'en-l1', mixed = profile.mode === 'mix-l2';
    const material = EDU_MATERIALS[materialIdx];
    profile.record(math ? ['dugCount','mathEvents'] : ['dugCount']);
    if (!math) {
      present({kind:'word', label:material.en, detail:material.zh, color:material.color,
        word:material.en, lang:'en-US', speech:material.en+'!'});
      return;
    }
    const full = bagCount===capacity, oneMore = bagCount===capacity-1;
    const count = EDU_NUMBERS[bagCount];
    const tail = full ? EDU_PROMPTS.full : oneMore ? EDU_PROMPTS.last : material.shortEn+'!';
    const zh = full ? '满啦！去卸土！' : oneMore ? '再来一铲！' : '';
    present({kind:'count', bagCount, capacity, full, oneMore, color:material.color,
      label:bagCount+' / '+capacity, detail:mixed ? tail : zh || (totalLeft===0?'土堆挖完啦':'铲土'),
      word:mixed ? [count, ...(full ? ['full'] : oneMore ? ['one','more'] : [material.shortEn])] : null,
      lang:mixed?'en-US':'zh-CN', speech:mixed ? count+'! '+tail : bagCount+'铲！'+zh});
  }
  function onUnload(addedCount, prevBuilt, newBuilt, totalNeeded) {
    if (profile.mode === 'off') return;
    const math = profile.mode !== 'en-l1';
    profile.record(math ? ['unloadedCount','mathEvents'] : ['unloadedCount']);
    if (!math) {
      if (scene) present({kind:'word', label:scene.env, detail:scene.envPhrase, word:scene.env,
        lang:'en-US', speech:scene.env+'. '+scene.envPhrase});
      return;
    }
    const remaining = totalNeeded-newBuilt, mixed = profile.mode === 'mix-l2';
    const sum = mixed ? EDU_PROMPTS.sum(prevBuilt,addedCount,newBuilt) : prevBuilt+'加'+addedCount+'等于'+newBuilt+'！';
    let more = '';
    if (remaining===0) more = mixed ? ' '+EDU_PROMPTS.done : '盖好啦！';
    else if (remaining<=3) more = mixed ? ' '+remaining+' more!' : '还差'+remaining+'块！';
    present({kind:'sum', addedCount, prevBuilt, newBuilt, remaining, detail:remaining?'还差 '+remaining+' 块':'建好啦！',
      lang:mixed?'en-US':'zh-CN', speech:sum+more});
  }
  return {
    onLevelEnter,
    onDig, onUnload,
    get coachesWork() { return profile.mode !== 'off' && audio.canSpeakText },
    onAudioReady() {
      if (awaitingGesture && audio.active && profile.mode!=='off') {awaitingGesture=false;play()}
    },
    reset() { current=null;scene=null;awaitingGesture=false;audio.stopSpeech();ui.clear() }
  };
}
