const { transformSync } = require('@babel/core');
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
      css: 'external',
      accessors: true,
      compatibility: {
        componentApi: 4,
      },
      dev: true,
      ...compilerOptions,
    });

    const transformed = transformSync(compiled.js.code, {
      babelrc: false,
      configFile: false,
      filename,
      plugins: ['@babel/plugin-transform-modules-commonjs'],
      sourceMaps: true,
    });

    const code = transformed?.code ?? compiled.js.code;

    if (debug) {
      console.log(code);
    }

    return {
      code,
      map: transformed?.map ?? compiled.js.map,
    };
  };

exports.createTransformer = (options) => {
  return {
    process: process(options),
  };
};
