// Lessons publish a view model. Neither lesson logic nor the profile knows about the canvas.
function createEduEngine(profile, audio, ui, random=Math.random) {
  let scene=null, piles=[], left=[], order=null, pending=null, retryTimer=0;
  function clearPending() { clearTimeout(retryTimer); retryTimer=0; pending=null }
  function clean() {
    clearPending(); order=null;
    ui.highlight(null);ui.clear();audio.stopSpeech();
  }
  function play(force, cue) {
    if (!cue || profile.mode === 'off') return;
    return audio.speakText({
      text:cue.speech, lang:cue.lang, audioKey:cue.audioKey, force,
      onStart:() => { if (cue.word && profile.mode !== 'off') profile.record([],cue.word) }
    });
  }
  function announce(cue, retry=false) {
    clearPending();
    pending=cue;
    if (!audio.active) return; // First touch unlocks the mixer.
    if (play(false,cue) || !retry || !audio.soundOn || !audio.canSpeakText) { pending=null; return }
    // Keep only the latest order instruction while the shared automatic cooldown runs.
    const deadline=performance.now()+9000;
    function retryWhenQuiet() {
      retryTimer=0;
      if (!audio.active || !audio.soundOn || ui.inDialog() || performance.now()>=deadline || play(false,pending)) {
        pending=null;return;
      }
      retryTimer=setTimeout(retryWhenQuiet,400);
    }
    retryTimer=setTimeout(retryWhenQuiet,Math.max(350,5250-(performance.now()-audio.lastAuto)));
  }
  function present(cue, instruction=null) {
    const replay=instruction?.detail ? instruction : cue;
    ui.show(cue, () => play(true,replay), () => play(true,cue.place));
    if (retryTimer && pending?.completed && !instruction?.completed) {
      // Children often hold the dig button. Keep the cheer, drop the old order's directions.
      pending={completed:true,lang:'en-US',speech:'Awesome! Order done!',audioKey:'edu-order-done'};
      return;
    }
    announce(instruction || cue, !!instruction);
  }
  function available() {
    const stock=new Map();
    piles.forEach((p,i)=>{if(left[i]>0)stock.set(p[2],(stock.get(p[2])||0)+left[i])});
    return stock;
  }
  function assign(stock, previous=null) {
    order=null;
    if (stock.size<2) return;
    const targets=[...stock.keys()].filter(i=>i!==previous);
    const material=targets[Math.floor(random()*targets.length)];
    const limit=profile.mode==='mix-l2' ? Math.min(3,stock.get(material)) : 1;
    order={material,needed:1+Math.floor(random()*limit),done:0,wrongDigStreak:0};
  }
  function orderCue() {
    if (!order) return null;
    const {material,needed,done}=order, item=EDU_MATERIALS[material];
    const mixed=profile.mode==='mix-l2';
    const count=EDU_NUMBERS[needed] ?? String(needed);
    const speech=mixed?"Let's dig "+count+(needed===1?' scoop of ':' scoops of ')+item.en+'!':"Let's dig "+item.en+'!';
    const audioKey=['edu-dig'];
    if(mixed)audioKey.push('edu-num-'+needed,needed===1?'edu-scoop':'edu-scoops');
    audioKey.push('edu-mat-'+material);
    return {label:item.en,color:item.color,audioKey,needed,done,mixed,speech,lang:'en-US',word:item.en};
  }
  function showOrder() {
    const cue=orderCue();
    ui.order(cue,()=>play(true,cue));
    return cue;
  }
  function fillOrder(material) {
    if (!order) return null;
    const stock=available(), target=EDU_MATERIALS[order.material].en, dug=EDU_MATERIALS[material].en;
    let feedback=null;
    if (material===order.material) {
      order.wrongDigStreak=0;
      ui.highlight(null);
      if (++order.done===order.needed) {
        profile.record(['ordersDone']);
        assign(stock,material);
        const next=orderCue();
        feedback={completed:true,speech:'Awesome! Order done!'+(next?' '+next.speech:''),
          audioKey:['edu-order-done',...(next?.audioKey || [])],detail:'★ 订单完成',word:next?.word};
      }
    } else {
      order.wrongDigStreak++;
      if (order.wrongDigStreak===2 && stock.size>=2) ui.highlight(order.material);
      feedback={speech:"That's "+dug+"! Let's find "+target+"!",audioKey:['edu-thats','edu-mat-'+material,'edu-find','edu-mat-'+order.material],
        detail:dug+' → '+target,word:[dug,target]};
    }
    if (order && stock.size<2) {
      order=null;ui.highlight(null);
      feedback=null;
    }
    showOrder();
    return feedback && {...feedback,lang:'en-US'};
  }
  function onLevelEnter(levelIndex, level, remaining=[], bagCount=0) {
    scene=EDU_LEVELS[levelIndex] || null;
    piles=level?.piles || [];left=remaining;
    clean();
    if (!scene || !level || profile.mode==='off') return;
    if (profile.mode==='math-l1') {
      present({kind:'count',bagCount,capacity:level.capacity,label:bagCount+' / '+level.capacity,
        detail:'数数运土箱',lang:'zh-CN',speech:'运土箱里有'+bagCount+'铲，还能装'+(level.capacity-bagCount)+'铲。'});
      return;
    }
    assign(available());
    const instruction=showOrder();
    const buildKeys=['edu-build','edu-home-'+levelIndex];
    present({kind:'goal', label:scene.home, detail:level.home, word:scene.home, lang:'en-US',
      place:{label:scene.env,word:scene.env,lang:'en-US',speech:scene.env+'. '+scene.envPhrase},
      audioKey:buildKeys,speech:EDU_PROMPTS.build(scene.home)},instruction && {...instruction,
        speech:EDU_PROMPTS.build(scene.home)+' '+instruction.speech,audioKey:[...buildKeys,...instruction.audioKey],word:[scene.home,instruction.word]});
  }
  function onDig(materialIdx, bagCount, capacity, totalLeft) {
    if (profile.mode === 'off') return;
    const math = profile.mode !== 'en-l1', mixed = profile.mode === 'mix-l2';
    const material = EDU_MATERIALS[materialIdx];
    profile.record(math ? ['dugCount','mathEvents'] : ['dugCount']);
    const feedback=fillOrder(materialIdx);
    if (!math) {
      present({kind:'word', label:material.en, detail:feedback?.detail || material.zh, color:material.color,
        word:material.en, lang:'en-US', audioKey:'edu-mat-'+materialIdx, speech:material.en+'!'},feedback);
      return;
    }
    const full = bagCount===capacity, oneMore = bagCount===capacity-1;
    const count = EDU_NUMBERS[bagCount] ?? String(bagCount);
    const tail = full ? EDU_PROMPTS.full : oneMore ? EDU_PROMPTS.last : material.en+'!';
    const zh = full ? '满啦！去卸土！' : oneMore ? '再来一铲！' : '';
    present({kind:'count', bagCount, capacity, full, oneMore, color:material.color,
      label:bagCount+' / '+capacity, detail:feedback?.detail || (mixed ? tail : zh || (totalLeft===0?'土堆挖完啦':'铲土')),
      word:mixed ? [count, ...(full ? ['full'] : oneMore ? ['one','more'] : [material.en])] : null,
      audioKey:mixed && EDU_NUMBERS[bagCount] ? ['edu-num-'+bagCount,full?'edu-full':oneMore?'edu-one-more':'edu-mat-'+materialIdx] : null,
      lang:mixed?'en-US':'zh-CN', speech:mixed ? count+'! '+tail : bagCount+'铲！'+zh},feedback);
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
      if (pending && audio.active && !retryTimer) announce(pending,true);
    }
  };
}
