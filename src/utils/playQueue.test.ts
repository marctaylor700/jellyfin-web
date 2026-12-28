import { describe, expect, it } from 'vitest';

import { excludeFoldersFromQueue } from './playQueue';

const folder = (id: string) => ({ id, isFolder: true });
const file = (id: string) => ({ id, isFolder: false });
const isFolder = (item: { isFolder: boolean }) => item.isFolder;

describe('excludeFoldersFromQueue', () => {
    it('keeps the selected item when folders are listed before it', () => {
        const items = [ folder('dir'), file('c'), file('d') ];

        expect(excludeFoldersFromQueue(items, 1, isFolder)).toEqual({
            items: [ file('c'), file('d') ],
            startIndex: 0
        });
    });

    it('keeps the items before the selected item', () => {
        const items = [ folder('dir1'), file('a'), folder('dir2'), file('b'), folder('dir3'), file('c') ];

        expect(excludeFoldersFromQueue(items, 3, isFolder)).toEqual({
            items: [ file('a'), file('b'), file('c') ],
            startIndex: 1
        });
    });

    it('does not change a list without folders', () => {
        const items = [ file('a'), file('b'), file('c') ];

        expect(excludeFoldersFromQueue(items, 2, isFolder)).toEqual({ items, startIndex: 2 });
    });

    it('does not change the list when the selected item is a folder', () => {
        const items = [ folder('season1'), folder('season2'), file('a') ];

        expect(excludeFoldersFromQueue(items, 1, isFolder)).toEqual({ items, startIndex: 1 });
    });

    it('does not change the list when the index is out of range', () => {
        const items = [ folder('dir'), file('a') ];

        expect(excludeFoldersFromQueue(items, 5, isFolder)).toEqual({ items, startIndex: 5 });
    });
});
