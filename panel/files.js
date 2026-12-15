// The Files app's panel: lighthouse-fileedit's (served by its backend from the installed library, /api/fileedit/), its text
// files edited plain (plain.js's part, given to edAdd) -- no live document, no mode, no conflict zone -- and, first in
// its header, the machine it shows (machine.js: a menu of the others, where Lighthouse offers it; the placement it shows
// said on each of its requests). Its one entry (index.html): the rest imported.
import { edAdd } from "/api/fileedit/editor.js";
import { edPlain } from "/api/fileedit/plain.js";
import { edStart } from "/api/fileedit/start.js";
import { machineChip, machinesConnect, machinesRead } from "./machine.js";

machinesConnect();
edAdd({ plain: edPlain, lead: machineChip });
edStart().then(machinesRead, () => {});
