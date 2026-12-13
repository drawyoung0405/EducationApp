(() => {
  const { useEffect, useMemo, useRef, useState } = React;
  const h = React.createElement;
  const HISTORY_KEY = "hanamiQuizHistoryHsk3_2025Level1";
  const LEVEL = 1;
  const LISTENING_COUNT = 20;
  const READING_COUNT = 20;
  const QUESTION_COUNT = LISTENING_COUNT + READING_COUNT;
  const TEST_SECONDS = 35 * 60;

  const readHistory = () => {
    try {
      const value = JSON.parse(localStorage.getItem(HISTORY_KEY) || "[]");
      return Array.isArray(value) ? value.slice(0, 5) : [];
    } catch (error) {
      return [];
    }
  };

  const saveHistory = (history) => {
    try {
      localStorage.setItem(HISTORY_KEY, JSON.stringify(history.slice(0, 5)));
    } catch (error) {
      // The practice test still works if browser storage is unavailable or full.
    }
  };

  const shuffled = (items) => {
    const result = [...items];
    for (let index = result.length - 1; index > 0; index -= 1) {
      const swapIndex = Math.floor(Math.random() * (index + 1));
      [result[index], result[swapIndex]] = [result[swapIndex], result[index]];
    }
    return result;
  };

  const choiceKey = (value) => String(value || "").trim().toLocaleLowerCase();
  const sectionName = (section) => section === "listening" ? "Nghe" : "Đọc";
  const scrollQuizTo = (selector) => {
    window.requestAnimationFrame(() => {
      const target = document.querySelector(selector);
      if (!target) return;
      const behavior = window.matchMedia("(prefers-reduced-motion: reduce)").matches ? "auto" : "smooth";
      target.scrollIntoView({ behavior, block: "start" });
    });
  };

  const makeChoices = (pool, word, field) => {
    const correctValue = word[field];
    const choicesByValue = new Map([[choiceKey(correctValue), { value: correctValue, id: word.id }]]);
    for (const candidate of shuffled(pool)) {
      if (candidate.id === word.id) continue;
      const value = candidate[field];
      const key = choiceKey(value);
      if (value && key !== choiceKey(correctValue) && !choicesByValue.has(key)) {
        choicesByValue.set(key, { value, id: candidate.id });
      }
      if (choicesByValue.size >= 4) break;
    }
    return shuffled([...choicesByValue.values()]);
  };

  const makeExam = (pool) => {
    const selected = shuffled(pool).slice(0, QUESTION_COUNT);
    const listening = selected.slice(0, LISTENING_COUNT).map((word, index) => ({
      id: "listen-" + word.id + "-" + index,
      section: "listening",
      direction: "listening-hanzi-to-meaning",
      word,
      audioText: word.hanzi,
      prompt: "",
      choices: makeChoices(pool, word, "meaning")
    }));
    const reading = selected.slice(LISTENING_COUNT).map((word, index) => {
      const direction = index % 2 === 0 ? "reading-hanzi-to-meaning" : "reading-meaning-to-hanzi";
      const answerField = direction === "reading-hanzi-to-meaning" ? "meaning" : "hanzi";
      return {
        id: "read-" + word.id + "-" + index,
        section: "reading",
        direction,
        word,
        audioText: "",
        prompt: answerField === "meaning" ? word.hanzi : word.meaning,
        choices: makeChoices(pool, word, answerField)
      };
    });
    return [...listening, ...reading];
  };

  const summarize = (answers) => {
    const correct = answers.filter((answer) => answer.isCorrect).length;
    const errors = answers.filter((answer) => !answer.isCorrect);
    const sectionStats = ["listening", "reading"].map((section) => {
      const group = answers.filter((answer) => answer.question.section === section);
      const answered = group.filter((answer) => !answer.unanswered);
      return {
        section,
        total: section === "listening" ? LISTENING_COUNT : READING_COUNT,
        answered: answered.length,
        correct: answered.filter((answer) => answer.isCorrect).length
      };
    });
    const weakest = sectionStats
      .filter((item) => item.answered > 0)
      .sort((left, right) => left.correct / left.answered - right.correct / right.answered)[0];
    const focus = errors.length < 2
      ? "Kết quả chưa cho thấy một điểm yếu lặp lại. Hãy nghe lại các từ trong phần nghe và đọc lại các từ đã gặp trong bài."
      : weakest
        ? "Ưu tiên phần " + sectionName(weakest.section).toLowerCase() + ": ôn lại các mục đã sai, sau đó làm một lượt ngắn mà không xem nghĩa trước."
        : "Hãy làm thêm một lượt để có đủ câu đã trả lời cho phần phân tích.";
    const weakWords = [...new Map(errors
      .filter((answer) => !answer.unanswered)
      .map((answer) => [answer.question.word.id, answer.question.word])).values()];
    return {
      total: QUESTION_COUNT,
      correct,
      score: Math.round(correct / QUESTION_COUNT * 100),
      errors,
      sectionStats,
      weakest,
      focus,
      weakWords
    };
  };

  function HSKQuiz({ words = [] }) {
    const [questions, setQuestions] = useState([]);
    const [answers, setAnswers] = useState([]);
    const [questionIndex, setQuestionIndex] = useState(0);
    const [selectedChoice, setSelectedChoice] = useState("");
    const [result, setResult] = useState(null);
    const [history, setHistory] = useState(readHistory);
    const [aiStatus, setAiStatus] = useState("idle");
    const [aiAnalysis, setAiAnalysis] = useState("");
    const [aiMessage, setAiMessage] = useState("");
    const [notice, setNotice] = useState("");
    const [deadline, setDeadline] = useState(0);
    const [clockNow, setClockNow] = useState(Date.now());
    const finishedRef = useRef(false);

    const pool = useMemo(
      () => words.filter((word) => Number(word.band) === LEVEL && word.hanzi && word.meaning && word.pinyin),
      [words]
    );
    const current = questions[questionIndex] || null;
    const testActive = Boolean(questions.length && !result && deadline);
    const lastHistory = history[0];
    const canSpeak = "speechSynthesis" in window && typeof window.SpeechSynthesisUtterance === "function";
    const remainingSeconds = testActive
      ? Math.max(0, Math.ceil((deadline - clockNow) / 1000))
      : TEST_SECONDS;

    const addToHistory = (summary) => {
      const entry = {
        id: String(Date.now()) + "-" + Math.random().toString(36).slice(2, 7),
        date: new Date().toISOString(),
        level: LEVEL,
        syllabusVersion: "2025-11",
        score: summary.score,
        correct: summary.correct,
        total: summary.total,
        listening: summary.sectionStats.find((item) => item.section === "listening")?.correct || 0,
        reading: summary.sectionStats.find((item) => item.section === "reading")?.correct || 0,
        misses: summary.weakWords.slice(0, 5).map(({ hanzi, pinyin, meaning }) => ({ hanzi, pinyin, meaning }))
      };
      const next = [entry, ...history].slice(0, 5);
      saveHistory(next);
      setHistory(next);
    };

    const askAI = async (quizAnswers) => {
      setAiStatus("loading");
      setAiMessage("");
      try {
        const response = await fetch("/api/analyze-quiz", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({
            level: LEVEL,
            answers: quizAnswers.map(({ question, selected, isCorrect }) => ({
              direction: question.direction,
              word: {
                hanzi: question.word.hanzi,
                pinyin: question.word.pinyin,
                meaning: question.word.meaning,
                band: LEVEL
              },
              selected,
              isCorrect
            }))
          })
        });
        const payload = await response.json().catch(() => ({}));
        if (!response.ok) throw new Error(payload.error || "Chưa thể kết nối AI.");
        if (typeof payload.analysis !== "string" || !payload.analysis.trim()) {
          throw new Error("AI chưa trả về phần phân tích.");
        }
        setAiAnalysis(payload.analysis.trim());
        setAiStatus("ready");
      } catch (error) {
        setAiStatus("offline");
        setAiMessage(error.message || "Chưa kết nối được AI. Phần tự phân tích vẫn hoạt động.");
      }
    };

    const finishTest = (completedAnswers = answers) => {
      if (finishedRef.current || !questions.length) return;
      finishedRef.current = true;
      const unanswered = questions.slice(completedAnswers.length).map((question) => ({
        question,
        selected: "",
        isCorrect: false,
        unanswered: true
      }));
      const finalAnswers = [...completedAnswers, ...unanswered];
      const summary = summarize(finalAnswers);
      setAnswers(finalAnswers);
      setResult({ ...summary, answers: finalAnswers, level: LEVEL });
      setDeadline(0);
      addToHistory(summary);
      scrollQuizTo("#quiz .quiz-result");
      const answeredOnly = finalAnswers.filter((answer) => !answer.unanswered);
      if (answeredOnly.length < 5) {
        setAiStatus("offline");
        setAiMessage("Cần ít nhất 5 câu đã trả lời để AI phân tích.");
      } else {
        askAI(answeredOnly);
      }
    };

    const startTest = () => {
      if (pool.length < QUESTION_COUNT) return;
      if (!canSpeak) {
        setNotice("Trình duyệt này không hỗ trợ phát giọng nói. Hãy mở bài thi bằng trình duyệt có Speech Synthesis.");
        return;
      }
      const now = Date.now();
      finishedRef.current = false;
      setQuestions(makeExam(pool));
      setAnswers([]);
      setQuestionIndex(0);
      setSelectedChoice("");
      setResult(null);
      setAiAnalysis("");
      setAiMessage("");
      setAiStatus("idle");
      setNotice("");
      setClockNow(now);
      setDeadline(now + TEST_SECONDS * 1000);
      if (window.speechSynthesis) window.speechSynthesis.cancel();
      scrollQuizTo("#quiz .quiz-question");
    };

    const recordAnswer = (selected) => {
      if (!current || result) return;
      const correctValue = current.choices.find((choice) => choice.id === current.word.id)?.value;
      const answer = {
        question: current,
        selected,
        isCorrect: Boolean(selected) && selected === correctValue,
        unanswered: !selected
      };
      const nextAnswers = [...answers, answer];
      setAnswers(nextAnswers);
      setSelectedChoice("");
      if (questionIndex + 1 < questions.length) {
        setQuestionIndex(questionIndex + 1);
        scrollQuizTo("#quiz .quiz-question");
      } else {
        finishTest(nextAnswers);
      }
    };

    const playCurrentAudio = () => {
      if (!current || !canSpeak) {
        setNotice("Trình duyệt này không hỗ trợ phát giọng nói.");
        return;
      }
      setNotice("");
      window.speechSynthesis.cancel();
      const utterance = new window.SpeechSynthesisUtterance(current.audioText);
      utterance.lang = "zh-CN";
      utterance.rate = 0.82;
      const voices = window.speechSynthesis.getVoices();
      const voice = voices.find((item) => /^zh(-|_)?(CN|Hans)?/i.test(item.lang))
        || voices.find((item) => /^zh/i.test(item.lang));
      if (voice) utterance.voice = voice;
      utterance.onerror = () => setNotice("Giọng tiếng Trung không phát được trên thiết bị này.");
      window.speechSynthesis.speak(utterance);
    };

    const beginAgain = () => {
      if (window.speechSynthesis) window.speechSynthesis.cancel();
      finishedRef.current = false;
      setQuestions([]);
      setAnswers([]);
      setQuestionIndex(0);
      setSelectedChoice("");
      setResult(null);
      setDeadline(0);
      setAiAnalysis("");
      setAiMessage("");
      setAiStatus("idle");
      setNotice("");
    };

    useEffect(() => {
      if (!testActive) return undefined;
      const timer = window.setInterval(() => setClockNow(Date.now()), 1000);
      return () => window.clearInterval(timer);
    }, [testActive]);

    useEffect(() => {
      if (testActive && deadline && clockNow >= deadline) finishTest(answers);
    }, [testActive, deadline, clockNow, answers]);

    useEffect(() => {
      if (window.speechSynthesis) window.speechSynthesis.cancel();
      return () => {
        if (window.speechSynthesis) window.speechSynthesis.cancel();
      };
    }, [current?.id]);

    const timerText = String(Math.floor(remainingSeconds / 60)).padStart(2, "0")
      + ":" + String(remainingSeconds % 60).padStart(2, "0");
    const sectionQuestionNumber = current?.section === "listening"
      ? questionIndex + 1
      : questionIndex - LISTENING_COUNT + 1;
    const sectionPart = Math.ceil(sectionQuestionNumber / 5);
    const correctFor = (question) => question.direction === "reading-meaning-to-hanzi"
      ? question.word.hanzi
      : question.word.meaning;

    return h("section", {
      className: "panel quiz-panel",
      id: "quiz",
      lang: "vi",
      "aria-labelledby": "quiz-title"
    },
      h("div", { className: "quiz-heading" },
        h("div", null,
          h("span", { className: "quiz-kicker" }, "HSK 3.0 · ĐỀ CƯƠNG 11/2025"),
          h("h1", { id: "quiz-title" }, "Bài luyện HSK 1"),
          h("p", null, "40 câu theo bố cục 20 câu nghe và 20 câu đọc, tối đa 35 phút. Từ vựng lấy từ đề cương mới; câu hỏi và giọng đọc được ứng dụng tạo, không phải đề thi chính thức.")
        ),
        h("span", { className: "quiz-mark", "aria-hidden": "true" }, "測")
      ),
      !questions.length && !result && h("div", { className: "quiz-setup quiz-exam-setup" },
        h("div", { className: "quiz-exam-sections" },
          h("div", { className: "quiz-exam-section-card" },
            h("span", { className: "quiz-section-icon", "aria-hidden": "true" }, "♫"),
            h("strong", null, "Nghe"),
            h("span", null, LISTENING_COUNT + " câu · giọng Trung tổng hợp")
          ),
          h("div", { className: "quiz-exam-section-card" },
            h("span", { className: "quiz-section-icon", "aria-hidden": "true" }, "文"),
            h("strong", null, "Đọc"),
            h("span", null, READING_COUNT + " câu · nhận diện từ vựng")
          )
        ),
        h("div", { className: "quiz-ready-note" }, pool.length.toLocaleString() + " mục từ HSK 1 trong đề cương 2025"),
        h("button", {
          className: "btn btn-primary quiz-start",
          type: "button",
          onClick: startTest,
          disabled: pool.length < QUESTION_COUNT || !canSpeak
        }, "Bắt đầu bài 35 phút"),
        !canSpeak && h("p", { className: "quiz-browser-note" }, "Cần trình duyệt hỗ trợ Speech Synthesis để làm phần nghe."),
        lastHistory && h("div", { className: "quiz-last-result" },
          h("span", null, "LẦN GẦN NHẤT"),
          h("strong", null, lastHistory.score + "%"),
          h("span", null, lastHistory.correct + "/" + lastHistory.total + " câu · nghe " + lastHistory.listening + "/20 · đọc " + lastHistory.reading + "/20")
        ),
        h("p", { className: "quiz-source-note" },
          "Nguồn từ vựng: ",
          h("a", {
            href: "https://download.chinesetest.cn/newhsk-site/Syllabus/H_DG_1110.pdf",
            target: "_blank",
            rel: "noreferrer"
          }, "Chinese Test Service Website · HSK Syllabus"),
          " · phát hành 11/2025, hiệu lực 07/2026. Nghĩa tiếng Anh là gloss biên soạn; không có bộ câu hỏi hay file âm thanh chính thức trong bài luyện này."
        )
      ),
      current && !result && h("div", { className: "quiz-question" },
        h("div", { className: "quiz-exam-status" },
          h("span", { className: "quiz-section-badge " + current.section },
            sectionName(current.section) + " · Phần " + sectionPart + "/4 · " + String(sectionQuestionNumber).padStart(2, "0") + "/20"
          ),
          h("span", { className: "quiz-overall-count" }, "Câu " + (questionIndex + 1) + "/40"),
          h("span", {
            className: "quiz-exam-timer" + (remainingSeconds <= 300 ? " warning" : ""),
            role: "timer",
            "aria-label": "Thời gian còn lại " + timerText
          }, timerText)
        ),
        h("div", {
          className: "quiz-progress-track",
          role: "progressbar",
          "aria-label": "Tiến độ bài thi",
          "aria-valuemin": 0,
          "aria-valuemax": QUESTION_COUNT,
          "aria-valuenow": questionIndex + 1
        }, h("i", { style: { width: ((questionIndex + 1) / QUESTION_COUNT * 100) + "%" } })),
        h("p", { className: "quiz-direction" }, current.section === "listening"
          ? "Nghe từ tiếng Trung rồi chọn nghĩa đúng."
          : current.direction === "reading-hanzi-to-meaning"
            ? "Đọc từ tiếng Trung rồi chọn nghĩa đúng."
            : "Đọc nghĩa tiếng Anh rồi chọn từ tiếng Trung phù hợp."
        ),
        current.section === "listening"
          ? h("div", { className: "quiz-listening-box" },
            h("span", { className: "quiz-listening-mark", "aria-hidden": "true" }, "♫"),
            h("span", null, "Từ sẽ chỉ phát âm thanh; có thể nghe lại trước khi chọn."),
            h("button", {
              className: "btn quiz-audio-button",
              type: "button",
              onClick: playCurrentAudio
            }, "Phát từ tiếng Trung"),
            h("details", { className: "quiz-transcript" },
              h("summary", null, "Hiện chữ để hỗ trợ"),
              h("span", { lang: "zh-Hans" }, current.audioText),
              h("span", null, current.word.pinyin)
            )
          )
          : h("div", {
            className: "quiz-prompt" + (current.direction === "reading-hanzi-to-meaning" ? " quiz-prompt-hanzi" : ""),
            lang: current.direction === "reading-hanzi-to-meaning" ? "zh-Hans" : "en"
          }, current.prompt),
        h("div", {
          className: "quiz-choices",
          role: "group",
          "aria-label": current.direction === "reading-meaning-to-hanzi" ? "Chọn từ tiếng Trung" : "Chọn nghĩa tiếng Anh"
        }, current.choices.map((choice, index) => h("button", {
          key: choice.id,
          type: "button",
          className: "quiz-choice " + (selectedChoice === choice.value ? "selected " : "")
            + (current.direction === "reading-meaning-to-hanzi" ? "hanzi-choice" : ""),
          "aria-pressed": selectedChoice === choice.value,
          onClick: () => setSelectedChoice(choice.value)
        },
          h("span", { className: "quiz-choice-letter", "aria-hidden": "true" }, String.fromCharCode(65 + index)),
          h("span", { lang: current.direction === "reading-meaning-to-hanzi" ? "zh-Hans" : "en" }, choice.value)
        ))),
        h("div", { className: "quiz-exam-actions" },
          h("button", { className: "btn quiz-skip", type: "button", onClick: () => recordAnswer("") }, "Bỏ qua"),
          h("button", {
            className: "btn btn-primary quiz-submit",
            type: "button",
            onClick: () => recordAnswer(selectedChoice),
            disabled: !selectedChoice
          }, questionIndex + 1 === QUESTION_COUNT ? "Kết thúc bài" : "Câu tiếp theo")
        ),
        notice && h("p", { className: "quiz-browser-note", role: "status", "aria-live": "polite" }, notice)
      ),
      result && h("div", { className: "quiz-result" },
        h("div", { className: "quiz-score-block" },
          h("div", { className: "quiz-score-ring", "aria-label": "Đúng " + result.score + " phần trăm" },
            h("strong", null, result.score + "%")
          ),
          h("div", null,
            h("span", { className: "quiz-kicker" }, "HSK 1 · KẾT QUẢ BÀI LUYỆN"),
            h("h3", null, result.score >= 80 ? "Bạn đang làm khá vững" : result.score >= 60 ? "Nền tảng đang hình thành" : "Mình đã tìm ra phần cần ôn"),
            h("p", null, "Đúng " + result.correct + " trên 40 câu. Đây là phần trăm bài luyện, không phải điểm thi HSK chính thức.")
          ),
          h("button", { className: "btn quiz-restart", type: "button", onClick: beginAgain }, "Làm bài khác")
        ),
        h("div", { className: "quiz-section-results" }, result.sectionStats.map((item) =>
          h("article", { className: "quiz-section-result", key: item.section },
            h("span", { className: "quiz-kicker" }, sectionName(item.section).toUpperCase()),
            h("strong", null, item.correct + "/" + item.total),
            h("span", null, item.answered + " câu đã trả lời")
          )
        )),
        h("div", { className: "quiz-analysis-grid" },
          h("article", { className: "quiz-analysis-card quiz-local-analysis" },
            h("span", { className: "quiz-kicker" }, "GỢI Ý ÔN TẬP"),
            h("h3", null, "Phần nên luyện tiếp"),
            h("p", null, result.focus),
            result.weakWords.length
              ? h("div", { className: "quiz-missed-words" },
                h("strong", null, "Từ nên xem lại"),
                h("ul", null, result.weakWords.slice(0, 8).map((word) =>
                  h("li", { key: word.id },
                    h("span", { lang: "zh-Hans" }, word.hanzi),
                    h("span", null, word.pinyin),
                    h("span", { lang: "en" }, word.meaning)
                  )
                ))
              )
              : h("p", { className: "quiz-no-misses" }, "Bạn không bỏ lỡ mục từ nào trong bài này.")
          ),
          h("article", {
            className: "quiz-analysis-card quiz-ai-analysis",
            "aria-live": "polite",
            "aria-busy": aiStatus === "loading"
          },
            h("span", { className: "quiz-kicker" }, "AI COACH"),
            h("h3", null, "Phân tích bài làm"),
            aiStatus === "loading" && h("p", { className: "quiz-ai-loading" },
              h("span", { className: "quiz-loader", "aria-hidden": "true" }),
              "AI đang xem câu trả lời của bạn…"
            ),
            aiAnalysis && h("div", { className: "quiz-ai-copy" },
              aiAnalysis.split(/\n+/).filter(Boolean).map((paragraph, index) => h("p", { key: index }, paragraph))
            ),
            aiStatus === "offline" && h("p", { className: "quiz-ai-unavailable" },
              aiMessage + " Gợi ý tự động bên trái vẫn hoạt động."
            ),
            aiStatus === "idle" && h("p", null, "Sau khi chấm bài, AI có thể phân tích phần nghe và đọc từ các câu đã trả lời.")
          )
        ),
        result.errors.length > 0 && h("details", { className: "quiz-review" },
          h("summary", null, "Xem lại " + result.errors.length + " câu sai hoặc bỏ trống"),
          h("div", { className: "quiz-review-list" },
            result.errors.map((answer, index) => h("article", { className: "quiz-review-item", key: answer.question.id },
              h("span", { className: "quiz-review-number" },
                sectionName(answer.question.section) + " · " + String(result.answers.indexOf(answer) + 1).padStart(2, "0")
              ),
              h("strong", { lang: "zh-Hans" }, answer.question.word.hanzi),
              h("span", { className: "quiz-review-pinyin" }, answer.question.word.pinyin),
              h("p", null, answer.unanswered ? "Bạn bỏ trống câu này." : "Bạn chọn: " + answer.selected),
              h("p", { className: "quiz-correct-answer", lang: answer.question.direction === "reading-meaning-to-hanzi" ? "zh-Hans" : "en" }, "Đáp án đúng: " + correctFor(answer.question))
            ))
          )
        ),
        h("p", { className: "quiz-history-note" }, "Lịch sử bài luyện được lưu trên thiết bị riêng với lịch sử quiz cũ.")
      )
    );
  }

  window.HSKQuiz = HSKQuiz;
})();
