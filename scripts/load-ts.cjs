// 점검·테스트 스크립트용: 앱의 TypeScript 소스를 node에서 그대로 불러온다.
// react-native 같은 외부 모듈은 데이터·진도 규칙을 읽는 데 필요 없어서 빈 객체로 대신한다.
const fs = require('fs');
const path = require('path');
const Module = require('module');

const ROOT = path.resolve(__dirname, '..');
const ts = require(path.join(ROOT, 'node_modules', 'typescript'));

const orig = Module._load;
Module._load = function (req) {
  if (!req.startsWith('.') && !path.isAbsolute(req) && !req.startsWith('node:') && !['fs', 'path', 'module', 'assert'].includes(req)) {
    return new Proxy({}, { get: () => () => ({}) });
  }
  return orig.apply(this, arguments);
};
require.extensions['.ts'] = (m, f) =>
  m._compile(
    ts.transpileModule(fs.readFileSync(f, 'utf8'), { compilerOptions: { module: 'commonjs', target: 'es2020', esModuleInterop: true } }).outputText,
    f,
  );
// 음성 manifest가 require하는 mp3는 경로만 있으면 된다
require.extensions['.mp3'] = (m, f) => {
  m.exports = f;
};

module.exports = (rel) => require(path.join(ROOT, rel));
