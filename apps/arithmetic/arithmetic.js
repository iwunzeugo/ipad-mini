(function () {
  'use strict';
  var pairs = [], a, b, previous = -1, sum, locked = false;
  var equation = document.getElementById('equation');
  var feedback = document.getElementById('feedback');
  var buttons = Array.prototype.slice.call(document.querySelectorAll('.answer'));
  for (a = 0; a <= 5; a++) {
    for (b = 0; b <= 5 - a; b++) pairs.push([a, b]);
  }
  function pick(n) { return Math.floor(Math.random() * n); }
  function next() {
    var index = pick(pairs.length - (previous >= 0 ? 1 : 0));
    if (previous >= 0 && index >= previous) index++;
    previous = index;
    var pair = pairs[index], wrong = [], options, i, j, temp;
    sum = pair[0] + pair[1];
    for (i = 0; i <= 5; i++) if (i !== sum) wrong.push(i);
    options = [sum, wrong.splice(pick(wrong.length), 1)[0], wrong.splice(pick(wrong.length), 1)[0]];
    for (i = 2; i > 0; i--) {
      j = pick(i + 1); temp = options[i]; options[i] = options[j]; options[j] = temp;
    }
    equation.textContent = pair[0] + ' + ' + pair[1] + ' = ?';
    feedback.textContent = '';
    buttons.forEach(function (button, k) {
      button.textContent = options[k]; button.className = 'answer'; button.disabled = false;
    });
    locked = false;
  }
  buttons.forEach(function (button) {
    button.addEventListener('click', function () {
      if (locked) return;
      buttons.forEach(function (item) { item.className = 'answer'; });
      if (Number(button.textContent) === sum) {
        locked = true;
        button.className = 'answer correct';
        feedback.textContent = 'Correct!';
        buttons.forEach(function (item) { item.disabled = true; });
        window.setTimeout(next, 650);
      } else {
        button.className = 'answer incorrect';
        feedback.textContent = 'Try again';
      }
    });
  });
  next();
}());
