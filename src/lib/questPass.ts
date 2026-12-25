import type { SupabaseClient } from "@supabase/supabase-js";
import { passEmail } from "../config/questPass";
import { readCase } from "../storage/questCase";
import { hasPhoto, readPhoto, storePhoto } from "./paperPhotos";

/*
 * Her progress in the cloud (supabase/quest-pass.sql). Everything still lives on the
 * device; a copy goes to the cloud after every change, and another device takes it from
 * there. Works only on the site: the author's jumps must never get into her progress.
 */
const url = import.meta.env.VITE_SUPABASE_URL;
const key = import.meta.env.VITE_SUPABASE_PUBLISHABLE_KEY;
export const isPassReady = import.meta.env.PROD && Boolean(url && key);

const OURS = "kotik.pass.";
/** main.tsx looks at it too. */
const ON_KEY = `${OURS}on.v1`;
const BASE_KEY = `${OURS}base.v1`;
const TICK_MS = 5_000;
const RETRY_MS = 60_000;

export type PassState =
  | { kind: "off" | "checking" | "full" | "lost" }
  /** why: there is a connection, but the cloud has refused; the words are for the author. */
  | { kind: "offline"; why?: string }
  | { kind: "saved"; at?: string }
  /** isNew: the phrase has just been said on a device where something was begun already. */
  | { kind: "choice"; at: string; isNew: boolean };

/** The cloud save this device agrees with, and the fingerprint of the progress in it. */
type Base = { id: number; mark: string };
type Head = Base & { created_at: string };
type Raw = Record<string, string>;
type Snapshot = { raw: Raw; data: Raw; mark: string; pictures: Map<string, string> };

/* ---------- state for the screens ---------- */

let state: PassState = { kind: "off" };
const listeners = new Set<() => void>();
export const getPass = () => state;
export function subscribePass(listener: () => void) {
  listeners.add(listener);
  return () => void listeners.delete(listener);
}
function setState(next: PassState) {
  state = next;
  listeners.forEach((listener) => listener());
}

/* ---------- progress on this device ---------- */

/** Settings of the device and of the author are not progress. */
const isSaved = (name: string) =>
  name.startsWith("kotik.") &&
  !/^kotik\.(pass|author|reloaded)\.|\.(music\.off|early)\.v1$/.test(name);

/** The rest (compliments seen and the like) goes along, but is not worth a question. */
// the notebook is written on every visit of the tasks, so it alone is no reason to ask
const isImportant = (name: string) =>
  (name.startsWith("kotik.quest.") && !name.startsWith("kotik.quest.notebook.")) ||
  name.startsWith("kotik.survey.answers.");

const readRaw = (): Raw =>
  Object.fromEntries(
    Object.keys(window.localStorage)
      .filter(isSaved)
      .sort()
      .map((name) => [name, window.localStorage.getItem(name) ?? ""]),
  );

const isSame = (a: Raw, b: Raw) => {
  const names = Object.keys(a);
  return names.length === Object.keys(b).length && names.every((name) => a[name] === b[name]);
};

async function sha256(text: string): Promise<string> {
  const bytes = await crypto.subtle.digest("SHA-256", new TextEncoder().encode(text));
  return [...new Uint8Array(bytes)].map((byte) => byte.toString(16).padStart(2, "0")).join("");
}

const names = new Map<string, string>();
async function nameOf(picture: string): Promise<string> {
  const name = names.get(picture) ?? `pic:${await sha256(picture)}`;
  names.set(picture, name);
  return name;
}

