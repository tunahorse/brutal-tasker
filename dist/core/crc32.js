"use strict";
/* eslint-disable no-bitwise */
Object.defineProperty(exports, "__esModule", { value: true });
exports.crc32 = crc32;
exports.taskIdFromTitle = taskIdFromTitle;
const TABLE = (() => {
    const table = [];
    for (let i = 0; i < 256; i += 1) {
        let c = i;
        for (let k = 0; k < 8; k += 1) {
            c = (c & 1) !== 0 ? 0xedb88320 ^ (c >>> 1) : c >>> 1;
        }
        table[i] = c >>> 0;
    }
    return table;
})();
function crc32(input) {
    let crc = 0xffffffff;
    for (let i = 0; i < input.length; i += 1) {
        const byte = input.charCodeAt(i);
        const index = (crc ^ byte) & 0xff;
        crc = (crc >>> 8) ^ TABLE[index];
    }
    return (crc ^ 0xffffffff) >>> 0;
}
function taskIdFromTitle(title) {
    const raw = crc32(title.trim());
    return raw.toString(16).padStart(8, "0");
}
