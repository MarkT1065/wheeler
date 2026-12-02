const test = require('node:test');
const assert = require('node:assert/strict');
const TableSorter = require('./table-sort.js');

const sorter = Object.create(TableSorter.prototype);

function cell(textContent, sortValue = null) {
    return {
        textContent,
        getAttribute(name) {
            return name === 'data-sort-value' ? sortValue : null;
        }
    };
}

test('prefers epoch sort values over formatted date text', () => {
    assert.equal(
        sorter.getCellValue(cell('12/18/2026', '1797552000000')),
        '1797552000000'
    );
});

test('numeric parsing rejects date prefixes but accepts financial values', () => {
    assert.equal(Number.isNaN(sorter.parseNumber('12/18/2026')), true);
    assert.equal(sorter.parseNumber('$2,404.35'), 2404.35);
    assert.equal(sorter.parseNumber('67.54%'), 67.54);
    assert.equal(sorter.parseNumber('($160.65)'), -160.65);
});

test('epoch values sort dates chronologically across months and years', () => {
    const values = [
        ['12/18/2026', Date.UTC(2026, 11, 18)],
        ['12/31/2026', Date.UTC(2026, 11, 31)],
        ['12/04/2026', Date.UTC(2026, 11, 4)],
        ['01/16/2027', Date.UTC(2027, 0, 16)],
        ['11/20/2026', Date.UTC(2026, 10, 20)]
    ];

    const ascending = [...values].sort((a, b) => sorter.compareValues(String(a[1]), String(b[1])));
    assert.deepEqual(
        ascending.map(([display]) => display),
        ['11/20/2026', '12/04/2026', '12/18/2026', '12/31/2026', '01/16/2027']
    );
});

test('formatted dates use date comparison instead of numeric month prefixes', () => {
    assert.ok(sorter.compareValues('01/16/2027', '12/31/2026') > 0);
    assert.ok(sorter.compareValues('12/04/2026', '12/18/2026') < 0);
});

test('empty cells remain distinct from epoch zero', () => {
    assert.equal(sorter.getCellValue(cell('-')), '');
    assert.equal(sorter.compareValues('', '0'), 1);
    assert.equal(sorter.compareValues('0', ''), -1);
});
