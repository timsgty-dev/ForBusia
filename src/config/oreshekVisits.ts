/**
 * Орешек drops by the home screen after some survey answers. Each scene
 * plays once, on the first visit of the home screen after that answer.
 */
export const oreshekVisits = {
  /** He runs across the snow, trips and leaves a little hole. */
  runDay: 18,
  /** He pretends to know how to open the locked «Начать». */
  prankDay: 19,
  prank: {
    psst: "Пс-с… Я знаю, как нажать на заблокированную кнопку «Начать»!",
    tapMe: "нажми на меня",
    howTo: "Надо тыкать в неё много-много раз! Давай, быстрее!",
    more: "Ещё! Ещё чуть-чуть!",
    joke: "Ха-ха-ха! Я пошутил! 😜",
    /** Taps on the locked button before he gives himself away. */
    taps: 8,
  },
};
