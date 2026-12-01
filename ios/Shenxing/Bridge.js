(() => {
  'use strict';
  const read = (key, fallback) => localStorage.getItem(key) || fallback;
  const write = (key, value) => {
    try {
      localStorage.setItem(key, value);
      return true;
    } catch (_) {
      return false;
    }
  };
  const send = message => window.webkit.messageHandlers.shenxing.postMessage(message);
  window.Native = {
    read: () => read('shenxing', '{}'),
    write: value => write('shenxing', value),
    readRecovery: () => read('shenxing-recovery', ''),
    saveRecovery: value => write('shenxing-recovery', value),
    readThemeImage: key => read('shenxing-skin-' + key, ''),
    saveThemeBackground: (key, value) => write('shenxing-skin-' + key, value),
    deleteThemeImage: key => {
      try {
        localStorage.removeItem('shenxing-skin-' + key);
        return true;
      } catch (_) {
        return false;
      }
    },
    exportData: value => send({action: 'export', value}),
    importData: () => send({action: 'import'}),
    pickThemeImage: key => send({action: 'pickImage', key}),
    close: () => {}
  };
})();
