function GrammarApp(){
  const {useEffect,useState}=React;
  const [level,setLevel]=useState('HSK1');
  const [query,setQuery]=useState('');
  const [mode,setMode]=useState('learn');
  const [questionIndex,setQuestionIndex]=useState(0);
  const [answers,setAnswers]=useState({});
  const [learned,setLearned]=useState(()=>new Set(JSON.parse(localStorage.getItem('hskGrammarLearnedHanPitV1')||'[]')));
  const levelLessons=window.HSK_GRAMMAR_DATA.filter(item=>item.examLevelId===level);
  const lessons=levelLessons.filter(item=>!query||[item.title,item.pattern,item.explanation,...item.examples.flatMap(example=>[example.hanzi,example.pinyin,example.translation])].join(' ').toLowerCase().includes(query.toLowerCase()));
  const learnedCount=levelLessons.filter(item=>learned.has(item.id)).length;
  const resumeLesson=levelLessons.find(item=>!learned.has(item.id))||levelLessons[0];
  const activeIndex=Math.min(questionIndex,Math.max(lessons.length-1,0));
  const lesson=lessons[activeIndex];
  const correctCount=lessons.filter(item=>answers[item.id]===item.examples[0]?.translation).length;
  useEffect(()=>setQuestionIndex(0),[level,query]);

  const answerOptions=item=>{
    const correct=item.examples[0].translation;
    const pool=window.HSK_GRAMMAR_DATA.filter(other=>other.examLevelId===item.examLevelId&&other.id!==item.id)
      .flatMap(other=>other.examples.map(example=>example.translation)).filter(value=>value&&value!==correct);
    const options=[...new Set([correct,...pool])].slice(0,4);
    let seed=[...item.id].reduce((sum,char)=>sum+char.charCodeAt(0),0);
    for(let i=options.length-1;i>0;i--){seed=(seed*9301+49297)%233280;const j=seed%(i+1);[options[i],options[j]]=[options[j],options[i]];}
    return options;
  };
  const setAnswer=(item,value)=>setAnswers(previous=>({...previous,[item.id]:value}));
  const toggleLearned=id=>setLearned(previous=>{const next=new Set(previous);next.has(id)?next.delete(id):next.add(id);localStorage.setItem('hskGrammarLearnedHanPitV1',JSON.stringify([...next]));return next});
  const continueLesson=()=>{if(!resumeLesson)return;const target=document.getElementById(`grammar-lesson-${resumeLesson.id}`);if(!target)return;target.open=true;target.scrollIntoView({behavior:window.matchMedia('(prefers-reduced-motion: reduce)').matches?'auto':'smooth',block:'center'});target.querySelector('summary')?.focus()};

  return <div className="grammar-app">
    <header className="grammar-header"><a className="grammar-brand" href="index.html"><span className="grammar-brand-mark">和</span><span><strong>Võ Như Hòa</strong><small>HSK STUDY STUDIO</small></span></a><a className="back-vocabulary" href="index.html">← Vocabulary</a></header>
    <main className="grammar-main">
      <section className="grammar-hero"><div><p className="grammar-eyebrow">HSK 3.0 · HSK 1 TO 3</p><h1>Chinese grammar</h1><p>Learn one pattern, see it in a sentence, then check what you remember.</p></div><div className="grammar-level-counts"><span><b>48</b> HSK 1</span><span><b>81</b> HSK 2</span><span><b>81</b> HSK 3</span></div></section>
      <section className="grammar-workspace" aria-label="Grammar lessons and practice">
        <div className="grammar-toolbar"><label htmlFor="grammar-level">Study level</label><select id="grammar-level" value={level} onChange={event=>setLevel(event.target.value)}>{['HSK1','HSK2','HSK3'].map(item=><option key={item} value={item}>{item.replace('HSK','HSK ')} ({window.HSK_GRAMMAR_DATA.filter(lesson=>lesson.examLevelId===item).length})</option>)}</select><label className="grammar-search-label" htmlFor="grammar-search">Find a lesson</label><input id="grammar-search" type="search" value={query} onChange={event=>setQuery(event.target.value)} placeholder="Search title, pattern, example..." /></div>
        <div className="grammar-tabs" role="tablist" aria-label="Choose a grammar activity"><button type="button" role="tab" aria-selected={mode==='learn'} className={mode==='learn'?'selected':''} onClick={()=>setMode('learn')}>Learn rules</button><button type="button" role="tab" aria-selected={mode==='practice'} className={mode==='practice'?'selected':''} onClick={()=>setMode('practice')}>Practice <span>{correctCount} correct</span></button></div>
        {mode==='learn'&&<div className="grammar-learn-view"><div className="grammar-view-heading"><div><h2>{level.replace('HSK','HSK ')} lessons</h2><p>Open a lesson for its explanation, pattern, pinyin, and English examples.</p></div><span>{lessons.length} lessons</span></div>{!query&&resumeLesson&&<div className="grammar-resume"><div className="grammar-resume-copy"><span className="grammar-resume-label">{level.replace('HSK','HSK ')} PROGRESS</span><strong>{learnedCount} of {levelLessons.length} lessons complete</strong><div className="grammar-resume-track" role="progressbar" aria-label="Lessons completed" aria-valuemin="0" aria-valuemax={levelLessons.length} aria-valuenow={learnedCount}><span style={{width:(levelLessons.length?learnedCount/levelLessons.length*100:0)+'%'}}/></div></div><button className="grammar-resume-button" type="button" onClick={continueLesson}>{learnedCount===levelLessons.length?'Review a lesson':'Continue next lesson'}</button></div>}{lessons.length?<div className="grammar-lesson-list">{lessons.map(item=><details id={`grammar-lesson-${item.id}`} className="grammar-lesson" key={item.id}><summary><span><strong>{item.title}</strong><small>{item.pattern}</small></span><span className="lesson-chevron" aria-hidden="true">⌄</span></summary><div className="lesson-content"><section><h3>Explanation</h3><p>{item.explanation}</p></section><section><h3>Sentence pattern</h3><p className="pattern-chip">{item.pattern}</p></section><section><h3>Examples</h3>{item.examples.map(example=><article className="lesson-example" key={example.id}><p className="example-hanzi" lang="zh-Hans">{example.hanzi}</p><p className="example-pinyin">{example.pinyin}</p><p className="example-translation">{example.translation}</p></article>)}</section><button className={'learned-button '+(learned.has(item.id)?'done':'')} type="button" onClick={()=>toggleLearned(item.id)}>{learned.has(item.id)?'Lesson learned':'Mark lesson learned'}</button></div></details>)}</div>:<p className="grammar-empty">No lessons match that search. Try another word.</p>}</div>}
        {mode==='practice'&&<div className="grammar-practice-view">{lesson?<><div className="practice-heading"><div><p className="practice-step">QUESTION {activeIndex+1} OF {lessons.length}</p><h2>{lesson.title}</h2><p className="pattern-chip">{lesson.pattern}</p></div><button className={'learned-button '+(learned.has(lesson.id)?'done':'')} type="button" onClick={()=>toggleLearned(lesson.id)}>{learned.has(lesson.id)?'Lesson learned':'Mark learned'}</button></div><div className="practice-progress" role="progressbar" aria-label="Practice progress" aria-valuemin="1" aria-valuemax={lessons.length} aria-valuenow={activeIndex+1}><span style={{width:((activeIndex+1)/lessons.length*100)+'%'}} /></div><article className="practice-question"><p className="practice-explanation">{lesson.explanation}</p><p className="example-hanzi" lang="zh-Hans">{lesson.examples[0].hanzi}</p><p className="example-pinyin">{lesson.examples[0].pinyin}</p><p className="question-prompt">Choose the correct English meaning</p><div className="answer-list">{answerOptions(lesson).map((option,index)=>{const answer=lesson.examples[0].translation;const selected=answers[lesson.id];return <button type="button" key={lesson.id+'-'+index} className={'answer-option '+(selected===option?(option===answer?'correct':'incorrect'):'')} onClick={()=>setAnswer(lesson,option)} aria-pressed={selected===option}>{option}</button>})}</div>{answers[lesson.id]&&<p className={'answer-feedback '+(answers[lesson.id]===lesson.examples[0].translation?'correct':'incorrect')} role="status">{answers[lesson.id]===lesson.examples[0].translation?'Correct.':'Not quite. Read the explanation and try again.'}</p>}</article><div className="practice-navigation"><button type="button" onClick={()=>setQuestionIndex(Math.max(0,activeIndex-1))} disabled={activeIndex===0}>Previous</button><button className="next-question" type="button" onClick={()=>setQuestionIndex(Math.min(lessons.length-1,activeIndex+1))} disabled={activeIndex===lessons.length-1}>Next question</button></div></>:<p className="grammar-empty">No lessons match that search. Try another word.</p>}</div>}
      </section>
      <footer className="grammar-footer"><span>Lesson content by HanPit · GF0025-2021</span><a href="HANPIT-ATTRIBUTION.txt" target="_blank" rel="noreferrer">Source and license</a></footer>
    </main>
  </div>;
}

ReactDOM.createRoot(document.getElementById('grammar-root')).render(<GrammarApp/>);
