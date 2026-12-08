// Questions carry picture keys and quantities. No game state is changed by an answer.
function createEduQuiz(mode, levelId, level, solved, random=Math.random) {
  if (!EDU_LEVELS[levelId] || !level?.piles.length || !['math-l1','en-l1','mix-l2'].includes(mode)) return null;
  const between = (low,high) => low + Math.floor(random()*(high-low+1));
  const pick = list => list[between(0,list.length-1)];
  function shuffle(list) {
    const result = [...list];
    for (let i=result.length-1;i>0;i--) {
      const j=between(0,i);
      [result[i],result[j]]=[result[j],result[i]];
    }
    return result;
  }
  const material = pick(level.piles)[2], soil = EDU_MATERIALS[material];
  const img = 'soil'+material;
  const kind = pick(mode==='math-l1' ? ['count','add'] :
    mode==='en-l1' ? ['material','building'] : ['add','subtract','quantity']);
  const limit = mode==='math-l1' ? 5 : 10;
  const q = {kind, lang:'zh-CN', pictures:[], choices:[]};
  let correct;
  if (kind==='material' || kind==='building') {
    const buildings=kind==='building', table=buildings?EDU_LEVELS:EDU_MATERIALS;
    const target=buildings?levelId:material, prefix=buildings?'home':'soil';
    const label=i=>buildings?table[i].home:table[i].en;
    const seen=new Set([label(target)]),others=[];
    for(const i of shuffle(table.map((_,index)=>index))){
      const text=label(i);
      if(seen.has(text))continue;
      seen.add(text);others.push(i);
      if(others.length===2)break;
    }
    if(others.length<2)return null;
    const option=i=>({image:prefix+i,count:1,label:label(i)});
    q.lang='en-US';q.word=label(target);q.speech=q.word+'!';
    q.audioKey=(buildings?'edu-home-':'edu-mat-')+target;
    correct=option(target);q.choices=[correct,...others.slice(0,2).map(option)];
  } else if (kind==='quantity') {
    const count=between(1,3), other=pick(EDU_MATERIALS.map((_,i)=>i).filter(i=>i!==material));
    const option=(i,n)=>({image:'soil'+i,count:n,label:n+' · '+EDU_MATERIALS[i].en});
    q.lang='en-US';q.word=soil.en;q.speech="Let's find "+EDU_NUMBERS[count]+(count===1?' scoop of ':' scoops of ')+soil.en+'!';
    q.audioKey=['edu-find','edu-num-'+count,count===1?'edu-scoop':'edu-scoops','edu-mat-'+material];
    correct=option(material,count);
    q.choices=[correct,option(other,count),option(material,count%3+1)];
  } else {
    const a=between(1,kind==='add'?limit-1:limit);
    const b=kind==='add'?between(1,limit-a):kind==='subtract'?between(1,a):0;
    const answer=kind==='add'?a+b:a-b;
    q.pictures=[{image:img,count:a,removed:kind==='subtract'?b:0}];
    if (kind==='add') q.pictures.push({image:img,count:b});
    q.speech=kind==='count'?'数一数，这里有几铲'+soil.zh+'？':
      kind==='add'?'把两堆'+soil.zh+'合起来，一共有几铲？':'划掉的土运走啦，还剩几铲？';
    if(mode==='mix-l2' && kind==='add'){
      q.lang='en-US';q.speech="Let's count!";q.audioKey='edu-count';
    }
    const low=kind==='subtract'?0:1;
    const others=shuffle(Array.from({length:limit-low+1},(_,i)=>low+i).filter(n=>n!==answer));
    const option=n=>({number:n,label:String(n)});
    correct=option(answer);q.choices=[correct,...others.slice(0,2).map(option)];
  }
  q.choices=shuffle(q.choices);
  // Store the lock before calling outside code, even if the callback re-enters answer().
  let locked=false;
  return {question:q, reference:correct, answer(i) {
    if (locked) return 'locked';
    if (q.choices[i]!==correct) return 'retry';
    locked=true;solved();return 'solved';
  }};
}
