import assert from 'node:assert/strict';
import test from 'node:test';
import { normalizeSearchText, searchPosts } from '../src/utils/search.js';

const posts = [
  { slug: 'i2c', title: 'I2C_code', tags: ['I2C'], excerpt: '波形图' },
  { slug: 'bus', title: '串行总线', tags: ['协议'], excerpt: '接口' },
];
const index = { i2c: normalizeSearchText('I2C_SCL   wr_data[0]'), bus: 'i2c i2c-scl' };

test('search preserves HDL identifiers and matches terms across metadata and body', () => {
  assert.deepEqual(searchPosts(posts, 'i2c_scl', index), [posts[0]]);
  assert.deepEqual(searchPosts(posts, ' I2C-SCL ', index), [posts[1]]);
  assert.deepEqual(searchPosts(posts, '波形图  WR_DATA[0]', index), [posts[0]]);
  assert.deepEqual(searchPosts(posts, '协议 i2c_scl', index), []);
});

test('search ranks title matches before body and does not truncate matches', () => {
  assert.deepEqual(searchPosts([...posts].reverse(), 'I2C', index), posts);
  assert.deepEqual(searchPosts(posts, 'I2C', null), [posts[0]]);
  const many = Array.from({ length: 12 }, (_, i) => ({ ...posts[0], slug: String(i) }));
  assert.equal(searchPosts(many, 'I2C', index).length, 12);
  assert.equal(searchPosts(many, ' ', index).length, 5);
});
