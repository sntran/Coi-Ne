// Install: Chrome tells the page when the app can go on the home screen. Then the Play screen and
// the settings show an Install button, which opens the install box of Chrome. iPads have no such
// box: the settings show the steps. In the installed app, nothing shows.

export const installState = {
  can: false, // Chrome can install the app now
  installed: false, // the app runs from the home screen, or was installed just now
  ios: false, // an iPad or iPhone: no install box
};

const standalone = () =>
  matchMedia('(display-mode: standalone), (display-mode: fullscreen)').matches || navigator.standalone === true;
installState.installed = standalone();
installState.ios = /iPad|iPhone|iPod/.test(navigator.userAgent) || (navigator.platform === 'MacIntel' && navigator.maxTouchPoints > 1);

let ask = null;
const listeners = new Set();
function emit() {
  for (const fn of [...listeners]) fn(installState);
}

/** Call fn now and at each change. Returns a function that stops the calls. */
export function onInstall(fn) {
  listeners.add(fn);
  fn(installState);
  return () => listeners.delete(fn);
}

addEventListener('beforeinstallprompt', (event) => {
  event.preventDefault();
  ask = event;
  installState.can = !installState.installed;
  emit();
});

addEventListener('appinstalled', () => {
  ask = null;
  installState.can = false;
  installState.installed = true;
  emit();
});

/** Open the install box of Chrome. */
export async function promptInstall() {
  if (!ask) return;
  const event = ask;
  event.prompt();
  const choice = await event.userChoice.catch(() => ({}));
  if (choice.outcome === 'accepted') {
    ask = null;
    installState.can = false;
    emit();
  }
}
