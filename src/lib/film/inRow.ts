import { createContext } from "react";

/**
 * For the author's menu: the films go one after another. A film inside does not wait for
 * its buttons: it presses the one in the middle itself and ends by itself.
 */
export const FilmsInRow = createContext(false);
