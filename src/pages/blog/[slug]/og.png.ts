// 記事ごとの OGP 画像 (/blog/<slug>/og.png) をビルド時に生成する
import type { APIRoute, GetStaticPaths } from 'astro';
import type { CollectionEntry } from 'astro:content';
import { getPublishedPosts, formatDate } from '../../../utils/blog.js';
import { getPortfolioData } from '../../../utils/data.js';
import { blogOgTree, pngResponse } from '../../../utils/og';

export const getStaticPaths = (async () => {
    const posts = await getPublishedPosts();
    return posts.map((post) => ({
        params: { slug: post.id },
        props: { post },
    }));
}) satisfies GetStaticPaths;

export const GET: APIRoute = async ({ props, site }) => {
    const { post } = props as { post: CollectionEntry<'blog'> };
    const profile = getPortfolioData().profile;
    return pngResponse(
        blogOgTree({
            title: post.data.title,
            date: formatDate(post.data.date),
            tags: post.data.tags,
            author: profile.name ?? '',
            site: site?.host ?? '',
        })
    );
};