/** Photos are taken out of the texts, so that each one is sent only once. */
async function takeSnapshot(): Promise<Snapshot> {
  const raw = readRaw();
  const pictures = new Map<string, string>();
  const data: Raw = {};
  for (const [name, value] of Object.entries(raw)) {
    for (const [picture] of value.matchAll(/data:image\/[^"\\]+/g)) {
      pictures.set(await nameOf(picture), picture);
    }
    data[name] = value.replace(/data:image\/[^"\\]+/g, (picture) => names.get(picture) ?? "");
  }
  const important = Object.entries(data).filter(([name]) => isImportant(name));
  return { raw, data, mark: await sha256(JSON.stringify(important)), pictures };
}

const photoRefs = (data: Raw) => [
  ...new Set(Object.values(data).flatMap((value) => value.match(/idb:[a-z0-9]+-[a-z0-9]+/g) ?? [])),
];
const pictureNames = (data: Raw) => [
  ...new Set(Object.values(data).flatMap((value) => value.match(/pic:[0-9a-f]{64}/g) ?? [])),
];

function readBase(): Base | null {
  try {
    return JSON.parse(window.localStorage.getItem(BASE_KEY) ?? "null") as Base | null;
  } catch {
    return null;
  }
}
const writeBase = ({ id, mark }: Base) =>
  window.localStorage.setItem(BASE_KEY, JSON.stringify({ id, mark }));

/* ---------- cloud ---------- */

let client: Promise<SupabaseClient> | null = null;

/** Apart from the client of the survey: its answers are sent without signing in. */
function getClient(): Promise<SupabaseClient> {
  client ??= import("@supabase/supabase-js").then((m) =>
    m.createClient(url, key, { auth: { storageKey: `${OURS}auth.v1`, detectSessionInUrl: false } }),
  );
  client.catch(() => (client = null));
  return client;
}

let sent: Set<string> | null = null;

async function sendPhotos(supabase: SupabaseClient, here: Snapshot) {
  if (!sent) {
    const { data, error } = await supabase.from("quest_photos").select("id");
    if (error) throw error;
    sent = new Set(data.map(({ id }) => id as string));
  }
  const send = async (id: string, picture: string | undefined) => {
    if (!picture) return;
    const { error } = await supabase
      .from("quest_photos")
      .upsert({ id, picture }, { onConflict: "user_id,id", ignoreDuplicates: true });
    if (error) throw error;
    sent?.add(id);
  };
  for (const [id, picture] of here.pictures) if (!sent.has(id)) await send(id, picture);
  for (const id of photoRefs(here.data)) {
    if (!sent.has(id)) await send(id, await readPhoto(id).catch(() => undefined));
  }
}

/** Null when another device has saved something newer meanwhile. */
async function push(
  supabase: SupabaseClient,
  here: Snapshot,
  base: number | null,
  aside = false,
): Promise<number | null> {
  // photos go first: a save in the cloud never points at a photo that is not there
  await sendPhotos(supabase, here);
  const { data, error } = await supabase.rpc("quest_save", {
    p_base: base,
    p_mark: here.mark,
    p_data: here.data,
    p_aside: aside,
  });
  if (error) throw error;
  if (data !== null && !aside) writeBase({ id: data as number, mark: here.mark });
  return data as number | null;
}

class NoRoom extends Error {}

/** False when she has done something here while the copy was on its way. */
async function pull(supabase: SupabaseClient, head: Head, here: Snapshot): Promise<boolean> {
  const { data: row, error } = await supabase
    .from("quest_saves")
    .select("data")
    .eq("id", head.id)
    .single();
  if (error) throw error;
  const data = row.data as Raw;

  const wanted = pictureNames(data);
  for (const ref of photoRefs(data)) {
    if (!(await hasPhoto(ref).catch(() => false))) wanted.push(ref);
  }
  const pictures = new Map<string, string>();
  for (let i = 0; i < wanted.length; i += 8) {
    const { data: rows, error: failed } = await supabase
      .from("quest_photos")
      .select("id, picture")
      .in("id", wanted.slice(i, i + 8));
    if (failed) throw failed;
    for (const { id, picture } of rows) {
      if (!(id as string).startsWith("idb:")) pictures.set(id, picture);
      else await storePhoto(id, picture).catch(() => Promise.reject(new NoRoom()));
    }
  }

  // nothing below waits: the app cannot write in between
  if (!isSame(readRaw(), here.raw)) return false;
  const clear = () => Object.keys(readRaw()).forEach((name) => window.localStorage.removeItem(name));
  const put = (values: Raw) =>
    Object.entries(values).forEach(([name, value]) => window.localStorage.setItem(name, value));
  try {
    clear();
    put(
      Object.fromEntries(
        Object.entries(data)
          .filter(([name]) => isSaved(name))
          .map(([name, value]) => [
            name,
            value.replace(/pic:[0-9a-f]{64}/g, (id) => pictures.get(id) ?? ""),
          ]),
      ),
    );
    writeBase(head);
  } catch {
    clear();
    put(here.raw);
    throw new NoRoom();
  }
  // a reload also clears what the screens remember in memory
  if (window.location.hash.startsWith("#/quest/intro")) window.location.hash = "#/quest";
  window.location.reload();
  return true;
}

/* ---------- keeping both the same ---------- */

/** Undefined when it is only the connection. */
function whyNot(error: unknown): string | undefined {
  const { code, message = "" } = (error ?? {}) as { code?: string | number; message?: string };
  if (!navigator.onLine || /failed to fetch|load failed|networkerror|importing a module/i.test(message)) return;
  return [code, message].filter(Boolean).join(" ").slice(0, 160) || String(error);
}

type Choice = "here" | "cloud";

let running: Promise<void> | null = null;
/** What the progress was when it was last compared with the cloud. */
let compared: Raw | null = null;
let lastTry = 0;

async function compare(choice?: Choice) {
  const supabase = await getClient();
  const { data: auth, error: authError } = await supabase.auth.getSession();
  if (!auth.session) {
    setState({ kind: authError?.name === "AuthRetryableFetchError" ? "offline" : "lost" });
    return;
  }

  // a second round when another device or tab was faster
  for (let round = 0; round < 3; round += 1) {
    const here = await takeSnapshot();
    const { data, error } = await supabase
      .from("quest_saves")
      .select("id, mark, created_at")
      .eq("aside", false)
      .order("id", { ascending: false })
      .limit(1)
      .maybeSingle();
    if (error) throw error;
    const head = data as Head | null;
    const base = readBase();
    // before the end of the prologue there is nothing here worth keeping
    const isEmpty = !readCase().opened;
    const done = (at?: string) => {
      compared = here.raw;
      setState({ kind: "saved", at });
    };

    if (!head && isEmpty) return done();
    if (head && head.mark === here.mark) {
      writeBase(head);
      return done(head.created_at);
    }
    if (head && (isEmpty || base?.mark === here.mark || choice === "cloud")) {
      if (choice === "cloud") await push(supabase, here, null, true);
      if (await pull(supabase, head, here)) return;
      continue;
    }
    if (!head || base?.id === head.id || choice === "here") {
      if ((await push(supabase, here, head?.id ?? null)) !== null) {
        return done(new Date().toISOString());
      }
      continue;
    }
    compared = here.raw;
    setState({ kind: "choice", at: head.created_at, isNew: !base });
    return;
  }
  setState({ kind: "offline" });
}

function sync(choice?: Choice): Promise<void> {
  if (running) return choice ? running.then(() => sync(choice)) : running;
  lastTry = Date.now();
  if (state.kind !== "saved") setState({ kind: "checking" });
  running = compare(choice)
    .catch((error: unknown) =>
      setState(error instanceof NoRoom ? { kind: "full" } : { kind: "offline", why: whyNot(error) }),
    )
    .finally(() => (running = null));
  return running;
}

/** She has said which progress goes on; the other one stays in the cloud. */
export const choosePass = (choice: Choice) => sync(choice);

let started = false;

export function startPass() {
  if (started || !isPassReady) return;
  started = true;
  let before = readRaw();
  void sync();

  const isWaiting = () => state.kind === "choice" || state.kind === "lost" || state.kind === "full";
  window.setInterval(() => {
    if (document.hidden || isWaiting()) return;
    const now = readRaw();
    // while she is typing it waits for a pause
    const isQuiet = isSame(now, before);
    before = now;
    if (state.kind === "offline") {
      if (Date.now() - lastTry > RETRY_MS) void sync();
    } else if (isQuiet && compared && !isSame(now, compared)) void sync();
  }, TICK_MS);

  document.addEventListener("visibilitychange", () => {
    if (isWaiting()) return;
    if (document.hidden) {
      if (compared && !isSame(readRaw(), compared)) void sync();
    } else if (Date.now() - lastTry > RETRY_MS) void sync();
  });
  window.addEventListener("online", () => {
    if (state.kind === "offline") void sync();
  });
}

export type SignIn = "ok" | "wrong" | "often" | "noNet";

export async function signInWithPhrase(phrase: string): Promise<SignIn> {
  const password = phrase.trim().toLowerCase().replace(/ё/g, "е").replace(/\s+/g, " ");
  try {
    const supabase = await getClient();
    const { error } = await supabase.auth.signInWithPassword({ email: passEmail, password });
    if (error) return error.status === 400 ? "wrong" : error.status === 429 ? "often" : "noNet";
    window.localStorage.setItem(ON_KEY, "1");
  } catch {
    return "noNet";
  }
  // ask the browser not to clear everything when the device runs low
  void navigator.storage?.persist?.();
  if (started) void sync();
  else startPass();
  return "ok";
}
