
    const {useEffect,useMemo,useState}=React;
    const legacyEdition = true;
    const editionTitle = '2021 Proficiency Standard';
    const STORAGE_VERSION = '2021-band2';
    const storageKey = key => key;
    const storeValue = (key, value) => localStorage.setItem(storageKey(key), value);
    const importingLegacy = false;
    const readValue = key => localStorage.getItem(importingLegacy ? key : storageKey(key));
    const countries=[['\u8d8a\u5357','Yu\u00e8n\u00e1n','Vietnam'],['\u6cf0\u56fd','T\u00e0igu\u00f3','Thailand'],['\u65e5\u672c','R\u00ecb\u011bn','Japan'],['\u97e9\u56fd','H\u00e1ngu\u00f3','South Korea'],['\u7f8e\u56fd','M\u011bigu\u00f3','United States'],['\u82f1\u56fd','Y\u012bnggu\u00f3','United Kingdom'],['\u6cd5\u56fd','F\u01cegu\u00f3','France'],['\u5fb7\u56fd','D\u00e9gu\u00f3','Germany'],['\u52a0\u62ff\u5927','Ji\u0101n\u00e1d\u00e0','Canada'],['\u6fb3\u5927\u5229\u4e9a','\u00c0od\u00e0l\u00ecy\u00e0','Australia'],['\u5370\u5ea6','Y\u00ecnd\u00f9','India'],['\u65b0\u52a0\u5761','X\u012bnji\u0101p\u014d','Singapore']].map(([hanzi,pinyin,meaning])=>({id:'country-'+hanzi,hanzi,pinyin,meaning,type:'country',band:0}));
    const legacyCards = [...window.HSK1_DATA, ...window.HSK2_DATA, ...window.HSK3_DATA];
    const examCards = [];
    const seed = [...countries, ...legacyCards];
    const oldVersion = [STORAGE_VERSION, '2021', '2021-band2'].includes(readValue('hanamiDatasetVersion'));
    const readArray = key => {
      try {
        const value = JSON.parse(readValue(key));
        return Array.isArray(value) ? value : [];
      } catch { return []; }
    };
    const builtInIds = new Set([...legacyCards, ...countries].map(word => word.id));
    const customWords = oldVersion ? readArray('hanamiWords').filter(word =>
      word && word.id && !builtInIds.has(word.id) && !String(word.id).startsWith('country-?')) : [];
    const initialWords = [...seed, ...customWords];
    const availableIds = new Set(initialWords.map(word => word.id));
    const migratedIds = new Map();
    if (importingLegacy) {
      for (const word of examCards) {
        for (const id of word.legacyIds || []) migratedIds.set(id, word.id);
      }
    }
    const readSet = key => new Set((oldVersion ? readArray(key) : [])
      .map(id => migratedIds.get(id) || id).filter(id => availableIds.has(id)));
    const todayKey=()=>{const date=new Date();return date.getFullYear()+'-'+String(date.getMonth()+1).padStart(2,'0')+'-'+String(date.getDate()).padStart(2,'0')};
    const dayGap=(from,to)=>{if(!from||!to)return Infinity;const start=Date.parse(from+'T00:00:00Z'),end=Date.parse(to+'T00:00:00Z');return Number.isFinite(start)&&Number.isFinite(end)?Math.round((end-start)/86400000):Infinity};
    const startingReviewed=oldVersion&&readValue('hanamiTodayDate')===todayKey()?Number(readValue('hanamiToday')||0):0;
    const startingStreak=oldVersion?Number(readValue('hanamiStreak')||0):0;
    const startingLastStudy=oldVersion?readValue('hanamiLastStudy')||'':'';
    const dateLabel=new Date().toLocaleDateString('en-US',{weekday:'short',month:'short',day:'numeric'}).toUpperCase();

    const levelLabel = level => Number(level) === 0 ? 'Countries' : `HSK ${level}`;

    function App(){
      const [words,setWords]=useState(initialWords);
      const [saved,setSaved]=useState(()=>readSet('hanamiSaved'));
      const [known,setKnown]=useState(()=>readSet('hanamiKnown'));
      const [reviewed,setReviewed]=useState(startingReviewed);
      const [streak,setStreak]=useState(startingStreak);
      const [lastStudy,setLastStudy]=useState(startingLastStudy);
      const [band,setBand]=useState(1);
      const [filter,setFilter]=useState('all');
      const [listBand,setListBand]=useState('all');
      const [studySource,setStudySource]=useState('new');
      const [query,setQuery]=useState('');
      const [revealed,setRevealed]=useState(false);
      const [toast,setToast]=useState('');
      const [pageSize,setPageSize]=useState(30);
      const [sessionKnown,setSessionKnown]=useState(0);
      const [sessionLearned,setSessionLearned]=useState(()=>new Set());
      const [studyDone,setStudyDone]=useState(()=>new Set());
      const [batchHistory,setBatchHistory]=useState([]);
      const [futureBatches,setFutureBatches]=useState([]);
      const [studyListHistory,setStudyListHistory]=useState([]);
      const practiceCache=React.useRef({});
      const [deck,setDeck]=useState(()=>initialWords.filter(w=>+w.band===1&&!known.has(w.id)).slice(0,10));
      const [idx,setIdx]=useState(0);
      const current=deck.length?deck[((idx%deck.length)+deck.length)%deck.length]:null;
      const sessionTotal=deck.length;
      const streakGap=dayGap(lastStudy,todayKey());
      const activeStreak=streakGap>=0&&streakGap<=1?streak:0;

      const buildStudyDeck=(source=studySource,b=band,done=new Set())=>words.filter(w=>+w.band===+b&&(source==='new'?!known.has(w.id):source==='saved'?saved.has(w.id):source==='learned'?known.has(w.id):true)&&!done.has(w.id)).slice(0,10);

      useEffect(()=>{storeValue('hanamiWords',JSON.stringify(words.filter(word => !builtInIds.has(word.id))));storeValue('hanamiSaved',JSON.stringify([...saved]));storeValue('hanamiKnown',JSON.stringify([...known]));storeValue('hanamiToday',String(reviewed));storeValue('hanamiTodayDate',todayKey());storeValue('hanamiStreak',String(streak));storeValue('hanamiLastStudy',lastStudy);storeValue('hanamiDatasetVersion',STORAGE_VERSION)},[words,saved,known,reviewed,streak,lastStudy]);
      useEffect(()=>{if(!toast)return;const id=setTimeout(()=>setToast(''),2100);return()=>clearTimeout(id)},[toast]);
      useEffect(()=>{setPageSize(30)},[query,filter,listBand]);

    const normalizePinyin = (value) => String(value || '').toLowerCase().replace(/\u00fc/g, 'u').normalize('NFD').replace(/[\u0300-\u036f\s'\u2019\u00b7]/g, '').replace(/v/g, 'u');
    const filtered=useMemo(()=>words.filter(w=>(filter==='saved'?saved.has(w.id):filter==='learned'?known.has(w.id):true)&&(listBand==='all'||(listBand==='countries'?w.type==='country':String(w.band)===listBand))&&(!query.trim()||[w.hanzi,w.meaning].some(value=>String(value||'').toLowerCase().includes(query.trim().toLowerCase()))||normalizePinyin(w.pinyin).includes(normalizePinyin(query)))),[words,saved,known,filter,listBand,query]);
      const visible=filtered.slice(0,pageSize);
      const say=(w)=>{if(!w?.hanzi)return;if(!('speechSynthesis'in window)){setToast('Speech playback is not supported in this browser');return}window.speechSynthesis.cancel();const utterance=new SpeechSynthesisUtterance(w.hanzi);utterance.lang='zh-CN';utterance.rate=.85;const voice=window.speechSynthesis.getVoices().find(v=>/^zh(-|_)?(CN|Hans)?/i.test(v.lang))||window.speechSynthesis.getVoices().find(v=>/^zh/i.test(v.lang));if(voice)utterance.voice=voice;window.speechSynthesis.speak(utterance)};
      const persistDeck=(b=band)=>words.filter(w=>+w.band===+b&&!known.has(w.id)).slice(0,10);
      const toggleSave=(id)=>setSaved(prev=>{const next=new Set(prev);next.has(id)?next.delete(id):next.add(id);return next});
      const savePracticePosition=()=>{practiceCache.current[`${band}:${studySource}`]={deck,idx,sessionKnown,sessionLearned:[...sessionLearned],studyDone:[...studyDone],batchHistory,futureBatches}};
      const restorePractice=(source,b)=>{const savedSession=practiceCache.current[`${b}:${source}`];setStudySource(source);setBand(b);setDeck(savedSession?savedSession.deck:buildStudyDeck(source,b,new Set()));setIdx(savedSession?savedSession.idx:0);setSessionKnown(savedSession?savedSession.sessionKnown:0);setSessionLearned(new Set(savedSession?savedSession.sessionLearned:[]));setStudyDone(new Set(savedSession?savedSession.studyDone:[]));setBatchHistory(savedSession?savedSession.batchHistory||[]:[]);setFutureBatches(savedSession?savedSession.futureBatches||[]:[]);setRevealed(false)};
      const studyWord = word => {
        const level = Number(word.band);
        const levelWords = words.filter(entry => Number(entry.band) === level);
        const position = levelWords.findIndex(entry => entry.id === word.id);
        const start = Math.floor(position / 10) * 10;
        savePracticePosition();
        setStudySource('all');
        setBand(level);
        setDeck(levelWords.slice(start, start + 10));
        setIdx(position - start);
        setSessionKnown(0);
        setSessionLearned(new Set());
        setStudyDone(new Set());
        setBatchHistory([]);
        setFutureBatches([]);
        setStudyListHistory([]);
        setRevealed(false);
        document.querySelector('#study .flashcard')?.focus();
      };
      const changeBand=(value)=>{const b=Number(value);if(b===band)return;savePracticePosition();restorePractice(studySource,b)};
      const changeStudySource=(value)=>{if(value===studySource)return;savePracticePosition();setStudyListHistory(prev=>[...prev,studySource]);restorePractice(value,band)};
      const returnToPreviousStudyList=()=>{if(!studyListHistory.length)return;savePracticePosition();const previous=studyListHistory[studyListHistory.length-1];setStudyListHistory(prev=>prev.slice(0,-1));restorePractice(previous,band)};
      const restoreBatch=(batch)=>{setDeck(batch.deck);setIdx(Math.max(0,Math.min(batch.idx,batch.deck.length-1)));setSessionLearned(new Set(batch.learned));setSessionKnown(batch.learned.length);setRevealed(false)};
      const showPreviousBatch=()=>{if(!batchHistory.length)return;const currentBatch={deck,learned:[...sessionLearned],idx:idx};const previous=batchHistory[batchHistory.length-1];setBatchHistory(prev=>prev.slice(0,-1));setFutureBatches(prev=>[...prev,currentBatch]);restoreBatch(previous)};
      const showNextBatch=()=>{if(!futureBatches.length)return;const next=futureBatches[futureBatches.length-1];const currentBatch={deck,learned:[...sessionLearned],idx:idx};setFutureBatches(prev=>prev.slice(0,-1));setBatchHistory(prev=>[...prev,currentBatch]);restoreBatch(next)};
      const move=(amount)=>{if(!deck.length)return;setIdx(i=>(i+amount+deck.length)%deck.length);setRevealed(false)};
      const markKnown=()=>{if(!current)return;if(studyDone.has(current.id)){move(1);return}const nextDone=new Set(studyDone).add(current.id);const nextLearned=new Set(sessionLearned).add(current.id);setStudyDone(nextDone);setSessionLearned(nextLearned);setKnown(prev=>new Set(prev).add(current.id));setReviewed(n=>n+1);const studyDay=todayKey();if(lastStudy!==studyDay){setStreak(dayGap(lastStudy,studyDay)===1?value=>value+1:1);setLastStudy(studyDay)}setSessionKnown(nextLearned.size);setRevealed(false);if(nextLearned.size>=sessionTotal){setBatchHistory(prev=>[...prev,{deck,learned:[...nextLearned],idx:sessionTotal-1}]);setFutureBatches([]);const remaining=buildStudyDeck(studySource,band,nextDone);if(remaining.length){setDeck(remaining);setIdx(0);setSessionKnown(0);setSessionLearned(new Set())}else{setDeck([]);setIdx(0);setToast('You finished this practice list. Use Previous set to review or choose another list.')}}else{let nextIndex=(idx+1)%sessionTotal;while(nextIndex!==idx&&nextLearned.has(deck[nextIndex].id))nextIndex=(nextIndex+1)%sessionTotal;setIdx(nextIndex)}};
      const onCardKey=(event)=>{if(event.target!==event.currentTarget)return;if(event.key===' '||event.key==='Enter'){event.preventDefault();setRevealed(v=>!v)}else if(event.key==='ArrowRight')move(1);else if(event.key==='ArrowLeft')move(-1)};
      const changeFilter=(next)=>{setFilter(next);document.querySelector('#vocabulary')?.scrollIntoView({behavior:'smooth',block:'start'})};
      const importWords=(event)=>{const file=event.target.files?.[0];if(!file)return;const reader=new FileReader();reader.onload=()=>{try{const text=String(reader.result);let incoming;if(file.name.toLowerCase().endsWith('.json')){const parsed=JSON.parse(text);incoming=Array.isArray(parsed)?parsed:parsed.words}else{const lines=text.split(/\r?\n/).filter(Boolean);const headers=lines.shift().split(',').map(s=>s.trim().toLowerCase().replace(/^"|"$/g,''));const parseLine=line=>{const cols=[];let value='',quoted=false;for(let i=0;i<line.length;i++){const ch=line[i];if(ch==='"'&&line[i+1]==='"'&&quoted){value+='"';i++}else if(ch==='"')quoted=!quoted;else if(ch===','&&!quoted){cols.push(value);value=''}else value+=ch}cols.push(value);return cols};incoming=lines.map(line=>{const cols=parseLine(line),row={};headers.forEach((h,i)=>row[h]=cols[i]||'');return row})}if(!Array.isArray(incoming))throw Error('The JSON file must contain a word list.');const added=incoming.map((w,i)=>({id:'i'+Date.now()+i,hanzi:w.hanzi||w.word||w.chinese,pinyin:w.pinyin||w.py,meaning:w.meaning||w.translation||w.english||w.definition,type:w.type||w.pos||w.part_of_speech||'word',example:w.example||'',band:Number(w.band === 0 ? 0 : w.band || w.level || w.hsk || (band || 1))})).filter(w=>w.hanzi&&w.pinyin&&w.meaning);if(!added.length)throw Error('Include hanzi, pinyin, and meaning for each word.');setWords(prev=>[...prev,...added]);setToast(`Imported ${added.length} words`)}catch(error){setToast(error.message||'Could not read this file')}event.target.value=''};reader.readAsText(file)};
      const exportWords=()=>{const csv='hanzi,pinyin,meaning,type,band,example\n'+words.map(w=>[w.hanzi,w.pinyin,w.meaning,w.type,w.band,w.example].map(x=>'"'+String(x??'').replaceAll('"','""')+'"').join(',')).join('\n');const url=URL.createObjectURL(new Blob([csv],{type:'text/csv;charset=utf-8'}));const a=document.createElement('a');a.href=url;a.download='nhu-hoa-hsk-vocabulary.csv';a.click();URL.revokeObjectURL(url)};

      return <div className="app-shell">
        <header className="masthead">
          <a className="wordmark" href="#overview"><span lang="zh-Hans" className="seal">和</span>Võ Như Hòa</a>
          <nav aria-label="Main navigation">
            <a href="#study">Study cards</a>
            <a href="#vocabulary" onClick={()=>setFilter('all')}>Vocabulary</a>
            <a href="#vocabulary" onClick={()=>setFilter('saved')}>Saved words</a>
            <a href="hsk1-test.html">HSK 1 Test</a>
            <a href="hsk2-test.html">HSK 2 Test</a>
            <a href="grammar.html">Grammar</a>
          </nav>
        </header>
        <main className="main" id="overview">
          <section className="hero">
            <div className="hero-copy">
              <span className="eyebrow">{editionTitle} · {dateLabel}</span>
              <h1>Your next 10 words</h1>
              <div className="hero-actions">
                <a className="start-practice" href="#study">Begin today's practice <span aria-hidden="true">→</span></a>
                <label className="level-select">Study collection
                  <select aria-label="Choose study collection" value={band} onChange={e=>changeBand(e.target.value)}>
                    {[1,2,3,0].map(level=><option key={level} value={level}>{levelLabel(level)}</option>)}
                  </select>
                </label>
              </div>
            </div>
            <div className="garden-view" aria-hidden="true"/>
          </section>
          <section className="stats" aria-label="Learning summary"><Stat label="WORDS LEARNED" value={known.size.toLocaleString()} detail={`/ ${words.length.toLocaleString()}`} icon="↗"/><Stat label="IN YOUR LIBRARY" value={words.length.toLocaleString()} detail="words" icon="✧"/><Stat label="STUDY STREAK" value={activeStreak} detail={activeStreak===1?"day":"days"} icon="↗"/></section>
          <div className="dashboard"><section className="panel" id="study"><div className="panel-head practice-head"><div><h2>Today's practice</h2><div className="practice-context">{studySource==='new'?'New words':studySource==='saved'?'Saved words':studySource==='learned'?'Learned words':'All words'} · {levelLabel(band)}</div></div><div className="practice-head-actions"><label className="panel-hint" htmlFor="practice-list">PRACTICE LIST</label><select className="filter-select" id="practice-list" aria-label="Choose today's practice list" value={studySource} onChange={e=>changeStudySource(e.target.value)}><option value="new">New words</option><option value="saved">Saved words</option><option value="learned">Learned words</option><option value="all">All words</option></select>{studyListHistory.length>0&&<button className="btn" onClick={returnToPreviousStudyList}>← Back to {studyListHistory[studyListHistory.length-1]} list</button>}<span className="panel-hint">{current?`CARD ${String(idx+1).padStart(2,'0')} / ${String(deck.length).padStart(2,'0')}`:'LIST COMPLETE'}</span></div></div><div className="study-body">
              <div className={`flashcard ${revealed?'revealed':''}`} onClick={()=>setRevealed(v=>!v)} onKeyDown={onCardKey} role="button" tabIndex="0" aria-label={revealed?'Hide word meaning':'Reveal word meaning'}><div className="card-tag">{levelLabel(current?.band ?? band)} · {studySource==='new'?'NEW WORDS':studySource==='saved'?'SAVED WORDS':studySource==='learned'?'LEARNED WORDS':'ALL WORDS'}</div>{current&&<button className={`icon-button card-star ${saved.has(current.id)?'saved':''}`} aria-label={saved.has(current.id)?'Remove from saved words':'Save word'} onClick={e=>{e.stopPropagation();toggleSave(current.id)}}>{saved.has(current.id)?'★':'☆'}</button>}
                <div className="hanzi" lang="zh-Hans">{current?.hanzi||'完成'}</div><div className="pinyin">{current?.pinyin||'No cards in this list'}</div>{(revealed||!current)&&<><div className="meaning">{current?.meaning||'Choose another practice list or study level.'}</div>{current?.example&&<div className="example">{current.example}</div>}</>}{current&&!revealed&&<div className="reveal-note">Reveal meaning · Space</div>}</div>
              <div className="controls">{batchHistory.length>0&&<button className="btn" onClick={showPreviousBatch}>← &nbsp; Previous session</button>}{futureBatches.length>0&&<button className="btn" onClick={showNextBatch}>Next session &nbsp;→</button>}<button className="btn" onClick={()=>move(-1)} disabled={!deck.length}>← &nbsp; Previous</button><button className="btn" onClick={()=>setRevealed(v=>!v)} disabled={!current}>{revealed?'Hide meaning':'Reveal meaning'}</button>{current&&revealed&&<button className="btn stroke-practice-trigger" onClick={()=>window.showStrokeGuide(current.hanzi)}>Stroke order</button>}<button className="btn btn-sound" onClick={()=>say(current)} disabled={!current} title="Play pronunciation" aria-label="Play pronunciation">◖))</button><button className="btn" onClick={()=>move(1)} disabled={!deck.length}>Next &nbsp;→</button><button className="btn btn-primary" onClick={markKnown} disabled={!current}>Mark learned &nbsp;✓</button></div>
              <div className="progress-track"><div className="progress-fill" style={{width:`${sessionTotal?Math.min(100,sessionKnown/sessionTotal*100):100}%`}}/></div><div className="progress-copy"><span>LEARNED IN THIS SET</span><span>{Math.min(sessionKnown,sessionTotal)} / {sessionTotal||10}</span></div>
            </div></section>
            <div className="right-column"><section className="panel"><div className="panel-head"><h2>Learning today</h2><span className="panel-hint">DAILY GOAL</span></div><div className="session-body"><div className="session-count">{Math.min(reviewed,10)} <span>/ 10</span></div><div className="session-caption">{reviewed>=10?'Daily goal complete. Great work.':`${10-reviewed} words left to reach today's goal`}</div><div className="goal-dots" aria-label={`${Math.min(reviewed,10)} of 10 words reviewed`}>{Array.from({length:10},(_,i)=><i key={i} className={i<Math.min(reviewed,10)?'done':''}/>)}</div><div className="goal-meta"><span>DAILY GOAL</span><strong>{reviewed>=10?'Goal reached ✓':'In progress'}</strong></div><button className="btn btn-primary session-start" onClick={()=>document.querySelector('#study')?.scrollIntoView({behavior:'smooth'})}>Continue studying &nbsp;→</button></div></section>
              <section className="panel"><div className="panel-head"><h2>Pronunciation tip</h2><span className="tip-icon">✳</span></div><div className="session-body"><p className="tip-copy">Say each word out loud before you reveal the meaning. Connecting sound, character, and meaning helps words stick.</p></div></section></div></div>
          <section className="panel vocabulary-panel" id="vocabulary"><div className="vocab-head"><h2 className="list-title">Your vocabulary <span className="title-count">{filtered.length.toLocaleString()} words</span></h2><div className="filters"><label className="search-wrap"><span className="search-icon">⌕</span><input className="search" type="search" placeholder="Search words..." value={query} onChange={e=>setQuery(e.target.value)} aria-label="Search vocabulary"/></label><select className="filter-select" aria-label="Filter by HSK band" value={listBand} onChange={e=>setListBand(e.target.value)}><option value="all">All collections</option><option value="1">HSK 1</option><option value="2">HSK 2</option><option value="3">HSK 3</option><option value="countries">Countries</option></select><button className={`filter-btn ${filter==='all'?'active':''}`} onClick={()=>setFilter('all')}>All</button><button className={`filter-btn ${filter==='saved'?'active':''}`} onClick={()=>setFilter('saved')}>☆ Saved</button><button className={`filter-btn ${filter==='learned'?'active':''}`} onClick={()=>setFilter('learned')}>✓ Learned</button><label className="import-label" title="Import CSV or JSON">＋ Import<input type="file" accept=".csv,.json,.txt" onChange={importWords}/></label></div></div>
            <div className="table-wrap"><div className="word-row header"><span>WORD</span><span>MEANING</span><span>WRITE</span><span>LEVEL · TYPE</span><span></span><span></span></div>{visible.map(w=><div className="word-row" key={w.id}><div className="word-cell"><span className="word-zh" lang="zh-Hans">{w.hanzi}</span><span className="word-py">{w.pinyin}</span><button className="study-word" type="button" aria-label={`Study ${w.hanzi}`} onClick={()=>studyWord(w)}>Study →</button></div><span className="word-meaning">{w.meaning} {known.has(w.id)&&<span className="learned-tag">· ✓ Learned</span>}</span><button className="write-btn" type="button" aria-label={`Practice writing ${w.hanzi}`} title="Show stroke order" onClick={()=>window.showStrokeGuide(w.hanzi)}>✎ Write</button><span className="word-level">{levelLabel(w.band)} · {w.type||'word'}</span><button className="speak-btn" type="button" aria-label={`Play pronunciation for ${w.hanzi}`} title="Play pronunciation" onClick={()=>say(w)}>◖))</button><button className={`save-btn ${saved.has(w.id)?'saved':''}`} aria-label={saved.has(w.id)?`Unsave ${w.hanzi}`:`Save ${w.hanzi}`} onClick={()=>toggleSave(w.id)}>{saved.has(w.id)?'★':'☆'}</button></div>)}{!visible.length&&<div className="empty">No words found. Try another search or filter.</div>}</div>
            {filtered.length>visible.length&&<button className="btn load-more" onClick={()=>setPageSize(n=>n+50)}>Show more words · {filtered.length-visible.length} remaining</button>}
            <div className="list-footer"><span>{editionTitle} · LEVELS 1–3 · {legacyEdition ? legacyCards.length.toLocaleString() : examCards.length.toLocaleString()} SYLLABUS ENTRIES</span><button className="link-button" onClick={exportWords}>Export CSV ↓</button></div>
          </section>
          {legacyEdition ? <p className="credits">NHƯ HÒA · HSK VOCABULARY<br/>Vocabulary: <a href="https://github.com/ayman-ezz/hsk-3.0-word-list" target="_blank" rel="noreferrer">HSK University HSK 3.0 Bands 1–2</a>, CC BY 4.0 · based on standard GF 0025-2021<br/>Band 2 English glosses: <a href="https://github.com/LightChinese/HSK-3.0-words-list" target="_blank" rel="noreferrer">Mani's HSK 3.0 list</a>, <a href="https://creativecommons.org/licenses/by-sa/4.0/" target="_blank" rel="noreferrer">CC BY-SA 4.0</a>, using CC-CEDICT; Band 3 English glosses: <a href="https://www.mdbg.net/chinese/dictionary?page=cc-cedict" target="_blank" rel="noreferrer">CC-CEDICT</a>, CC BY-SA 4.0</p> : <p className="credits"><a href="https://www.chinesetest.cn/syllabus" target="_blank" rel="noreferrer">Official HSK exam syllabus</a> · November 2025 · English study glosses by this app<br/>Level 1 · 300 entries · Level 2 · 200 additional · Level 3 · 500 additional</p>}
        </main><div className={`toast ${toast?'show':''}`} role="status" aria-live="polite">{toast}</div></div>
    }
    function Stat({label,value,detail,icon}){return <div className="stat-card"><div className="stat-head"><span>{label}</span><span className="stat-icon">{icon}</span></div><div className="stat-value">{value} <small>{detail}</small></div></div>}
    ReactDOM.createRoot(document.getElementById('root')).render(<App/>);
  
