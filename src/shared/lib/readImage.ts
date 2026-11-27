const maximumBytes = 5 * 1024 * 1024;

/** Checks a chosen picture and returns it as base64, ready to upload. */
export async function readImage(file: File): Promise<string> {
  if (!/^image\/(jpeg|png|gif)$/.test(file.type))
    throw new Error('Choose a JPG, PNG or GIF image.');
  if (file.size > maximumBytes) throw new Error('The image is larger than 5 MB.');
  const bytes = new Uint8Array(await file.arrayBuffer());
  let binary = '';
  // In chunks, because a call cannot take millions of arguments.
  for (let at = 0; at < bytes.length; at += 0x8000) {
    binary += String.fromCharCode(...bytes.subarray(at, at + 0x8000));
  }
  return window.btoa(binary);
}
