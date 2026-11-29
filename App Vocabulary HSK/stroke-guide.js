(function () {
  var dialog, writer, currentText, replayTimer, autoReplay = true, mode = 'watch';
  var currentIndex = 0;

  function ensureDialog() {
    if (dialog) return;
    dialog = document.createElement('dialog');
    dialog.className = 'stroke-dialog';
    dialog.setAttribute('aria-labelledby', 'stroke-title');
    dialog.innerHTML = '<div class="stroke-head"><h2 id="stroke-title">Stroke order</h2><button class="stroke-close" type="button" aria-label="Close">×</button></div><div class="stroke-mode" role="group" aria-label="Character practice mode"><button class="stroke-mode-button active" type="button" data-mode="watch" aria-pressed="true">Watch strokes</button><button class="stroke-mode-button" type="button" data-mode="trace" aria-pressed="false">Trace it</button></div><div class="stroke-canvas"></div><div class="stroke-error" role="status" aria-live="polite"></div><div class="stroke-controls"><label class="stroke-auto"><input class="stroke-auto-toggle" type="checkbox" checked> Auto replay</label><button class="btn stroke-replay" type="button">↻ Replay</button><button class="btn stroke-next" type="button">Next character →</button></div>';
    document.body.appendChild(dialog);
    dialog.querySelector('.stroke-close').addEventListener('click', function () { dialog.close(); });
    dialog.addEventListener('click', function (event) { if (event.target === dialog) closeGuide(); });
    dialog.querySelector('.stroke-replay').addEventListener('click', replay);
    dialog.querySelector('.stroke-auto-toggle').addEventListener('change', function (event) { autoReplay = event.target.checked; });
    Array.prototype.forEach.call(dialog.querySelectorAll('.stroke-mode-button'), function (button) {
      button.addEventListener('click', function () { setMode(button.dataset.mode); });
    });
    dialog.querySelector('.stroke-next').addEventListener('click', function () {
      if (!currentText) return;
      currentIndex = (currentIndex + 1) % Array.from(currentText).length;
      showCharacter(Array.from(currentText)[currentIndex]);
    });
    dialog.addEventListener('close', function () { stopWriter(); });
  }

  function stopWriter() {
    if (replayTimer) { clearTimeout(replayTimer); replayTimer = null; }
    if (!writer) return;
    try { if (typeof writer.cancelAnimation === 'function') writer.cancelAnimation(); } catch (_) { /* closing the guide should never interrupt the app */ }
    try { if (typeof writer.cancelQuiz === 'function') writer.cancelQuiz(); } catch (_) { /* cancel quiz when changing modes */ }
    writer = null;
  }

  function closeGuide() {
    if (dialog && dialog.open) dialog.close();
  }

  function animate() {
    if (!writer) return;
    if (replayTimer) { clearTimeout(replayTimer); replayTimer = null; }
    var activeWriter = writer;
    activeWriter.animateCharacter({ onComplete: function () {
      if (mode === 'watch' && autoReplay && writer === activeWriter && dialog && dialog.open) {
        replayTimer = setTimeout(function () { replayTimer = null; animate(); }, 700);
      }
    } });
  }

  function trace() {
    if (!dialog || !dialog.open) return;
    stopWriter();
    var canvas = dialog.querySelector('.stroke-canvas');
    var error = dialog.querySelector('.stroke-error');
    canvas.replaceChildren(); error.textContent = 'Trace the character with your mouse, touch, or pen.';
    if (!window.HanziWriter) return;
    writer = HanziWriter.create(canvas, Array.from(currentText)[currentIndex], {
      width: 240, height: 240, padding: 12, showOutline: true, showCharacter: false,
      strokeColor: '#31553d', outlineColor: '#dce8dc', drawingWidth: 8,
      charDataLoader: function (char, onLoad) {
        fetch('https://cdn.jsdelivr.net/npm/hanzi-writer-data@2.0.1/' + encodeURIComponent(char) + '.json')
          .then(function (response) { if (!response.ok) throw new Error('Character data unavailable'); return response.json(); })
          .then(onLoad).catch(function () { error.textContent = 'Stroke data is not available for ' + char + '.'; });
      }
    });
    writer.quiz({ onComplete: function () {
      if (writer) error.textContent = 'Nice work. You traced ' + Array.from(currentText)[currentIndex] + ' in stroke order.';
    } });
  }

  function setMode(nextMode) {
    if (nextMode !== 'watch' && nextMode !== 'trace') return;
    mode = nextMode;
    var tracing = mode === 'trace';
    dialog.classList.toggle('is-tracing', tracing);
    Array.prototype.forEach.call(dialog.querySelectorAll('.stroke-mode-button'), function (button) {
      var selected = button.dataset.mode === mode;
      button.classList.toggle('active', selected);
      button.setAttribute('aria-pressed', String(selected));
    });
    dialog.querySelector('.stroke-replay').textContent = tracing ? '↻ Try again' : '↻ Replay';
    if (tracing) trace(); else showCharacter(Array.from(currentText)[currentIndex]);
  }

  function replay() {
    if (mode === 'trace') { trace(); return; }
    if (!writer) return;
    animate();
  }

  function showCharacter(character) {
    var canvas = dialog.querySelector('.stroke-canvas');
    var error = dialog.querySelector('.stroke-error');
    stopWriter();
    canvas.replaceChildren(); error.textContent = '';
    dialog.querySelector('#stroke-title').textContent = 'Write ' + character;
    if (!window.HanziWriter) { error.textContent = 'The writing guide could not load. Check your internet connection.'; return; }
    if (mode === 'trace') { trace(); return; }
    writer = HanziWriter.create(canvas, character, {
      width: 240, height: 240, padding: 12, showOutline: true, showCharacter: false,
      strokeColor: '#31553d', outlineColor: '#dce8dc', drawingWidth: 8,
      charDataLoader: function (char, onLoad) {
        fetch('https://cdn.jsdelivr.net/npm/hanzi-writer-data@2.0.1/' + encodeURIComponent(char) + '.json')
          .then(function (response) { if (!response.ok) throw new Error('Character data unavailable'); return response.json(); })
          .then(onLoad).catch(function () { error.textContent = 'Stroke data is not available for ' + char + '.'; });
      }
    });
    animate();
  }

  window.showStrokeGuide = function (text) {
    currentText = Array.from(String(text || '')).filter(function (char) { return /\p{Script=Han}/u.test(char); }).join('');
    if (!currentText) return;
    currentIndex = 0; mode = 'watch'; ensureDialog();
    dialog.classList.remove('is-tracing');
    dialog.querySelectorAll('.stroke-mode-button').forEach(function (button) {
      var selected = button.dataset.mode === mode;
      button.classList.toggle('active', selected);
      button.setAttribute('aria-pressed', String(selected));
    });
    dialog.querySelector('.stroke-replay').textContent = '↻ Replay';
    showCharacter(Array.from(currentText)[currentIndex]);
    if (!dialog.open) dialog.showModal();
  };
})();
