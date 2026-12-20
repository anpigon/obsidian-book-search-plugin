const fs = require('fs');
const path = require('path');

function compareSemver(a, b) {
  const partsA = a.split('.');
  const partsB = b.split('.');
  for (let i = 0; i < 3; i++) {
    const numA = parseInt(partsA[i], 10) || 0;
    const numB = parseInt(partsB[i], 10) || 0;
    if (numA !== numB) {
      return numA - numB;
    }
  }
  return 0;
}

function readVersion(contents) {
  const json = JSON.parse(contents);
  const keys = Object.keys(json);
  if (keys.length === 0) {
    return '0.0.0';
  }
  return keys.reduce((highest, key) => (compareSemver(key, highest) > 0 ? key : highest));
}

function writeVersion(contents, version) {
  const newline = contents.includes('\r\n') ? '\r\n' : '\n';
  const json = JSON.parse(contents);
  const manifest = JSON.parse(
    fs.readFileSync(path.join(process.cwd(), 'manifest.json'), 'utf8')
  );
  json[version] = manifest.minAppVersion;
  return JSON.stringify(json, null, '\t').replaceAll('\n', newline) + newline;
}

module.exports = { readVersion, writeVersion };
