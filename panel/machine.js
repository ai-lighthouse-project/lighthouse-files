// The machine Files shows, first in its header -- and, on a Lighthouse that offers it (app protocol 1.23:
// instances.machines and instances.move), a menu of the machines it can show instead. Picking one moves this instance
// there, at that machine's home folder: nothing is copied, nothing falls back to another machine, and a move refused
// leaves the panel as it was. Not while the file open has edits not saved, a save under way, or a change on disk to
// settle: those stay with the machine they were made on. On an older Lighthouse: nothing is drawn.
//
// THE PLACEMENT THIS VIEW SHOWS (`<machine>@<moves>`, instances.machines' `view`) is read once, as the panel connects
// (machinesConnect: before anything else is asked), and said on every request it makes (`files_view`), so Lighthouse
// refuses one made for another placement -- this instance moved since, from another window, even A -> B -> A. The chip
// names that placement's machine; once Lighthouse says the instance shows another, it says this view is out of date and
// a click reloads it (not while something here is unsaved: that can no longer be saved, and is left for the reader).
import { el, lighthouse, ICONS, instanceId, strokeIcon } from "/api/fileedit/page.js";
import { ed, edHead, edKeep } from "/api/fileedit/editor.js";
import { edNote } from "/api/fileedit/editor-open.js";

// lighthouse-fileedit's editor.js keeps the folder shown and the file open per instance under these keys
const ROOT_KEY = "ag-editor-folder", FILE_KEY = "ag-editor-file";
const SCREEN = "M2.25 3h11.5a.75.75 0 0 1 .75.75v6.75a.75.75 0 0 1-.75.75H2.25a.75.75 0 0 1-.75-.75V3.75A.75.75 0 0 1 2.25 3zM5.5 13.75h5M8 11.25v2.5";

const mc = { list: null, err: "", menu: null, moving: "", opened: null };

const offered = (g) => !!g && typeof g.has === "function" && g.has("instances.machines") && g.has("instances.move");
const current = (list) => (list || []).find((m) => m.current) || null;

/** Lighthouse.connect made to answer with an object that says this view's placement on each request (module doc): the
 * placement read first. Called before edStart, which connects through it. */
export function machinesConnect() {
  const real = window.Lighthouse;
  let wrapping = null;
  window.Lighthouse = Object.freeze({
    connect: () => (wrapping ??= real.connect().then(placed).catch((e) => { wrapping = null; throw e; })),
  });
}

async function placed(g) {
  if (!offered(g)) return g;
  try {
    mc.list = await g.instances.machines();
    const now = current(mc.list);
    if (now && now.view) mc.opened = { name: now.name, label: now.label, view: now.view };
  } catch (e) { mc.err = (e && e.message) || String(e); }
  if (!mc.opened) return g;                          // (Lighthouse checks this panel by its connection instead)
  const view = (q) => ({ ...(q || {}), files_view: mc.opened.view });
  const w = Object.create(g);
  Object.defineProperty(w, "request", { value: (path, body, o = {}) => g.request(path, body, { ...o, query: view(o.query) }) });
  Object.defineProperty(w, "url", { value: (path, q) => g.url(path, view(q)) });
  return w;
}

/** The machines read again, and the header drawn with them. */
export async function machinesRead() {
  if (!offered(lighthouse) || !mc.opened) return;
  try { mc.list = await lighthouse.instances.machines(); mc.err = ""; }
  catch (e) { mc.err = (e && e.message) || String(e); }
  edHead();
}

// Where this view's instance is now, when it is not the placement this view shows; null: it is.
function movedAway() {
  const now = current(mc.list);
  return mc.opened && now && now.view && now.view !== mc.opened.view ? now : null;
}
const said = (m) => (m.name === "local" ? `${m.label} (this Lighthouse)` : m.label);

// What a move would leave behind, in words; "" for nothing.
function unsaved() {
  const s = ed.s;
  if (!s) return "";
  if (s.saving) return "a save is under way";
  if (s.stale) return `${s.path} changed on disk under your edits`;
  if (s.state && s.state.dirty) return `${s.path} has unsaved edits`;
  return "";
}

/** The header's chip: the machine this view shows (said unreachable, or out of date, where it is), its menu a click
 * away. */
export function machineChip() {
  const shown = mc.opened && (mc.list || []).find((m) => m.name === mc.opened.name);
  if (!mc.opened) return null;
  const away = movedAway();
  const down = !away && shown && shown.state !== "reachable";
  const title = mc.moving ? `Moving Files to ${mc.moving}…`
    : away ? `This view is out of date: Files shows ${said(away)} now\nClick to reload Files`
    : `Files shows ${said(shown || mc.opened)}${down ? `, which can't be reached now: ${shown.why || "unreachable"}` : ""}\nClick to show another machine`;
  return edKeep("files-machine", "button", { type: "button",
    class: `ed-mach${down ? " down" : ""}${away ? " stale" : ""}${mc.moving ? " busy" : ""}`,
    title, "aria-label": title.replace("\n", ". "), "aria-haspopup": away ? null : "menu",
    "aria-expanded": mc.menu ? "true" : "false", disabled: !!mc.moving, "data-machine": mc.opened.name,
    "data-stale": away ? "1" : null, onclick: (ev) => machineMenu(ev.currentTarget) },
  strokeIcon(SCREEN, 14), el("span", { class: "nm", text: mc.moving ? `${mc.moving}…` : mc.opened.label }),
  strokeIcon(away ? ICONS.reload : ICONS.chevron, away ? 12 : 10));
}

