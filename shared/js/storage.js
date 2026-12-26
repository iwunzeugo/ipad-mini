(function (global) {
  'use strict';

  function create(area, app, version) {
    function key(name) {
      return 'ipad-mini:v' + version + ':' + app + ':' + name;
    }

    function attempt(operation) {
      try {
        return operation(global[area]);
      } catch (error) {
        return { ok: false, error: error.name + ': ' + error.message };
      }
    }

    return {
      read: function (name) {
        return attempt(function (storage) {
          var raw = storage.getItem(key(name));
          return { ok: true, found: raw !== null, value: raw === null ? null : JSON.parse(raw) };
        });
      },
      write: function (name, value) {
        return attempt(function (storage) {
          var raw = JSON.stringify(value);
          if (typeof raw !== 'string') {
            throw new TypeError('The value cannot be serialized as JSON.');
          }
          storage.setItem(key(name), raw);
          return { ok: true };
        });
      },
      remove: function (name) {
        return attempt(function (storage) {
          storage.removeItem(key(name));
          return { ok: true };
        });
      }
    };
  }

  global.PlatformStorage = { create: create };
}(window));
