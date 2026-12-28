import assert from 'node:assert/strict';
import { test } from 'node:test';
import { parseMarksCsv } from '../src/utils/marksCsv.js';

test('marks are matched by register number and blank cells are left out', () => {
  const csv = '\uFEFF"Roll","Register number","Name","Internal","Model","Unit","Semester"\r\n' +
    '1,="2113181000001","Kumar, R",45,,40,88\r\n2,26bca002,Divya,abc,70,,\r\n\r\n';
  assert.deepEqual(parseMarksCsv(csv), [
    { reg: '2113181000001', marks: { in: '45', un: '40', sem: '88' } },
    { reg: '26BCA002', marks: { in: 'abc', mo: '70' } },
  ]);
});

test('only the columns present are read', () => {
  assert.deepEqual(parseMarksCsv('register number,MODEL\n26BCA001, 60 '), [{ reg: '26BCA001', marks: { mo: '60' } }]);
});

test('a file without the needed headings is refused', () => {
  assert.equal(parseMarksCsv('name,marks\nKumar,40'), null);
  assert.equal(parseMarksCsv('Register number,Name\n1,Kumar'), null);
  assert.equal(parseMarksCsv(''), null);
});
