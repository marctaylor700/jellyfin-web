import type { BaseItemDto } from '@jellyfin/sdk/lib/generated-client/models/base-item-dto';
import { describe, expect, it, vi } from 'vitest';

import type { PlayOptions } from '@/types/playOptions';

import { translateItemsForPlayback } from './Helper';

vi.mock('@/lib/jellyfin-apiclient', () => ({ ServerConnections: {} }));

const VERSIONS = [{ Id: 'ep2' }, { Id: 'ep2-4k' }];

const createApiClient = () => ({
    getCurrentUserId: () => 'user',
    getCurrentUser: () => Promise.resolve({ Configuration: { EnableNextEpisodeAutoPlay: true } }),
    getEpisodes: vi.fn(() => Promise.resolve({
        Items: [
            { Id: 'ep1', MediaSources: [{ Id: 'ep1' }] },
            { Id: 'ep2', MediaSources: VERSIONS },
            { Id: 'ep3', MediaSources: [{ Id: 'ep3' }] }
        ]
    }))
});

const translate = (item: BaseItemDto, options: PlayOptions) => (
    translateItemsForPlayback(createApiClient() as never, [item], options)
);

describe('translateItemsForPlayback', () => {
    it('should queue the following episodes', async () => {
        const options: PlayOptions = {};
        const items = await translate({ Id: 'ep2', Type: 'Episode', SeriesId: 'series', MediaSources: VERSIONS }, options);

        expect(items?.map(i => i.Id)).toEqual(['ep2', 'ep3']);
        expect(options.mediaSourceId).toBeUndefined();
    });

    it('should queue the primary episode of an alternate version', async () => {
        const options: PlayOptions = {};
        const items = await translate({ Id: 'ep2-4k', Type: 'Episode', SeriesId: 'series', MediaSources: VERSIONS }, options);

        expect(items?.map(i => i.Id)).toEqual(['ep2', 'ep3']);
        expect(options.mediaSourceId).toBe('ep2-4k');
    });
});
