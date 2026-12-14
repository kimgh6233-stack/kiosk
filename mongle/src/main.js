// 몽글이 메인 프로세스: 투명·항상 위·클릭 통과 창, 트레이 메뉴, 부르기 단축키
const { app, BrowserWindow, screen, ipcMain, globalShortcut, Tray, Menu, nativeImage } = require('electron');
const path = require('path');
const fs = require('fs');

const SNAPSHOT = process.argv.includes('--snapshot'); // 동작 확인용: 화면을 찍고 종료

// .env 읽기 (키 값은 코드에 직접 쓰지 않음)
function loadEnv() {
  const file = path.join(__dirname, '..', '.env');
  if (!fs.existsSync(file)) return;
  for (const line of fs.readFileSync(file, 'utf8').split(/\r?\n/)) {
    const m = line.match(/^\s*([A-Z0-9_]+)\s*=\s*(.*)\s*$/);
    if (m && !process.env[m[1]]) process.env[m[1]] = m[2].replace(/^["']|["']$/g, '');
  }
}
loadEnv();

let win = null;
let tray = null;

function createWindow() {
  const { workArea } = screen.getPrimaryDisplay();
  win = new BrowserWindow({
    x: workArea.x,
    y: workArea.y,
    width: workArea.width,
    height: workArea.height,
    transparent: true,
    frame: false,
    resizable: false,
    movable: false,
    hasShadow: false,
    skipTaskbar: true,
    alwaysOnTop: true,
    focusable: SNAPSHOT, // 평소엔 다른 창의 키보드 입력을 빼앗지 않음
    backgroundColor: '#00000000',
    webPreferences: {
      preload: path.join(__dirname, 'preload.js'),
      contextIsolation: true,
      nodeIntegration: false,
      sandbox: true,
    },
  });

  // 'screen-saver' 단계: 다른 앱 창보다 항상 위
  win.setAlwaysOnTop(true, 'screen-saver');
  if (process.platform === 'darwin') {
    win.setVisibleOnAllWorkspaces(true, { visibleOnFullScreen: true });
  }
  // 기본은 클릭 통과. 마우스가 몽글이 위에 올라가면 렌더러가 잠깐 해제함
  win.setIgnoreMouseEvents(true, { forward: true });

  win.loadFile(path.join(__dirname, 'renderer', 'index.html'), {
    query: { w: String(workArea.width), h: String(workArea.height) },
  });

  if (SNAPSHOT) {
    win.webContents.once('did-finish-load', () => {
      setTimeout(async () => {
        const img = await win.webContents.capturePage();
        fs.writeFileSync(path.join(__dirname, '..', 'snapshot.png'), img.toPNG());
        console.log('snapshot saved', img.getSize());
        app.quit();
      }, 2500);
    });
  }
}

function createTray() {
  const icon = nativeImage.createFromPath(path.join(__dirname, '..', 'assets', 'tray.png'));
  tray = new Tray(icon); // tray@2x.png 은 고해상도 화면에서 자동 사용
  tray.setToolTip('몽글이');
  const send = (ch, arg) => win && win.webContents.send(ch, arg);
  const faces = [
    ['기본', 'idle'], ['듣는 중', 'listen'], ['생각 중', 'think'],
    ['기쁨', 'happy'], ['시무룩', 'sad'], ['놀람', 'surprised'],
  ];
  tray.setContextMenu(Menu.buildFromTemplate([
    { label: '표정 보기', submenu: faces.map(([label, id]) => ({ label, click: () => send('face', id) })) },
    { label: '산책 멈추기 / 다시 걷기', click: () => send('toggle-walk') },
    { type: 'separator' },
    { label: '몽글이 종료', click: () => app.quit() },
  ]));
}

function registerHotkey() {
  const fallback = process.platform === 'darwin' ? 'Control+Alt+Space' : 'Control+Space';
  const key = process.env.MONGLE_HOTKEY || fallback;
  const ok = globalShortcut.register(key, () => win && win.webContents.send('summon'));
  if (!ok) console.warn(`단축키 ${key} 등록 실패: 다른 프로그램이 쓰는 중일 수 있음. .env의 MONGLE_HOTKEY로 바꿔 주세요.`);
}

ipcMain.on('set-ignore-mouse', (_e, ignore) => {
  if (!win) return;
  if (ignore) win.setIgnoreMouseEvents(true, { forward: true });
  else win.setIgnoreMouseEvents(false);
});

app.whenReady().then(() => {
  if (process.platform === 'darwin' && app.dock) app.dock.hide();
  createWindow();
  if (!SNAPSHOT) {
    createTray();
    registerHotkey();
  }
});

app.on('will-quit', () => globalShortcut.unregisterAll());
app.on('window-all-closed', () => app.quit());
