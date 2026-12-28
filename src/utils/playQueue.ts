interface QueueSelection<T> {
    items: T[]
    startIndex: number
}

/**
 * Removes folders from a list of items when playback starts from an item that is not a folder.
 * Folders are expanded based on the first item in the queue, so leaving them in a mixed list would replace the
 * selected item with the contents of a folder.
 * @param items The items in the order they are displayed.
 * @param startIndex The index of the selected item.
 * @param isFolder Checks if an item is a folder.
 * @returns The items to play and the index of the selected item in that list.
 */
export function excludeFoldersFromQueue<T>(
    items: T[],
    startIndex: number,
    isFolder: (item: T) => boolean
): QueueSelection<T> {
    // The selected item is a folder (i.e. a season), so the folders are what should be played
    if (!items[startIndex] || isFolder(items[startIndex])) {
        return { items, startIndex };
    }

    return {
        items: items.filter(item => !isFolder(item)),
        startIndex: items.slice(0, startIndex).filter(item => !isFolder(item)).length
    };
}
