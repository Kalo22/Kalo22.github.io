// Morning notifications: the Settings page that turns them on and gives the code to save on GitHub.
import { el, button } from "./settings.js";

// the public half of the site's key, written here by scout/push_keys.py; empty means not set up yet
export const PUBLIC_KEY = "BJcbCqL4QsgdgAUWCQ5WZr0X87odIEw926vIRptd-nO_uTJNs-J1-VaM8uZlAoAR7qBRTOlEhcHEu66_xKFIbSA";

const SECRETS = "https://github.com/Kalo22/Kalo22.github.io/settings/secrets/actions";
const SEND = "https://github.com/Kalo22/Kalo22.github.io/actions/workflows/send-notification.yml";
const WAIT = 5000; // how long to wait for the service worker

const bytes = text => Uint8Array.from(atob(text.replace(/-/g, "+").replace(/_/g, "/")), c => c.charCodeAt(0));

// an iPad says it is a Mac, but a Mac has no touch screen
const iPhone = () => /iPhone|iPad|iPod/.test(navigator.userAgent) ||
  (navigator.platform === "MacIntel" && navigator.maxTouchPoints > 1);
const installed = () => navigator.standalone === true || matchMedia("(display-mode: standalone)").matches;

const ready = () => Promise.race([navigator.serviceWorker.ready,
  new Promise((resolve, reject) => setTimeout(() => reject(new Error("no service worker")), WAIT))]);

export function renderNotifications(panel) {
  const body = el("div");
  const status = el("p", "warning");
  status.setAttribute("role", "status");
  panel.append(body, status);
  // replaces what is on the page; a text becomes a paragraph
  const show = (...parts) => {
    status.textContent = "";
    body.replaceChildren(...parts.map(p => typeof p === "string" ? el("p", "", p) : p));
  };
  const blocked = () => show("Notifications are blocked for SourceLens.", iPhone()
    ? "Allow them in the Settings app: Notifications, then SourceLens (Scout, if you added the app before the new name). Then open this page again."
    : "Allow them in your browser's settings for this site, and in your device's notification settings. Then open this page again.");

  if (!PUBLIC_KEY) return show("Not set up yet.", "The site owner has to create the keys first.");
  if (iPhone() && !installed()) {
    return show("On an iPhone or iPad, add SourceLens to the Home Screen first.",
      "In Safari, tap Share, then Add to Home Screen. Open SourceLens from there and come back to this page.",
      "This needs iOS 16.4 or later.");
  }
  if (!("serviceWorker" in navigator && "PushManager" in window && "Notification" in window)) {
    return show("This browser cannot show notifications.", "An iPhone or iPad needs iOS 16.4 or later.");
  }
  if (Notification.permission === "denied") return blocked();

  show("Checking…");
  const key = bytes(PUBLIC_KEY);
  ready().then(async registration => {
    const off = () => {
      const turnOn = button("main-button", "Turn on notifications");
      show("Notifications are off on this device.", "Get one notification on weekdays, when the morning news is ready.", turnOn);
      turnOn.addEventListener("click", () => {
        status.textContent = "";
        turnOn.disabled = true;
        // asked for straight from the tap: Safari refuses otherwise
        registration.pushManager.subscribe({ userVisibleOnly: true, applicationServerKey: key }).then(subscription => {
          on(subscription);
          // the button that was tapped is gone: keep the keyboard on the page
          body.querySelector("button").focus();
        }, () => {
          if (Notification.permission === "denied") return blocked();
          turnOn.disabled = false;
          status.textContent = "Notifications were not turned on. Try again.";
        });
      });
      return turnOn;
    };

    const on = subscription => {
      const label = el("label", "field", "Your code");
      const code = el("input");
      code.type = "text"; code.readOnly = true;
      code.value = JSON.stringify(subscription);
      label.append(code);
      const copy = button("main-button", "Copy the code");
      copy.addEventListener("click", async () => {
        try {
          await navigator.clipboard.writeText(code.value);
          status.textContent = "Code copied.";
        } catch {
          code.select();
          status.textContent = "Could not copy. The code is selected: copy it yourself.";
        }
      });
      const link = el("a", "", "Open GitHub secrets");
      link.href = SECRETS; link.target = "_blank"; link.rel = "noopener";
      const where = el("p");
      where.append(link);
      const send = el("a", "", "Send a notification now");
      send.href = SEND; send.target = "_blank"; send.rel = "noopener";
      const sendLine = el("p");
      sendLine.append(send);
      const turnOff = button("quiet", "Turn off");
      turnOff.addEventListener("click", () => {
        turnOff.disabled = true;
        subscription.unsubscribe().then(() => off().focus(), () => {
          turnOff.disabled = false;
          status.textContent = "Notifications could not be turned off. Try again.";
        });
      });
      show("Notifications are on for this device. They start once the code below is saved on GitHub.",
        "Only the site owner can finish this setup. This page cannot check that the code was saved.",
        label, copy,
        "Save it as a secret named PUSH_SUBSCRIPTIONS. Other devices use PUSH_SUBSCRIPTIONS_2, _3 and _4. Never paste the code into a chat.",
        where,
        "To send one by hand, open the page below on GitHub and press Run workflow.",
        sendLine,
        "Turn off stops notifications on this device. Turning them on again gives a new code to save.",
        turnOff);
    };

    let subscription = await registration.pushManager.getSubscription();
    // made with an older key: nothing can be sent to it any more
    const used = subscription?.options.applicationServerKey;
    if (used && String(new Uint8Array(used)) !== String(key)) {
      await subscription.unsubscribe();
      subscription = null;
    }
    if (subscription && Notification.permission === "granted") on(subscription);
    else off();
  }).catch(() => show("Notifications are not available right now. Close SourceLens, open it again and retry."));
}
