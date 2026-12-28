(function (global) {
  'use strict';

  function displayMode() {
    var iosStandalone = global.navigator.standalone;
    var mediaStandalone = typeof global.matchMedia === 'function'
      ? global.matchMedia('(display-mode: standalone)').matches : null;
    return {
      standalone: iosStandalone === true || mediaStandalone === true,
      navigatorStandalone: typeof iosStandalone === 'boolean' ? iosStandalone : null,
      mediaStandalone: mediaStandalone
    };
  }

  function languageFeature(source) {
    var probe;
    try {
      probe = new Function(source);
    } catch (error) {
      if (error.name === 'SyntaxError') {
        return { status: 'unsupported' };
      }
      return { status: 'error', error: error.name + ': ' + error.message };
    }

    try {
      return { status: probe() === true ? 'supported' : 'error' };
    } catch (error) {
      return { status: 'error', error: error.name + ': ' + error.message };
    }
  }

  // Same-origin navigation requests fresh HTML without changing the storage origin.
  function freshNavigation(link) {
    link.addEventListener('click', function (event) {
      if (event.defaultPrevented || event.button !== 0 || event.metaKey ||
          event.ctrlKey || event.shiftKey || event.altKey ||
          link.protocol !== global.location.protocol || link.host !== global.location.host) {
        return;
      }
      var url = new global.URL(link.href);
      url.searchParams.set('_nav', String(Date.now()));
      event.preventDefault();
      global.location.assign(url.href);
    });
  }

  Array.prototype.forEach.call(document.querySelectorAll('[data-app-navigation]'), freshNavigation);

  function selectText(field) {
    field.focus();
    try {
      field.select();
      field.setSelectionRange(0, field.value.length);
    } catch (error) {
      return false;
    }
    return true;
  }

  function downloadJSON(text, filename) {
    var link = document.createElement('a');
    var urls = global.URL || global.webkitURL;
    if (!('download' in link) || typeof global.Blob !== 'function' ||
        !urls || typeof urls.createObjectURL !== 'function') {
      return false;
    }
    var url;
    try {
      url = urls.createObjectURL(new global.Blob([text], { type: 'application/json' }));
      link.href = url;
      link.download = filename;
      link.hidden = true;
      document.body.appendChild(link);
      link.click();
      return true;
    } catch (error) {
      return false;
    } finally {
      if (link.parentNode) {
        link.parentNode.removeChild(link);
      }
      if (url) {
        global.setTimeout(function () { urls.revokeObjectURL(url); }, 30000);
      }
    }
  }

  global.Platform = {
    version: '0.1.4',
    displayMode: displayMode,
    languageFeature: languageFeature,
    cssSupports: function (property, value) {
      return typeof global.CSS !== 'undefined' && typeof global.CSS.supports === 'function'
        ? global.CSS.supports(property, value) : null;
    },
    stringifyReport: function (report) { return JSON.stringify(report, null, 2); },
    selectText: selectText,
    downloadJSON: downloadJSON
  };
}(window));
