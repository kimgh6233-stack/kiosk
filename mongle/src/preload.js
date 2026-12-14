// 렌더러에 꼭 필요한 통로만 열어 둠
const { contextBridge, ipcRenderer } = require('electron');

contextBridge.exposeInMainWorld('mongleBridge', {
  setIgnoreMouse: (ignore) => ipcRenderer.send('set-ignore-mouse', ignore),
  on: (channel, fn) => {
    if (['face', 'toggle-walk', 'summon'].includes(channel)) {
      ipcRenderer.on(channel, (_e, arg) => fn(arg));
    }
  },
});
