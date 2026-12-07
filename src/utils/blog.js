import { getCollection } from 'astro:content';

/** 公開済みの記事を新しい順で返す */
export async function getPublishedPosts() {
    const posts = await getCollection('blog', ({ data }) => !data.draft);
    return posts.sort((a, b) => b.data.date.valueOf() - a.data.date.valueOf());
}

export function formatDate(date) {
    const y = date.getFullYear();
    const m = String(date.getMonth() + 1).padStart(2, '0');
    const d = String(date.getDate()).padStart(2, '0');
    return `${y}.${m}.${d}`;
}

/** 日本語記事の推定読了時間（分）を返す（約500文字/分で計算） */
export function getReadingMinutes(body) {
    if (!body) return 1;
    const text = String(body)
        .replace(/```[\s\S]*?```/g, ' ')
        .replace(/!\[[^\]]*\]\([^)]*\)/g, '')
        .replace(/\[([^\]]+)\]\([^)]*\)/g, '$1')
        .replace(/<[^>]+>/g, ' ')
        .replace(/[#>*`~\-|_]/g, '')
        .replace(/\s+/g, '');
    return Math.max(1, Math.round(text.length / 500));
}
