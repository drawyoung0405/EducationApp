(() => {
  const root = document.getElementById("quiz-root");
  const React = window.React;
  const ReactDOM = window.ReactDOM;

  if (root && React && ReactDOM?.createRoot && window.HSKQuiz) {
    ReactDOM.createRoot(root).render(
      React.createElement(window.HSKQuiz, { words: window.HSK_EXAM_DATA || [] })
    );
  } else if (root) {
    const message = document.createElement("p");
    message.className = "quiz-page-error";
    message.setAttribute("role", "alert");
    message.textContent = "Bài luyện chưa tải được. Hãy làm mới trang hoặc thử lại sau.";
    root.replaceChildren(message);
  }

  const isTestInProgress = () => Boolean(document.querySelector("#quiz .quiz-question"));
  let allowLeave = false;
  const confirmExit = (event) => {
    if (!isTestInProgress()) return;
    if (!window.confirm("Bài làm hiện tại chưa hoàn tất. Bạn muốn rời trang và bỏ bài này chứ?")) event.preventDefault();
    else allowLeave = true;
  };

  document.querySelectorAll("[data-quiz-exit]").forEach((link) => {
    link.addEventListener("click", confirmExit);
  });

  window.addEventListener("beforeunload", (event) => {
    if (!isTestInProgress() || allowLeave) return;
    event.preventDefault();
    event.returnValue = "";
  });
})();
