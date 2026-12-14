import soundsUrl from "../../assets/quest/theme/editor-sounds.aac";
import voice1 from "../../assets/quest/voice/editor1.mp3";
import voice2 from "../../assets/quest/voice/editor2.mp3";
import voice3 from "../../assets/quest/voice/editor3.mp3";
import voice4 from "../../assets/quest/voice/editor4.mp3";
import voice5 from "../../assets/quest/voice/editor5.mp3";
import voice6 from "../../assets/quest/voice/editor6.mp3";
import { recording } from "../film/recording";
import { prepareLines } from "../film/voice";

/*
 * Wind, paper, the clock, the presses and the pen: everything that is heard in
 * the film besides his theme. It is one recording as long as the film; it was
 * made by makeSounds.ts, shot by shot. Next to his theme: the things are heard,
 * the hits do not crackle.
 */
export const editorSounds = recording(soundsUrl, 1.35);

/**
 * One file for every line of `editing.lines`. Three of them were recorded duller
 * and with more bass than the others; after a new recording this is set anew.
 */
export const prepareEditorVoice = () =>
  prepareLines([voice1, voice2, voice3, voice4, voice5, voice6], {
    3: { bass: -3, body: -3, speech: 3, air: 2, volume: 0.95 },
    // almost no music around it: the bass alone pressed on the ears
    4: { bass: -4, body: -4, speech: 4, air: 6, volume: 0.82 },
    5: { bass: -1, body: -2, speech: 3, air: 1, volume: 0.95 },
  });
