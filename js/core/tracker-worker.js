// The body tracker in a worker: the page draws the game while the tracker looks at a picture.
// This is a classic worker, because the tracker loads its program with importScripts().
// The page sends {base} one time, and then {image, at} for each picture (see body.js).

let tracker = null;

onmessage = async ({ data }) => {
  try {
    if (data.base) {
      const { createTracker } = await import('./tracker.js');
      tracker = await createTracker(data.base);
      postMessage({ ready: true });
      return;
    }
    postMessage({ poses: await tracker.look(data.image, data.at) });
  } catch (e) {
    postMessage({ error: String(e?.message || e) });
  } finally {
    data.image?.close();
  }
};
