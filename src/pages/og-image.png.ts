import type { APIRoute } from 'astro';
import { getHomeData } from '../utils/data.js';
import { pngResponse, topOgTree } from '../utils/og';

export const GET: APIRoute = async ({ site }) => {
    const { profile, statement } = getHomeData();
    return pngResponse(
        topOgTree({ statement, author: profile.name, site: site?.host ?? '' })
    );
};
