import { ImageManipulator, SaveFormat } from 'expo-image-manipulator';
import type { ImagePickerAsset } from 'expo-image-picker';
import { decode as decodePng } from 'fast-png';
import { toByteArray, fromByteArray } from 'base64-js';
import { rgbaToThumbHash } from 'thumbhash';

export default async function thumbhashFromAsset(asset: ImagePickerAsset): Promise<string | null> {
  // shrink so the longer side is 100 px
  const resize = asset.width >= asset.height ? { width: 100 } : { height: 100 };

  const rendered = await ImageManipulator.manipulate(asset.uri).resize(resize).renderAsync();
  const { base64 } = await rendered.saveAsync({ format: SaveFormat.PNG, base64: true });
  if (!base64) return null;

  const png = decodePng(toByteArray(base64));
  const { width, height, channels, data } = png;

  let rgba: Uint8Array;
  if (channels === 4) {
    rgba = new Uint8Array(data.buffer, data.byteOffset, data.byteLength);
  } else if (channels === 3) {
    rgba = new Uint8Array(width * height * 4);
    // 3 channel to 4 channel conversion
    for (let i = 0, j = 0; i < data.length; i += 3, j += 4) {
      rgba[j] = data[i];
      rgba[j + 1] = data[i + 1];
      rgba[j + 2] = data[i + 2];
      rgba[j + 3] = 255; 
    }
  } else {
    console.warn('PNG channel count not 3 or 4, channel #:', channels);
    return null;
  }
  
  return fromByteArray(rgbaToThumbHash(width, height, rgba));
}


/* 
- https://dev.to/angojay/from-heavy-to-lightweight-compressing-images-in-expo-for-better-performance-50fa
- https://github.com/image-js/fast-png
- https://developer.mozilla.org/en-US/docs/Web/API/Canvas_API/Tutorial/Pixel_manipulation_with_canvas
*/