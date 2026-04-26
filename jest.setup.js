const { TextDecoder, TextEncoder } = require('util');
const { Blob } = require('buffer');
const {
  ReadableStream,
  TransformStream,
  WritableStream,
} = require('stream/web');

if (typeof global.TextEncoder === 'undefined') {
  global.TextEncoder = TextEncoder;
}

if (typeof global.TextDecoder === 'undefined') {
  global.TextDecoder = TextDecoder;
}

if (typeof global.Blob === 'undefined') {
  global.Blob = Blob;
}

if (typeof global.Response === 'undefined') {
  global.Response = class Response {};
}

if (typeof global.ReadableStream === 'undefined') {
  global.ReadableStream = ReadableStream;
}

if (typeof global.TransformStream === 'undefined') {
  global.TransformStream = TransformStream;
}

if (typeof global.WritableStream === 'undefined') {
  global.WritableStream = WritableStream;
}

global.__BGIO_DISABLE_DEBUG_TRANSITIONS__ = true;

if (typeof global.Element !== 'undefined') {
  const elementPrototype = global.Element.prototype;

  if (typeof elementPrototype.animate === 'undefined') {
    elementPrototype.animate = function animate() {
      return {
        cancel() {},
        commitStyles() {},
        finish() {},
        finished: Promise.resolve(),
        onfinish: null,
        play() {},
      };
    };
  }
}

if (typeof global.window !== 'undefined') {
  global.window.__BGIO_DISABLE_DEBUG_TRANSITIONS__ = true;

  if (typeof global.window.requestAnimationFrame === 'undefined') {
    global.window.requestAnimationFrame = (callback) =>
      global.window.setTimeout(() => callback(Date.now()), 16);
  }

  if (typeof global.window.cancelAnimationFrame === 'undefined') {
    global.window.cancelAnimationFrame = (handle) => {
      global.window.clearTimeout(handle);
    };
  }

  if (typeof global.requestAnimationFrame === 'undefined') {
    global.requestAnimationFrame = global.window.requestAnimationFrame;
  }

  if (typeof global.cancelAnimationFrame === 'undefined') {
    global.cancelAnimationFrame = global.window.cancelAnimationFrame;
  }
}
