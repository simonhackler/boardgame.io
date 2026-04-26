const svelte = require('svelte/compiler');
const crypto = require('crypto');
const { transformSync } = require('esbuild');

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
      dev: false,
      ...compilerOptions,
    });

    const transformed = transformSync(compiled.js.code, {
      format: 'cjs',
      loader: 'js',
      sourcemap: true,
      sourcefile: filename,
      target: 'es2020',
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
    getCacheKey(sourceText, sourcePath, transformOptions) {
      return crypto
        .createHash('sha256')
        .update(sourceText)
        .update(sourcePath)
        .update(JSON.stringify(options))
        .update(JSON.stringify(transformOptions?.configString ?? ''))
        .update('svelte-dev-false-esbuild-cjs-v1')
        .digest('hex');
    },
    process: process(options),
  };
};
