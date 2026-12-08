const EDU_MODES = ['off','math-l1','en-l1','mix-l2'];
const EDU_STORAGE_KEY = 'little-digger-edu-v1';
const EDU_MAX_JSON = 1024 * 1024;

function createEduProfile(storage = () => window.localStorage, clock = () => new Date()) {
  const limit = 1e9, daysKept = 90;
  const additions = ['quizzesSolved','ordersDone'];
  const counters = ['dugCount','unloadedCount','mathEvents',...additions];
  const zeroCounts = () => Object.fromEntries(counters.map(key => [key,0]));
  const blank = () => ({version:1, mode:'off', stats:{...zeroCounts(), wordsHeard:{}}, dailyLog:[], quizRounds:{}});
  let data = blank();
  const object = v => v !== null && typeof v === 'object' && !Array.isArray(v);
  const shape = (v, keys) => object(v) && Object.keys(v).length === keys.length && keys.every(k => Object.hasOwn(v,k));
  const count = n => Number.isSafeInteger(n) && n >= 0 && n <= limit;
  const word = w => typeof w === 'string' && /^[a-z][a-z -]{0,47}$/.test(w) && !(w in Object.prototype);
  function parse(raw) {
    if (typeof raw !== 'string' || raw.length > EDU_MAX_JSON) throw Error('档案需要是 1 MB 以内的 JSON 文本。');
    let v;
    try { v = JSON.parse(raw) } catch { throw Error('JSON 格式有误，请检查是否复制完整。') }
    if (object(v) && !Object.hasOwn(v,'quizRounds')) v.quizRounds={};
    if (!shape(v,['version','mode','stats','dailyLog','quizRounds']) || v.version !== 1 || !EDU_MODES.includes(v.mode))
      throw Error('档案版本、字段或学习模式无效。');
    if (!object(v.quizRounds) || !Object.entries(v.quizRounds).every(([key,round])=>{
      const match=/^(egg|win)-(0|[1-9][0-9]?)$/.exec(key);
      return match && Number(match[2])<EDU_LEVELS.length && Number.isInteger(round) && round>=0 && round<=1e8;
    })) throw Error('问答的关卡或重建次数无效。');
    // M1 backups have neither of the M2 counters.
    function migrate(row) {
      if (object(row) && additions.every(k => !Object.hasOwn(row,k))) {
        for (const k of additions) row[k] = 0;
      }
    }
    migrate(v.stats);
    if (!shape(v.stats,[...counters,'wordsHeard']) || !counters.every(k => count(v.stats[k])))
      throw Error('学习次数需要是范围内的非负整数。');
    const words = v.stats.wordsHeard;
    if (!object(words) || Object.keys(words).length > 256 || !Object.entries(words).every(([w,n]) => word(w) && count(n) && n > 0))
      throw Error('词汇记录无效。');
    if (!Array.isArray(v.dailyLog) || v.dailyLog.length > daysKept) throw Error('每日记录最多保留 90 天。');
    const dates = new Set(), firstHeard = new Set();
    for (const day of v.dailyLog) {
      migrate(day);
      if (!shape(day,['date',...counters,'newWords']) || typeof day.date !== 'string' || !/^\d{4}-\d{2}-\d{2}$/.test(day.date) ||
          new Date(day.date+'T00:00:00Z').toJSON()?.slice(0,10) !== day.date || dates.has(day.date) ||
          !counters.every(k => count(day[k]) && day[k] <= v.stats[k]) || !Array.isArray(day.newWords))
        throw Error('每日记录的日期、次数或新词列表无效。');
      for (const w of day.newWords) {
        if (!word(w) || !Object.hasOwn(words,w) || firstHeard.has(w)) throw Error('每日新词无效或重复。');
        firstHeard.add(w);
      }
      dates.add(day.date);
    }
    if (counters.some(k => v.dailyLog.reduce((sum,day) => sum+day[k],0) > v.stats[k])) throw Error('每日合计超过了累计次数。');
    v.dailyLog.sort((a,b) => a.date.localeCompare(b.date));
    return v;
  }
  try { data = parse(storage().getItem(EDU_STORAGE_KEY)) } catch { /* Start in pure play. */ }
  function persist(value=data) {
    try { storage().setItem(EDU_STORAGE_KEY, JSON.stringify(value)); return true } catch { return false }
  }
  function dateKey() {
    const d = clock();
    return [d.getFullYear(),String(d.getMonth()+1).padStart(2,'0'),String(d.getDate()).padStart(2,'0')].join('-');
  }
  function today() {
    const date = dateKey();
    return data.dailyLog.find(d => d.date === date) || {date, ...zeroCounts(), newWords:[]};
  }
  function record(keys, heard=[]) {
    if (data.mode === 'off') return;
    const day = today();
    if (!data.dailyLog.includes(day)) {
      data.dailyLog.push(day);
      data.dailyLog.sort((a,b) => a.date.localeCompare(b.date));
      if (data.dailyLog.length > daysKept) data.dailyLog.shift();
    }
    for (const key of keys) {
      if (data.stats[key] < limit) { data.stats[key]++; day[key]++ }
    }
    const words = data.stats.wordsHeard;
    for (const term of new Set(Array.isArray(heard) ? heard : [heard])) {
      if (!word(term)) continue;
      if (!Object.hasOwn(words,term)) {
        if (Object.keys(words).length >= 256) continue;
        day.newWords.push(term);
      }
      words[term] = Math.min(limit,(words[term] || 0)+1);
    }
    persist();
  }
  return {
    get mode() { return data.mode },
    today, record,
    quizSolved(kind,id,round) { return data.quizRounds[kind+'-'+id]===round },
    completeQuiz(kind,id,round) {
      const key=kind+'-'+id;
      if (data.mode==='off' || data.quizRounds[key]===round) return false;
      data.quizRounds[key]=round;
      record(['quizzesSolved']);
      return true;
    },
    setMode(mode) {
      if (!EDU_MODES.includes(mode)) throw Error('未知学习模式。');
      data.mode = mode;
      return persist();
    },
    exportData: () => JSON.stringify(data),
    importData(rawJson) {
      try {
        const imported = parse(rawJson);
        if (!persist(imported)) throw Error('设备未能保存导入的档案，原学习记录已保留。');
        data = imported;
        return {ok:true, saved:true};
      } catch (error) { return {ok:false, error:error.message} }
    }
  };
}
