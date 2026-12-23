import { scenes, webp, smallPng } from './scenes.js';

/** Make the pictures of a scene. Gives { files: [[name, base64]], data }. */
window.make = async (name, ...args) => {
  const { pictures, data = null, png = null } = await scenes[name](...args);
  const files = [];
  if (png) {
    for (const [id, picture] of pictures) for (const size of png[id]) files.push([size === 180 ? 'apple-touch-icon.png' : `${id}-${size}.png`, await smallPng(picture, size, id === 'icon')]);
    return { files };
  }
  for (const [id, picture, quality] of pictures) files.push([id, await webp(picture, quality)]);
  return { files, data };
};
window.ready = true;
