(function () {
  'use strict';

  var platform = window.Platform;
  var local = window.PlatformStorage.create('localStorage', 'diagnostics', 1);
  var session = window.PlatformStorage.create('sessionStorage', 'diagnostics', 1);
  var startedAt = new Date().toISOString();
  var pageId = startedAt + '-' + Math.random().toString(36).slice(2);
  var groups = {};
  var observationTimes = {};
  var networkHistory = [];
  var environment;
  var activeNetwork;
  var activePerformance;
  var lastTouch;
  var touch;
  var flashTimer;
  var touchRecord = 'touch-results';
  var touchRevision = 0;
  var touchBackup;
  var touchRestoreSource = null;

  function element(id) {
    return document.getElementById(id);
  }

  function now() {
    return window.performance && typeof window.performance.now === 'function'
      ? window.performance.now() : Date.now();
  }

  function round(value) {
    return Math.round(value * 100) / 100;
  }

  function result(group, id, label, status, detail, values) {
    groups[group] = groups[group] || {};
    groups[group][id] = {
      label: label,
      status: status,
      testedAt: status === 'not_tested' ? null : new Date().toISOString(),
      detail: detail || '',
      values: values || null
    };
  }

  var statusLabels = {
    not_tested: 'Not tested',
    supported: 'Supported',
    unsupported: 'Unsupported',
    error: 'Error',
    measured: 'Measured',
    manual_verification: 'Manual check'
  };

  function render(group) {
    var list = element(group + '-results');
    list.textContent = '';
    Object.keys(groups[group]).forEach(function (id) {
      var item = groups[group][id];
      var row = document.createElement('li');
      var label = document.createElement('span');
      var badge = document.createElement('span');
      row.className = 'result';
      label.textContent = item.label;
      if (item.detail) {
        var detail = document.createElement('span');
        detail.className = 'result-value';
        detail.textContent = item.detail;
        label.appendChild(detail);
      }
      badge.className = 'badge badge-' + item.status;
      badge.textContent = statusLabels[item.status];
      row.appendChild(label);
      row.appendChild(badge);
      list.appendChild(row);
    });
  }

  function captureEnvironment() {
    var viewport = document.documentElement;
    var orientation = window.screen.orientation;
    var mode = platform.displayMode();
    environment = {
      capturedAt: new Date().toISOString(),
      userAgent: navigator.userAgent,
      reportedPlatform: navigator.platform || null,
      screen: { width: screen.width, height: screen.height },
      cssViewport: { width: viewport.clientWidth, height: viewport.clientHeight },
      innerViewport: { width: window.innerWidth, height: window.innerHeight },
      devicePixelRatio: window.devicePixelRatio || null,
      orientation: {
        viewport: window.innerWidth > window.innerHeight ? 'landscape' : 'portrait',
        screenType: orientation && orientation.type || null,
        angle: orientation && typeof orientation.angle === 'number' ? orientation.angle
          : (typeof window.orientation === 'number' ? window.orientation : null)
      },
      displayMode: mode,
      onlineHint: typeof navigator.onLine === 'boolean' ? navigator.onLine : null
    };
    var list = element('environment');
    list.textContent = '';
    [
      ['Reported platform', environment.reportedPlatform || 'Unavailable'],
      ['CSS viewport', viewport.clientWidth + ' × ' + viewport.clientHeight],
      ['Screen (CSS pixels)', screen.width + ' × ' + screen.height],
      ['Pixel ratio', environment.devicePixelRatio || 'Unavailable'],
      ['Viewport orientation', environment.orientation.viewport],
      ['Display mode', mode.standalone ? 'Standalone' : 'Browser tab or undetected'],
      ['Browser user agent', environment.userAgent]
    ].forEach(function (entry) {
      var pair = document.createElement('div');
      var label = document.createElement('dt');
      var value = document.createElement('dd');
      if (entry[0] === 'Browser user agent') {
        pair.className = 'full';
      }
      label.textContent = entry[0];
      value.textContent = entry[1];
      pair.appendChild(label);
      pair.appendChild(value);
      list.appendChild(pair);
    });
  }

  function probeStorage(storage) {
    var name = 'probe-' + pageId;
    var expected = { marker: pageId, count: 1 };
    var written = storage.write(name, expected);
    if (!written.ok) {
      return written;
    }
    var read = storage.read(name);
    var removed = storage.remove(name);
    var after = storage.read(name);
    if (!read.ok || !removed.ok || !after.ok) {
      return { ok: false, error: read.error || removed.error || after.error };
    }
    if (!read.found || !read.value || read.value.marker !== pageId ||
        read.value.count !== 1 || after.found) {
      return { ok: false, error: 'Stored data or deletion could not be verified.' };
    }
    return { ok: true };
  }

  function checkCompatibility() {
    [
      ['blockScope', 'Block scope and const', 'let n = 1; { const n = 2; } return n === 1;'],
      ['arrow', 'Arrow functions', 'return ((n) => n + 1)(1) === 2;'],
      ['async', 'Async functions', 'async function probe() {} return typeof probe === "function";'],
      ['optionalChaining', 'Optional chaining', 'return ({ n: 1 })?.n === 1;'],
      ['nullish', 'Nullish coalescing', 'return (null ?? 2) === 2;']
    ].forEach(function (check) {
      var outcome = platform.languageFeature(check[2]);
      result('compatibility', check[0], check[1], outcome.status, outcome.error);
    });
    [
      ['promise', 'Promises', typeof window.Promise === 'function'],
      ['fetch', 'Fetch API', typeof window.fetch === 'function'],
      ['xhr', 'XMLHttpRequest', typeof window.XMLHttpRequest === 'function'],
      ['touchEvents', 'Touch events', 'ontouchstart' in window || typeof window.TouchEvent === 'function'],
      ['raf', 'Animation frames', typeof window.requestAnimationFrame === 'function'],
      ['webAudio', 'Web Audio', typeof (window.AudioContext || window.webkitAudioContext) === 'function'],
      ['audioElement', 'HTML audio', typeof document.createElement('audio').play === 'function']
    ].forEach(function (check) {
      result('compatibility', check[0], check[1], check[2] ? 'supported' : 'unsupported');
    });
    [
      ['flex', 'CSS flexbox', 'display', 'flex'],
      ['grid', 'CSS grid', 'display', 'grid'],
      ['sticky', 'CSS sticky positioning', 'position', 'sticky']
    ].forEach(function (check) {
      var supported = platform.cssSupports(check[2], check[3]);
      result('compatibility', check[0], check[1],
        supported === null ? 'manual_verification' : (supported ? 'supported' : 'unsupported'),
        supported === null ? 'CSS.supports is unavailable.' : '');
    });

    try {
      var canvas = document.createElement('canvas');
      var ctx = canvas.getContext && canvas.getContext('2d');
      if (ctx) {
        ctx.fillStyle = '#008000';
        ctx.fillRect(0, 0, 1, 1);
        var pixel = ctx.getImageData(0, 0, 1, 1).data;
        var matches = pixel[0] === 0 && pixel[1] === 128 && pixel[2] === 0 && pixel[3] === 255;
        result('compatibility', 'canvas', 'Canvas 2D draw and readback', matches ? 'supported' : 'error');
      } else {
        result('compatibility', 'canvas', 'Canvas 2D draw and readback', 'unsupported');
      }
    } catch (error) {
      result('compatibility', 'canvas', 'Canvas 2D draw and readback', 'error', error.message);
    }

    [
      ['local', 'Local storage write/read/delete', 'localStorage', local],
      ['session', 'Session storage write/read/delete', 'sessionStorage', session]
    ].forEach(function (check) {
      if (!(check[2] in window)) {
        result('storage', check[0], check[1], 'unsupported');
        return;
      }
      var outcome = probeStorage(check[3]);
      result('storage', check[0], check[1], outcome.ok ? 'supported' : 'error', outcome.error);
    });
    render('compatibility');
    render('storage');
  }

  function checkRecord() {
    var record = local.read('persistent-record');
    var valid = record.value && typeof record.value.savedAt === 'string' &&
      typeof record.value.pageId === 'string';
    var detail;
    var status = 'manual_verification';
    if (!record.ok) {
      status = 'error';
      detail = record.error;
    } else if (!record.found) {
      detail = 'No saved record found.';
    } else if (!valid) {
      status = 'error';
      detail = 'The stored record has an unexpected format.';
    } else {
      status = 'measured';
      detail = 'Saved ' + record.value.savedAt +
        (record.value.pageId === pageId ? ' in this page instance.' : ' in an earlier page instance.');
    }
    result('storage', 'persistent', 'Persistence record', status, detail, {
      found: record.ok ? record.found : null,
      savedAt: valid ? record.value.savedAt : null,
      fromEarlierPage: valid ? record.value.pageId !== pageId : null
    });
    render('storage');
    return detail;
  }

  function saveRecord() {
    var write = local.write('persistent-record', { savedAt: new Date().toISOString(), pageId: pageId });
    if (!write.ok) {
      result('storage', 'persistent', 'Persistence record', 'error', write.error);
      render('storage');
      element('storage-feedback').textContent = write.error;
      return;
    }
    element('storage-feedback').textContent = checkRecord();
  }

  function renderTouch() {
    var latency = touch.latencySamples ? {
      samples: touch.latencySamples,
      averageMs: round(touch.latencyTotal / touch.latencySamples),
      maxMs: round(touch.latencyMax)
    } : null;
    var detail = 'A ' + touch.targets.A + ' · B ' + touch.targets.B + ' · C ' + touch.targets.C +
      ' · starts ' + touch.starts + ' · ends ' + touch.ends + ' · clicks ' + touch.clicks +
      ' · canceled ' + touch.cancels + ' · possible duplicates ' + touch.possibleDuplicates;
    result('touch', 'events', 'Target activations and events',
      touch.starts || touch.ends || touch.clicks || touch.cancels ? 'measured' : 'not_tested',
      detail, {
        targets: { A: touch.targets.A, B: touch.targets.B, C: touch.targets.C },
        touchstart: touch.starts,
        touchend: touch.ends,
        click: touch.clicks,
        touchcancel: touch.cancels,
        possibleDuplicates: touch.possibleDuplicates
      });
    result('touch', 'latency', 'Event-to-handler latency', latency ? 'measured' : 'not_tested',
      latency ? latency.averageMs + ' ms average · ' + latency.maxMs + ' ms max' : '', latency);
    groups.touch.events.testedAt = touch.lastEventAt;
    groups.touch.latency.testedAt = touch.lastLatencyAt;
    render('touch');
  }

  function emptyTouch() {
    return { starts: 0, ends: 0, clicks: 0, cancels: 0, possibleDuplicates: 0,
      targets: { A: 0, B: 0, C: 0 }, latencySamples: 0, latencyTotal: 0, latencyMax: 0,
      lastEventAt: null, lastLatencyAt: null };
  }

  function validTouch(record) {
    if (!record || !record.targets || typeof record.lastEventAt !== 'string' ||
        !isFinite(Date.parse(record.lastEventAt))) {
      return false;
    }
    var counts = [record.starts, record.ends, record.clicks, record.cancels,
      record.possibleDuplicates, record.latencySamples,
      record.targets.A, record.targets.B, record.targets.C];
    return counts.every(function (count) {
      return typeof count === 'number' && isFinite(count) && count >= 0 && count % 1 === 0;
    }) && [record.latencyTotal, record.latencyMax].every(function (duration) {
      return typeof duration === 'number' && isFinite(duration) && duration >= 0;
    }) && (record.latencySamples
      ? typeof record.lastLatencyAt === 'string' && isFinite(Date.parse(record.lastLatencyAt))
      : record.lastLatencyAt === null);
  }

  function touchSnapshot(value) {
    if (value && typeof value.revision === 'number' && isFinite(value.revision) &&
        value.revision > 0 && (value.counts === null || validTouch(value.counts))) {
      return value;
    }
    return validTouch(value) ? { revision: Date.parse(value.lastEventAt), counts: value } : null;
  }

  function readTouchBackup(done) {
    var settled = false;
    var timeout = window.setTimeout(function () { finish(null, 'unavailable'); }, 2000);
    function finish(snapshot, state) {
      if (settled) {
        return;
      }
      settled = true;
      window.clearTimeout(timeout);
      done(snapshot, state);
    }
    try {
      if (!window.indexedDB) {
        finish(null, 'unavailable');
        return;
      }
      var open = window.indexedDB.open('ipad-mini-diagnostics', 1);
      open.onupgradeneeded = function () { open.result.createObjectStore('results'); };
      open.onerror = open.onblocked = function () { finish(null, 'unavailable'); };
      open.onsuccess = function () {
        var database = open.result;
        if (settled) {
          database.close();
          return;
        }
        database.onversionchange = function () {
          database.close();
          touchBackup = null;
        };
        var read;
        try {
          read = database.transaction('results').objectStore('results').get(touchRecord);
        } catch (error) {
          database.close();
          finish(null, 'unavailable');
          return;
        }
        read.onerror = function () {
          database.close();
          finish(null, 'unavailable');
        };
        read.onsuccess = function () {
          if (settled) {
            database.close();
            return;
          }
          touchBackup = database;
          var snapshot = touchSnapshot(read.result);
          finish(snapshot, snapshot ? 'found' : (read.result === undefined ? 'empty' : 'invalid'));
        };
      };
    } catch (error) {
      finish(null, 'unavailable');
    }
  }

  function showTouchStorage(detail, localState, backupState, status) {
    result('touch', 'persistence', 'Touch result storage', status, detail, {
      restoredFrom: touchRestoreSource,
      localStorage: localState,
      indexedDB: backupState
    });
    renderTouch();
  }

  function saveTouch(snapshot) {
    var localSaved = local.write(touchRecord, snapshot).ok;
    var localState = localSaved ? 'saved' : 'unavailable';
    function saved(backupSaved) {
      if (snapshot.revision !== touchRevision) {
        return;
      }
      var detail = localSaved && backupSaved ? 'Saved on this device in both local stores.' :
        (localSaved || backupSaved ? 'Saved on this device. Only one local store is available.' :
          'Touch results could not be saved. Export the report before closing.');
      showTouchStorage(detail, localState, backupSaved ? 'saved' : 'unavailable',
        localSaved || backupSaved ? 'measured' : 'error');
    }
    if (!touchBackup) {
      saved(false);
      return;
    }

    try {
      var transaction = touchBackup.transaction('results', 'readwrite');
      var store = transaction.objectStore('results');
      var current = store.get(touchRecord);
      var wrote = false;
      current.onsuccess = function () {
        var previous = touchSnapshot(current.result);
        if (!previous || previous.revision <= snapshot.revision) {
          store.put(snapshot, touchRecord);
          wrote = true;
        }
      };
      transaction.oncomplete = function () { saved(wrote); };
      transaction.onabort = function () { saved(false); };
    } catch (error) {
      saved(false);
    }
  }

  function restoreTouch() {
    touch = emptyTouch();
    renderTouch();
    var saved = local.read(touchRecord);
    var localCopy = saved.ok ? touchSnapshot(saved.value) : null;
    var localState = !saved.ok ? 'unavailable' :
      (localCopy ? 'found' : (saved.found ? 'invalid' : 'empty'));
    readTouchBackup(function (backupCopy, backupState) {
      var useBackup = backupCopy && (!localCopy || backupCopy.revision > localCopy.revision);
      var latest = useBackup ? backupCopy : localCopy;
      if (latest) {
        touchRevision = latest.revision;
        if (latest.counts) {
          touch = latest.counts;
          touchRestoreSource = useBackup ? 'indexedDB' : 'localStorage';
          element('touch-feedback').textContent = 'Restored touch results from an earlier visit.';
        } else {
          element('touch-feedback').textContent = 'Touch counts were reset. Waiting for input.';
        }
        if (!localCopy || !backupCopy || localCopy.revision !== backupCopy.revision) {
          saveTouch(latest);
        } else {
          showTouchStorage('Saved results were found in both local stores.', localState, backupState, 'measured');
        }
      } else {
        var unreadable = localState === 'invalid' || backupState === 'invalid';
        element('touch-feedback').textContent = 'Waiting for input.';
        var unavailable = localState === 'unavailable' && backupState === 'unavailable';
        var detail = unavailable ? 'Neither local store was available.' :
          (unreadable ? 'Saved touch results could not be read.' : 'No saved touch results were found.');
        showTouchStorage(detail, localState, backupState, unreadable || unavailable ? 'error' : 'measured');
      }
      Array.prototype.forEach.call(element('touch-targets').children, function (button) {
        button.disabled = false;
      });
      element('reset-touch').disabled = false;
    });
  }

  function saveCurrentTouch(counts) {
    touchRevision = Math.max(Date.now(), touchRevision + 1);
    saveTouch({ revision: touchRevision, counts: counts && JSON.parse(JSON.stringify(counts)) });
  }

  function resetTouch() {
    touch = emptyTouch();
    lastTouch = null;
    touchRestoreSource = null;
    element('touch-feedback').textContent = 'Waiting for input.';
    renderTouch();
    saveCurrentTouch(null);
  }

  function handleTouch(event) {
    var handled = now();
    var target = event.currentTarget;
    var name = target.getAttribute('data-target');
    var stamp = event.timeStamp;
    var epoch = stamp > 1000000000000;
    var monotonic = window.performance && typeof window.performance.now === 'function';
    var latency = epoch ? Date.now() - stamp : (monotonic ? handled - stamp : NaN);

    touch.lastEventAt = new Date().toISOString();
    if (stamp > 0 && latency >= 0 && latency <= 60000) {
      touch.lastLatencyAt = touch.lastEventAt;
      touch.latencySamples += 1;
      touch.latencyTotal += latency;
      touch.latencyMax = Math.max(touch.latencyMax, latency);
    }
    if (event.type === 'touchstart') {
      touch.starts += 1;
    } else if (event.type === 'touchcancel') {
      touch.cancels += 1;
      lastTouch = null;
    } else if (event.type === 'touchend') {
      touch.ends += 1;
      touch.targets[name] += 1;
      lastTouch = { name: name, at: handled };
    } else {
      touch.clicks += 1;
      if (lastTouch && name === lastTouch.name && event.detail > 0 && handled - lastTouch.at < 700) {
        touch.possibleDuplicates += 1;
      } else {
        touch.targets[name] += 1;
      }
      lastTouch = null;
    }

    Array.prototype.forEach.call(element('touch-targets').children, function (button) {
      button.classList.remove('active');
    });
    target.classList.add('active');
    window.clearTimeout(flashTimer);
    flashTimer = window.setTimeout(function () { target.classList.remove('active'); }, 180);
    element('touch-feedback').textContent = 'Target ' + name + ' · ' + event.type;
    renderTouch();
    saveCurrentTouch(touch);
  }

  function measureComputation() {
    var iterations = 250000;
    var checksum = 0;
    var start = now();
    for (var i = 0; i < iterations; i += 1) {
      checksum = (checksum + (i % 97) * (i % 23)) % 65521;
    }
    var duration = round(now() - start);
    result('performance', 'computation', 'JavaScript computation', 'measured',
      duration + ' ms · ' + iterations + ' iterations',
      { durationMs: duration, iterations: iterations, checksum: checksum });
  }

  function measureCanvas() {
    try {
      var canvas = document.createElement('canvas');
      canvas.width = 256;
      canvas.height = 256;
      var ctx = canvas.getContext && canvas.getContext('2d');
      if (!ctx) {
        result('performance', 'canvas', 'Canvas 2D drawing', 'unsupported');
        return;
      }
      var rectangles = 1500;
      var start = now();
      for (var i = 0; i < rectangles; i += 1) {
        ctx.fillStyle = i % 2 ? '#123456' : '#abcdef';
        ctx.fillRect((i * 31) % 249, (i * 17) % 249, 8, 8);
      }
      var pixel = ctx.getImageData(0, 0, 1, 1).data;
      var duration = round(now() - start);
      result('performance', 'canvas', 'Canvas 2D drawing', 'measured',
        duration + ' ms · ' + rectangles + ' rectangles + pixel readback',
        { durationMs: duration, rectangles: rectangles, alphaAtOrigin: pixel[3] });
    } catch (error) {
      result('performance', 'canvas', 'Canvas 2D drawing', 'error', error.message);
    }
  }

  function runPerformance(done) {
    if (activePerformance) {
      activePerformance.push(done);
      return;
    }
    activePerformance = [done];
    element('run-performance').disabled = true;
    element('performance-feedback').textContent = 'Running benchmarks…';
    measureComputation();
    measureCanvas();

    function finish() {
      render('performance');
      element('run-performance').disabled = false;
      element('performance-feedback').textContent = 'Benchmarks finished.';
      var callbacks = activePerformance;
      activePerformance = null;
      callbacks.forEach(function (callback) { callback(); });
    }

    if (typeof window.requestAnimationFrame !== 'function') {
      result('performance', 'frames', 'Animation frame intervals', 'unsupported');
      finish();
      return;
    }

    var frame;
    var first;
    var count = 0;
    var longest = 0;
    var previous;
    function stop(status, detail, values) {
      window.clearTimeout(timeout);
      if (typeof window.cancelAnimationFrame === 'function') {
        window.cancelAnimationFrame(frame);
      }
      document.removeEventListener('visibilitychange', visibilityChanged);
      result('performance', 'frames', 'Animation frame intervals', status, detail, values);
      finish();
    }
    function visibilityChanged() {
      if (document.hidden) {
        stop('error', 'The page became hidden. Run the test again with this page visible.');
      }
    }
    function sample(timestamp) {
      if (previous === undefined) {
        first = timestamp;
      } else {
        longest = Math.max(longest, timestamp - previous);
        count += 1;
      }
      previous = timestamp;
      if (count === 45) {
        var duration = timestamp - first;
        var average = round(duration / count);
        var fps = duration > 0 ? round(count * 1000 / duration) : null;
        stop('measured', count + ' intervals · ' + average + ' ms average',
          { intervals: count, durationMs: round(duration), averageMs: average,
            longestMs: round(longest), framesPerSecond: fps });
      } else {
        frame = window.requestAnimationFrame(sample);
      }
    }
    var timeout = window.setTimeout(function () {
      stop('error', 'Timed out waiting for animation frames.', { intervalsCollected: count });
    }, 4000);
    document.addEventListener('visibilitychange', visibilityChanged);
    frame = window.requestAnimationFrame(sample);
  }

  function runNetwork(done) {
    if (activeNetwork) {
      activeNetwork.push(done);
      return;
    }
    activeNetwork = [done];
    var started = now();
    var request;
    element('run-network').disabled = true;
    element('network-feedback').textContent = 'Requesting a same-origin stylesheet…';

    function finish(status, detail, httpStatus) {
      var duration = round(now() - started);
      result('network', 'asset', 'Same-origin asset load', status, detail + ' · ' + duration + ' ms', {
        durationMs: duration,
        httpStatus: httpStatus || null,
        onlineHint: typeof navigator.onLine === 'boolean' ? navigator.onLine : null
      });
      networkHistory.push(groups.network.asset);
      if (networkHistory.length > 20) {
        networkHistory.shift();
      }
      render('network');
      element('network-feedback').textContent = detail;
      element('run-network').disabled = false;
      var callbacks = activeNetwork;
      activeNetwork = null;
      callbacks.forEach(function (callback) { callback(); });
    }

    if (typeof window.XMLHttpRequest !== 'function') {
      finish('unsupported', 'XMLHttpRequest is unavailable.');
      return;
    }
    try {
      request = new XMLHttpRequest();
      request.open('GET', '../../shared/css/base.css?probe=' + Date.now() +
        '-' + Math.random().toString(36).slice(2), true);
      request.timeout = 6000;
      request.onload = function () {
        if (request.status >= 200 && request.status < 300 &&
            request.responseText.indexOf('ipad-mini: same-origin network probe asset') !== -1) {
          finish('measured', 'Asset verified (HTTP ' + request.status + ')', request.status);
        } else {
          finish('error', 'Unexpected response or asset contents (HTTP ' + request.status + ')', request.status);
        }
      };
      request.onerror = function () { finish('error', 'Asset request failed'); };
      request.ontimeout = function () { finish('error', 'Asset request timed out'); };
      request.onabort = function () { finish('error', 'Asset request was interrupted'); };
      request.send();
    } catch (error) {
      finish('error', error.message);
    }
  }

  function playTone() {
    var audio = element('test-tone');
    var button = element('play-tone');
    var timeout;
    var settled = false;
    button.disabled = true;
    element('manual-audio').value = '';
    delete observationTimes.audioAudibility;
    element('audio-feedback').textContent = 'Starting test tone…';

    function finish(status, detail) {
      if (settled) {
        return;
      }
      settled = true;
      window.clearTimeout(timeout);
      audio.removeEventListener('ended', playbackEnded);
      audio.removeEventListener('error', playbackFailed);
      if (status === 'error' && !audio.paused) {
        audio.pause();
      }
      result('audio', 'tone', 'Audio test tone', status, detail, {
        method: 'html-audio',
        mediaErrorCode: audio.error ? audio.error.code : null
      });
      element('audio-feedback').textContent = detail;
      button.disabled = false;
      render('audio');
    }

    function playbackEnded() {
      finish('manual_verification', 'Playback finished. Record whether you heard the tone.');
    }

    function playbackFailed() {
      finish('error', 'Safari could not load or play the test tone.');
    }

    if (typeof audio.play !== 'function') {
      finish('unsupported', 'HTML audio playback is unavailable.');
      return;
    }

    audio.addEventListener('ended', playbackEnded);
    audio.addEventListener('error', playbackFailed);
    timeout = window.setTimeout(function () {
      finish('error', 'Audio playback did not finish in time. Tap Play test tone to retry.');
    }, 8000);
    try {
      if (audio.error) {
        audio.load();
      } else if (audio.currentTime > 0) {
        audio.currentTime = 0;
      }
      var playing = audio.play();
      if (playing && typeof playing.catch === 'function') {
        playing.catch(function () { playbackFailed(); });
      }
    } catch (error) {
      finish('error', error.message);
    }
  }

  function runChecks() {
    var remaining = 2;
    element('run-checks').disabled = true;
    element('run-status').textContent = 'Running browser, storage, network and performance checks…';
    captureEnvironment();
    checkCompatibility();
    checkRecord();
    function finished() {
      remaining -= 1;
      if (remaining === 0) {
        element('run-checks').disabled = false;
        element('run-status').textContent = 'Automated checks finished. Complete the touch, audio and manual checks below.';
      }
    }
    runNetwork(finished);
    runPerformance(finished);
  }

  function reportJSON() {
    captureEnvironment();
    var observations = {};
    Array.prototype.forEach.call(document.querySelectorAll('[data-observation]'), function (input) {
      var key = input.getAttribute('data-observation');
      observations[key] = {
        status: 'manual_verification',
        outcome: input.value || null,
        recordedAt: observationTimes[key] || null
      };
    });
    return platform.stringifyReport({
      schemaVersion: 1,
      platformVersion: platform.version,
      sessionStartedAt: startedAt,
      exportedAt: new Date().toISOString(),
      environment: environment,
      results: groups,
      networkHistory: networkHistory,
      manualObservations: observations,
      notes: element('observations').value
    });
  }

  function selectReport(text) {
    var field = element('report-json');
    field.value = text;
    element('report-text').hidden = false;
    var selected = platform.selectText(field);
    element('report-feedback').textContent = selected
      ? 'Use the browser’s Copy command. If needed, press and hold the JSON text to select it.'
      : 'Press and hold the JSON text, then use Select All and Copy.';
  }

  element('run-checks').addEventListener('click', runChecks);
  element('save-record').addEventListener('click', saveRecord);
  element('check-record').addEventListener('click', function () {
    element('storage-feedback').textContent = checkRecord();
  });
  element('run-performance').addEventListener('click', function () { runPerformance(function () {}); });
  element('run-network').addEventListener('click', function () { runNetwork(function () {}); });
  element('play-tone').addEventListener('click', playTone);
  element('reset-touch').addEventListener('click', resetTouch);
  Array.prototype.forEach.call(element('touch-targets').children, function (button) {
    ['touchstart', 'touchend', 'touchcancel', 'click'].forEach(function (type) {
      button.addEventListener(type, handleTouch);
    });
  });
  Array.prototype.forEach.call(document.querySelectorAll('[data-observation]'), function (input) {
    input.addEventListener('change', function () {
      observationTimes[input.getAttribute('data-observation')] = new Date().toISOString();
    });
  });
  element('select-report').addEventListener('click', function () { selectReport(reportJSON()); });
  element('download-report').addEventListener('click', function () {
    var text = reportJSON();
    if (platform.downloadJSON(text, 'ipad-mini-diagnostics-' + new Date().toISOString().slice(0, 10) + '.json')) {
      if (!element('report-text').hidden) {
        element('report-json').value = text;
      }
      element('report-feedback').textContent = 'Download requested. If no file appears, use Select JSON text.';
    } else {
      selectReport(text);
    }
  });

  var resizeTimer;
  function scheduleCapture() {
    window.clearTimeout(resizeTimer);
    resizeTimer = window.setTimeout(captureEnvironment, 120);
  }
  ['resize', 'orientationchange', 'pageshow', 'online', 'offline'].forEach(function (type) {
    window.addEventListener(type, scheduleCapture);
  });

  result('performance', 'computation', 'JavaScript computation', 'not_tested');
  result('performance', 'canvas', 'Canvas 2D drawing', 'not_tested');
  result('performance', 'frames', 'Animation frame intervals', 'not_tested');
  result('network', 'asset', 'Same-origin asset load', 'not_tested');
  result('audio', 'tone', 'Audio test tone', 'not_tested');
  ['performance', 'network', 'audio'].forEach(render);
  restoreTouch();
  captureEnvironment();
  checkCompatibility();
  checkRecord();
  element('run-status').textContent = 'Browser and storage checks complete. Run automated checks to include network and performance.';
}());
