// Compare the actual preview event handlers against CSS emitted by the PHP theme.
const assert = require('node:assert/strict');
const {execFileSync} = require('node:child_process');
const fs = require('node:fs');
const vm = require('node:vm');
const fixture = JSON.parse(execFileSync('php', [__dirname + '/customizer.php']));
const source = fs.readFileSync(__dirname + '/../daymark/assets/js/customizer-preview.js', 'utf8');

function customizer(data) {
  const callbacks = {}, values = {}, css = {}, classes = new Set(['single']);
  classes.remove = name => classes.delete(name);
  const warnings = {};
  function api(key, register) {
    const setting = {
      get: () => values[key],
      notifications: {
        remove() { delete warnings[key]; },
        add(note) { warnings[key] = note.type; }
      },
      set(value) { values[key] = value; callbacks[key]?.(value); },
      bind(handler) { callbacks[key] = handler; }
    };
    register?.(setting);
    return setting;
  }
  api.bind = (name, handler) => { if (name === 'ready') handler(); };
  api.Notification = class { constructor(code, options) { this.type = options.type; } };
  api.section = () => {};
  const document = {
    documentElement: {style: {setProperty(key, value) { css[key] = value; }}},
    body: {classList: classes}
  };
  vm.runInNewContext(source, {document, wp: {customize: api}, window: {daymarkDesign: data}});
  return {api, css, classes, warnings};
}
const controls = customizer(fixture.controls);
for (const [name, settings] of Object.entries(fixture.defaults)) {
  controls.api('dm_look').set(name);
  for (const key of ['accent', 'secondary', 'paper', 'radius', 'font_pair', 'ink', 'link', 'weight', 'scale']) {
    assert.equal(controls.api('dm_' + key).get(), settings[key], name + ' default ' + key);
  }
}
controls.api('dm_paper').set('#ffffff');
controls.api('dm_ink').set('#fff');
controls.api('dm_link').set('#eeeeee');
assert.deepEqual(controls.warnings, {dm_ink:'warning', dm_link:'warning'});
controls.api('dm_ink').set('#000');
controls.api('dm_accent').set('#000000');
controls.api('dm_link').set('');
assert.deepEqual(controls.warnings, {});
const preview = customizer(fixture.preview);
for (const [settings, stylesheet] of fixture.cases) {
  for (const [key, value] of Object.entries(settings)) preview.api('dm_' + key).set(value);
  const expected = Object.fromEntries([...stylesheet.matchAll(/(--[\w-]+):([^;]+);/g)].map(([,key,value]) => [key,value]));
  assert.deepEqual(preview.css, expected, settings.look + ' / ' + settings.font_pair);
  assert.deepEqual([...preview.classes], ['single', 'dm-preset-' + settings.look]);
}
console.log(Object.keys(fixture.defaults).length, 'preset resets,', fixture.cases.length, 'preview CSS comparisons and cache scope passed.');
