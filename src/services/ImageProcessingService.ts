import {
  AlphaType,
  ColorType,
  ImageFormat,
  Skia,
  type SkImage,
} from '@shopify/react-native-skia';
import { packBitmap } from '../utils/bitmap';
import { computeLabelLayout } from '../utils/labelLayout';
import { applyThreshold, floydSteinbergDither, toGrayscale } from '../utils/pixelOps';
import { LABEL_SIZE_DIMENSIONS } from '../types/Settings';
import type { ProcessedImage, ProcessingOptions, RotationDegrees } from '../types/Image';

/** react-native-image-picker, image-crop-picker and the gallery photo picker
 * each hand back URIs in a different shape (content://, file://, or a bare
 * path). Skia's URI loader needs an explicit scheme. */
function normalizeUri(uri: string): string {
  return /^[a-zA-Z][a-zA-Z0-9+.-]*:/.test(uri) ? uri : `file://${uri}`;
}

async function loadImage(uri: string): Promise<SkImage> {
  const data = await Skia.Data.fromURI(normalizeUri(uri));
  const image = Skia.Image.MakeImageFromEncoded(data);
  if (!image) {
    throw new Error('Unable to decode the selected image.');
  }
  return image;
}

function rotateImage(image: SkImage, rotation: RotationDegrees): SkImage {
  if (rotation === 0) {
    return image;
  }

  const swapDimensions = rotation === 90 || rotation === 270;
  const width = swapDimensions ? image.height() : image.width();
  const height = swapDimensions ? image.width() : image.height();

  const surface = Skia.Surface.MakeOffscreen(width, height);
  if (!surface) {
    throw new Error('Unable to allocate a rotation surface.');
  }
  const canvas = surface.getCanvas();
  canvas.save();
  canvas.translate(width / 2, height / 2);
  canvas.rotate(rotation, 0, 0);
  canvas.drawImage(image, -image.width() / 2, -image.height() / 2);
  canvas.restore();
  return surface.makeImageSnapshot();
}

/** Fits the image into a fixed label-sized canvas (contain, centered within
 * the margin-reduced drawable area, white background). Geometry is computed
 * by the dependency-free computeLabelLayout() so it stays unit-testable. */
function fitToLabel(
  image: SkImage,
  options: ProcessingOptions,
): SkImage {
  const { widthInches, heightInches } = LABEL_SIZE_DIMENSIONS[options.labelSize];
  const layout = computeLabelLayout({
    labelWidthInches: widthInches,
    labelHeightInches: heightInches,
    dpi: options.dpi,
    margins: options.margins,
    scaling: options.scaling,
    sourceWidth: image.width(),
    sourceHeight: image.height(),
  });

  const surface = Skia.Surface.MakeOffscreen(layout.canvasWidth, layout.canvasHeight);
  if (!surface) {
    throw new Error('Unable to allocate a label surface.');
  }
  const canvas = surface.getCanvas();
  canvas.clear(Skia.Color('white'));
  canvas.drawImageRect(
    image,
    Skia.XYWHRect(0, 0, image.width(), image.height()),
    Skia.XYWHRect(layout.drawX, layout.drawY, layout.drawWidth, layout.drawHeight),
    Skia.Paint(),
  );
  return surface.makeImageSnapshot();
}

function readRgbaPixels(image: SkImage): Uint8Array {
  const pixels = image.readPixels(0, 0, {
    width: image.width(),
    height: image.height(),
    colorType: ColorType.RGBA_8888,
    alphaType: AlphaType.Unpremul,
  });
  if (!(pixels instanceof Uint8Array)) {
    throw new Error('Unable to read image pixels.');
  }
  return pixels;
}

function pixelsToImage(
  pixels: Uint8Array,
  width: number,
  height: number,
): SkImage {
  const data = Skia.Data.fromBytes(pixels);
  const image = Skia.Image.MakeImage(
    {
      width,
      height,
      colorType: ColorType.RGBA_8888,
      alphaType: AlphaType.Unpremul,
    },
    data,
    width * 4,
  );
  if (!image) {
    throw new Error('Unable to rebuild the processed image.');
  }
  return image;
}

export async function processImage(
  uri: string,
  options: ProcessingOptions,
): Promise<ProcessedImage> {
  const source = await loadImage(uri);
  const rotated = rotateImage(source, options.rotation);
  const fitted = fitToLabel(rotated, options);

  const pixels = readRgbaPixels(fitted);
  toGrayscale(pixels);

  if (options.mode === 'floyd-steinberg') {
    floydSteinbergDither(pixels, fitted.width(), fitted.height());
  } else {
    applyThreshold(pixels, options.threshold);
  }

  const bitmap = packBitmap(pixels, fitted.width(), fitted.height());

  const result = pixelsToImage(pixels, fitted.width(), fitted.height());
  const base64 = result.encodeToBase64(ImageFormat.PNG, 100);

  return {
    uri: `data:image/png;base64,${base64}`,
    width: fitted.width(),
    height: fitted.height(),
    bitmap,
  };
}