async function machineMenu(button) {
  if (mc.menu) { menuClose(); return; }
  await machinesRead();                              // their states as they are now
  if (mc.menu) return;
  const away = movedAway();
  if (away) { reloadStale(away); return; }
  const box = el("div", { class: "ed-pk ed-mach-menu", role: "menu", "aria-label": "Show files of another machine" });
  const items = (mc.list || []).map((m) => {
    const off = !m.current && m.state !== "reachable";
    return el("button", { type: "button", role: "menuitemradio", class: `ed-mach-it${m.current ? " on" : ""}`, "aria-checked": m.current ? "true" : "false",
      disabled: off, title: off ? m.why || "unreachable" : said(m), "data-machine": m.name, onclick: () => pick(m) },
    strokeIcon(SCREEN, 14), el("span", { class: "nm", text: m.label }),
    el("span", { class: "at", text: m.name === "local" ? "this Lighthouse" : m.state === "reachable" ? "" : "unreachable" }));
  });
  box.append(el("div", { class: "ed-pk-hd", text: "Show the files of" }), ...items,
    el("div", { class: "ed-pk-hint", text: "Opens its home folder. Nothing is copied." }));
  if (mc.err) box.append(el("div", { class: "ed-pk-err", role: "alert", text: mc.err }));
  const outside = (ev) => { if (!box.contains(ev.target) && !button.contains(ev.target)) menuClose(); };
  const key = (ev) => {
    if (ev.key === "Escape") { ev.preventDefault(); menuClose(true); return; }
    if (ev.key !== "ArrowDown" && ev.key !== "ArrowUp") return;
    ev.preventDefault();
    const live = items.filter((b) => !b.disabled), at = live.indexOf(document.activeElement);
    const next = live[(at + (ev.key === "ArrowDown" ? 1 : live.length - 1)) % live.length];
    if (next) next.focus();
  };
  document.addEventListener("pointerdown", outside, true);
  box.addEventListener("keydown", key);
  window.addEventListener("resize", menuClose);
  mc.menu = { box, button, off: () => { document.removeEventListener("pointerdown", outside, true); window.removeEventListener("resize", menuClose); } };
  document.body.append(box);
  const b = button.getBoundingClientRect(), w = Math.min(280, window.innerWidth - 16);
  box.style.width = `${w}px`;
  box.style.left = `${Math.round(Math.max(8, Math.min(b.left, window.innerWidth - w - 8)))}px`;
  box.style.top = `${Math.round(b.bottom + 4)}px`;
  button.setAttribute("aria-expanded", "true");
  (items.find((i) => i.classList.contains("on")) || items[0])?.focus();
}

function menuClose(back = false) {
  const menu = mc.menu;
  if (!menu) return;
  mc.menu = null;
  menu.off();
  menu.box.remove();
  menu.button.setAttribute("aria-expanded", "false");
  if (back) menu.button.focus({ preventScroll: true });
}

// This view out of date (the instance shows `now`): reloaded, unless something here is unsaved -- which can't be saved
// any more, so it is left for the reader to copy first.
function reloadStale(now) {
  const why = unsaved();
  if (why) {
    edNote(`Files shows ${said(now)} now, so this view can't save: ${why}. Copy what you need, then reload Files.`, true);
    return;
  }
  location.reload();
}

// Machine `m` picked: this instance moved there, at its home folder, and the panel opened there again. Refused while
// something here is not saved; a move Lighthouse refuses -- this view out of date among them -- leaves everything as it was.
async function pick(m) {
  if (m.current || !mc.opened) { menuClose(true); return; }
  const why = unsaved();
  if (why) {
    menuClose(true);
    edNote(`Files still shows ${mc.opened.label}: ${why}. Save it (or reload it) first, so nothing is left behind.`, true);
    return;
  }
  menuClose();
  mc.moving = m.label;
  if (ed.host) ed.host.inert = true;                 // nothing typed while it moves: it would stay behind unsaved
  edHead();
  let got;
  try {
    got = await lighthouse.instances.move(m.name, { view: mc.opened.view });
  } catch (e) {
    mc.moving = "";
    if (ed.host) ed.host.inert = false;
    edHead();
    edNote(`Files still shows ${mc.opened.label}: ${(e && e.message) || e}`, true);
    void machinesRead();
    return;
  }
  const id = instanceId();
  try {
    localStorage.setItem(`${ROOT_KEY}:${id}`, (got && got.folder) || "/");
    localStorage.removeItem(`${FILE_KEY}:${id}`);
  } catch (e) { /* this page only: its folder is the instance's */ }
  location.reload();
}

// Back in front, or clicked into (another window may have moved it meanwhile): the machines read again.
document.addEventListener("visibilitychange", () => { if (!document.hidden) void machinesRead(); });
window.addEventListener("focus", () => void machinesRead());
