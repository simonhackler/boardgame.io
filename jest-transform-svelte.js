const svelte = require('svelte/compiler');

const styleRegex = /<style[^>]*>[\S\s]*?<\/style>/g;

const process =
  (options = {}) =>
  (source, filename) => {
    const { debug, compilerOptions, noStyles } = options;

    // Strip <style> tags to avoid stylesheet toolchain issues in Jest.
    const normalized =
      noStyles !== false ? source.replace(styleRegex, '') : source;

    const compiled = svelte.compile(normalized, {
      filename,
      css: false,
      accessors: true,
      dev: true,
      format: 'cjs',
      ...compilerOptions,
    });

    // Match the behavior of jest-transform-svelte for default import interop.
    const esInterop =
      'Object.defineProperty(exports, "__esModule", { value: true });';

    const code = compiled.js.code + esInterop;

    if (debug) {
      console.log(code);
    }

    return {
      code,
      map: compiled.js.map,
    };
  };

exports.createTransformer = (options) => {
  return {
    process: process(options),
  };
};
