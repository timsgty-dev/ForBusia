import { questPaper, safe } from "../config/questPaper";
import { readCase, writeCase } from "../storage/questCase";
import { readMarket, writeMarket } from "../storage/questMarket";
import {
  PAPER_KEY,
  readPaper,
  writePaper,
  type PaperItem,
  type PaperState,
} from "../storage/questPaper";
import { hasPhoto, isPhotoRef, readPhoto, storePhoto } from "./paperPhotos";

/*
 * The second copy of the newspaper: a text file with everything in it, photos
 * included, and the rest of the quest. The clipboard gets the same without the photos,
 * they are too big for it.
 */
const MARK = "kotik-paper";

type Copy = {
  kind: typeof MARK;
  paper: PaperState;
  photos: Record<string, string>;
  /** Everything else of the quest by its storage key; copies made earlier do not have it. */
  progress?: Record<string, unknown>;
};

const PREFIX = "kotik.quest.";
/** Settings of this phone, not progress. */
const NOT_PROGRESS = ["kotik.quest.music.off.v1", "kotik.quest.early.v1"];

const isProgress = (key: string) =>
  key.startsWith(PREFIX) && key !== PAPER_KEY && !NOT_PROGRESS.includes(key);

const progressKeys = () => Object.keys(window.localStorage).filter(isProgress);

const readProgress = () =>
  Object.fromEntries(progressKeys().map((key) => [key, window.localStorage.getItem(key) ?? ""]));

/** The same without the pictures. */
const wordsOf = (progress: Record<string, string>) =>
  Object.fromEntries(
    Object.entries(progress).map(([key, value]) => [
      key,
      value.replace(/data:image\/[^"]*/g, ""),
    ]),
  );

const articles = (paper: PaperState): PaperItem[] => [
  ...Object.values(paper.items).filter((item) => item !== undefined),
  ...paper.stories,
];

/** The same newspaper with every photo looked at again. */
function withPhotos(
  paper: PaperState,
  change: (photo: string) => string | undefined,
): PaperState {
  const fix = <T extends PaperItem>(item: T): T =>
    item.photo ? { ...item, photo: change(item.photo) } : item;
  return {
    ...paper,
    items: Object.fromEntries(
      Object.entries(paper.items).map(([id, item]) => [id, item && fix(item)]),
    ),
    stories: paper.stories.map(fix),
  };
}

const toText = (copy: Copy) => `${safe.fileHeader}\n\n${JSON.stringify(copy)}`;

function download(file: File) {
  const url = URL.createObjectURL(file);
  const link = document.createElement("a");
  link.href = url;
  link.download = file.name;
  link.click();
  window.setTimeout(() => URL.revokeObjectURL(url), 60_000);
}

/** One tap: the words go to the clipboard, everything goes to a file. */
export async function saveCopy(): Promise<{ saved: boolean; copied: boolean }> {
  const paper = readPaper();
  const progress = readProgress();
  const words = withPhotos(paper, (photo) => (isPhotoRef(photo) ? photo : undefined));
  const wordsCopy: Copy = { kind: MARK, paper: words, photos: {}, progress: wordsOf(progress) };
  // not awaited before the file: both need the tap that has just happened
  const copying = Promise.resolve()
    .then(() => navigator.clipboard.writeText(toText(wordsCopy)))
    .then(
      () => true,
      () => false,
    );

  const photos: Copy["photos"] = {};
  for (const { photo } of articles(paper)) {
    if (!photo || !isPhotoRef(photo)) continue;
    const picture = await readPhoto(photo);
    if (picture) photos[photo] = picture;
  }
  const day = new Date().toLocaleDateString("ru-RU").replaceAll(".", "-");
  const file = new File([toText({ kind: MARK, paper, photos, progress })], `${questPaper.name} ${day}.txt`, {
    type: "text/plain",
  });

  let saved = true;
  const isPhone = window.matchMedia("(pointer: coarse)").matches;
  if (isPhone && navigator.canShare?.({ files: [file] })) {
    try {
      await navigator.share({ files: [file] });
    } catch (error) {
      // she closed the menu herself; any other failure is worth a plain download
      if (error instanceof DOMException && error.name === "AbortError") saved = false;
      else download(file);
    }
  } else {
    download(file);
  }
  return { saved, copied: await copying };
}

const isRecord = (value: unknown): value is Record<string, unknown> =>
  typeof value === "object" && value !== null && !Array.isArray(value);

function parseCopy(text: string): Copy | null {
  try {
    const copy: unknown = JSON.parse(text.slice(text.indexOf("{"), text.lastIndexOf("}") + 1));
    if (!isRecord(copy) || copy.kind !== MARK) return null;
    const { paper, photos } = copy;
    if (!isRecord(paper) || !isRecord(photos)) return null;
    if (!isRecord(paper.items) || !Array.isArray(paper.stories) || !Array.isArray(paper.pages)) {
      return null;
    }
    return copy as Copy;
  } catch {
    return null;
  }
}

export type Restored = "ok" | "bad" | "full";

/** Puts the copy in place of the newspaper on this phone. */
export async function restoreCopy(text: string): Promise<Restored> {
  const copy = parseCopy(text);
  return copy ? putPaper(copy) : "bad";
}

/** The phone has lost everything: the whole quest becomes as it was in the copy. */
export async function restoreQuest(text: string): Promise<Restored> {
  const copy = parseCopy(text);
  if (!copy) return "bad";
  const keys = () => [...progressKeys(), PAPER_KEY];
  const before = keys().map((key) => [key, window.localStorage.getItem(key)] as const);
  const clear = () => keys().forEach((key) => window.localStorage.removeItem(key));
  const put = async (): Promise<Restored> => {
    clear();
    for (const [key, value] of Object.entries(copy.progress ?? {})) {
      if (isProgress(key) && typeof value === "string") window.localStorage.setItem(key, value);
    }
    // the newspaper comes after chapter 1: an old copy knows nothing else about it
    const isKept =
      writeCase({ ...readCase(), opened: true, step: "done" }) &&
      writeMarket({ ...readMarket(), told: true, compared: true, decoded: true });
    return isKept ? putPaper(copy) : "full";
  };
  const result = await put().catch((): Restored => "full");
  if (result !== "ok") {
    clear();
    for (const [key, value] of before) {
      if (value !== null) window.localStorage.setItem(key, value);
    }
  }
  return result;
}

async function putPaper(copy: Copy): Promise<Restored> {
  try {
    for (const [ref, picture] of Object.entries(copy.photos)) {
      if (isPhotoRef(ref) && picture.startsWith("data:image/")) await storePhoto(ref, picture);
    }
    // pasted words still find their photos if those are on this phone
    const here = new Set<string>();
    for (const { photo } of articles(copy.paper)) {
      if (photo && (!isPhotoRef(photo) || (await hasPhoto(photo)))) here.add(photo);
    }
    const paper = withPhotos(copy.paper, (photo) => (here.has(photo) ? photo : undefined));
    // an old copy does not bring the film back
    const filmSeen = readPaper().filmSeen || Boolean(paper.filmSeen);
    return writePaper({ ...paper, filmSeen }) ? "ok" : "full";
  } catch {
    return "full";
  }
}
