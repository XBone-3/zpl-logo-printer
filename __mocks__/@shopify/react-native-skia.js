const AlphaType = { Unknown: 0, Opaque: 1, Premul: 2, Unpremul: 3 };
const ColorType = { RGBA_8888: 4 };
const ImageFormat = { JPEG: 3, PNG: 4, WEBP: 6 };

const Skia = {
  Data: {
    fromURI: jest.fn(),
    fromBytes: jest.fn(),
  },
  Image: {
    MakeImageFromEncoded: jest.fn(),
    MakeImage: jest.fn(),
  },
  Surface: {
    MakeOffscreen: jest.fn(),
  },
  Color: jest.fn(),
  Paint: jest.fn(),
  XYWHRect: jest.fn(),
};

module.exports = { AlphaType, ColorType, ImageFormat, Skia };
