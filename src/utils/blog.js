import { getCollection } from 'astro:content';

/** 公開済みの記事を新しい順で返す。開発サーバーでは下書きも含める */
export async function getPublishedPosts() {
    const posts = await getCollection(
        'blog',
        ({ data }) => import.meta.env.DEV || !data.draft
    );
    return posts.sort((a, b) => b.data.date.valueOf() - a.data.date.valueOf());
}

export function formatDate(date) {
    const y = date.getFullYear();
    const m = String(date.getMonth() + 1).padStart(2, '0');
    const d = String(date.getDate()).padStart(2, '0');
    return `${y}.${m}.${d}`;
}

/** 日本語記事の文字数と推定読了時間（分）を返す（約500文字/分で計算） */
export function getReadingStats(body) {
    if (!body) return { chars: 0, minutes: 1 };
    const text = String(body)
        .replace(/```[\s\S]*?```/g, ' ')
        .replace(/!\[[^\]]*\]\([^)]*\)/g, '')
        .replace(/\[([^\]]+)\]\([^)]*\)/g, '$1')
        .replace(/<[^>]+>/g, ' ')
        .replace(/[#>*`~\-|_]/g, '')
        .replace(/\s+/g, '');
    const chars = text.length;
    return {
        chars,
        minutes: Math.max(1, Math.round(chars / 500)),
    };
}
