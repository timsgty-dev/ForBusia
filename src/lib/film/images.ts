type Url = string | null | undefined;

/** Pictures ready to be drawn, in the same order; null where there is none. */
export const loadImages = (urls: readonly (Url | Promise<Url>)[]) =>
  Promise.all(
    urls.map(async (from) => {
      try {
        const url = await from;
        if (!url) return null;
        const image = new Image();
        image.src = url;
        await image.decode();
        return image;
      } catch {
        return null;
      }
    }),
  );
