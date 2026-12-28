import { beforeEach, describe, expect, it, vi } from 'vitest';

import Controller from './Controller';
import QueueCore from './QueueCore';

vi.mock('../../../components/toast/toast', () => ({ default: vi.fn() }));
vi.mock('../../../lib/globalize', () => ({ default: { translate: (key: string) => key } }));
vi.mock('./Helper', () => ({
    TicksPerMillisecond: 10000,
    WaitForEventDefaultTimeout: 30000,
    waitForEventOnce: () => new Promise(() => { /* never starts */ }),
    getItemsForPlayback: (_apiClient: unknown, { ids }: { ids: string[] }) => (
        Promise.resolve({ Items: ids.map(Id => ({ Id })) })
    ),
    translateItemsForPlayback: (_apiClient: unknown, items: unknown[]) => Promise.resolve(items)
}));

const SELECTION = {
    mediaSourceId: 'movie-4k',
    audioStreamIndex: 2,
    subtitleStreamIndex: 4
};

describe('SyncPlay play options', () => {
    const localPlay = vi.fn(() => Promise.resolve());
    const apiClient = {
        serverInfo: () => ({ Id: 'server' }),
        requestSyncPlaySetNewQueue: vi.fn(() => Promise.resolve())
    };

    let controller: Controller;
    let queueCore: QueueCore;
    let updateCount: number;

    /** Simulates the queue update that the server sends to every group member. */
    const receiveNewPlaylist = async (ids: string[], index = 0) => {
        const calls = localPlay.mock.calls.length;
        queueCore.updatePlayQueue(apiClient, {
            Reason: 'NewPlaylist',
            LastUpdate: new Date(++updateCount).toISOString(),
            Playlist: ids.map((ItemId, i) => ({ ItemId, PlaylistItemId: `${updateCount}-${i}` })),
            PlayingItemIndex: index,
            StartPositionTicks: 0
        });
        await vi.waitFor(() => expect(localPlay).toHaveBeenCalledTimes(calls + 1));
    };

    beforeEach(() => {
        vi.clearAllMocks();
        updateCount = 0;
        queueCore = new QueueCore();
        controller = new Controller();

        const manager = {
            getApiClient: () => apiClient,
            getQueueCore: () => queueCore,
            getPlayerWrapper: () => ({ localPlay }),
            getPlaybackCore: () => ({ estimateCurrentTicks: (ticks: number) => ticks }),
            getLastPlaybackCommand: () => null,
            isRemote: () => false,
            isFollowingGroupPlayback: () => true
        };
        queueCore.init(manager as never);
        controller.init(manager as never);
    });

    it('should start playback with the selected version and tracks', async () => {
        await controller.play({ items: [{ Id: 'movie' }], ...SELECTION });
        await receiveNewPlaylist(['movie']);

        expect(localPlay).toHaveBeenLastCalledWith(expect.objectContaining({ ids: ['movie'], ...SELECTION }));
    });

    it('should match the selection to the starting item', async () => {
        await controller.play({ items: [{ Id: 'first' }, { Id: 'movie' }], startIndex: 1, ...SELECTION });
        await receiveNewPlaylist(['first', 'movie'], 1);

        expect(localPlay).toHaveBeenLastCalledWith(expect.objectContaining({ startIndex: 1, ...SELECTION }));
    });

    it('should keep the selection when rejoining playback of the same item', async () => {
        await controller.play({ items: [{ Id: 'movie' }], ...SELECTION });
        await receiveNewPlaylist(['movie']);
        void queueCore.startPlayback(apiClient);

        expect(localPlay).toHaveBeenCalledTimes(2);
        expect(localPlay).toHaveBeenLastCalledWith(expect.objectContaining(SELECTION));
    });

    it('should not apply the selection to a different item', async () => {
        await controller.play({ items: [{ Id: 'movie' }], ...SELECTION });
        await receiveNewPlaylist(['other']);

        expect(localPlay).toHaveBeenLastCalledWith(expect.not.objectContaining({ mediaSourceId: 'movie-4k' }));
    });

    it('should not reuse the selection for a later playlist', async () => {
        await controller.play({ items: [{ Id: 'movie' }], ...SELECTION });
        await receiveNewPlaylist(['movie']);
        await receiveNewPlaylist(['movie']);

        expect(localPlay).toHaveBeenLastCalledWith(expect.not.objectContaining({ mediaSourceId: 'movie-4k' }));
    });
});
