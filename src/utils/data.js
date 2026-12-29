import fs from 'fs';
import path from 'path';
import yaml from 'js-yaml';

function loadYamlData(filename) {
    const filePath = path.resolve(process.cwd(), `src/data/${filename}`);
    if (!fs.existsSync(filePath)) return {};
    const fileContents = fs.readFileSync(filePath, 'utf8');
    return yaml.load(fileContents) || {};
}

export function getPortfolioData() {
    const profileData = loadYamlData('profile.yaml');
    const orgsData = loadYamlData('organizations.yaml');
    const worksData = loadYamlData('works.yaml');
    const activitiesData = loadYamlData('activities.yaml');

    return {
        profile: profileData.profile || profileData,
        organizations: orgsData.organizations || [],
        works: worksData.works || [],
        activities: activitiesData.activities || [],
    };
}

export function getUnivExtensionsData() {
    const { extensions } = loadYamlData('univ-extensions.yaml');
    return { extensions: extensions || [] };
}

// トップページ用。制作物は home.yaml の title から works.yaml の項目を引く
export function getHomeData() {
    const { profile, works, organizations, activities } = getPortfolioData();
    const { statement, facts, groups } = loadYamlData('home.yaml').home;

    const byTitle = new Map(
        works.map((work, i) => [work.title, { ...work, dialogId: `work-${i}` }])
    );
    const find = (title) => {
        const work = byTitle.get(title);
        if (!work) throw new Error(`home.yaml: 制作物「${title}」がありません`);
        return {
            ...work,
            // 対応OSの補足は、短い一覧では省く
            name: work.title.replace(/ \(.+\)$/, ''),
            text: work.detail?.text || work.description,
        };
    };

    return {
        profile,
        // 検索結果や共有で使う説明。自己紹介の文から作り、内容がずれないようにする
        summary: `${profile.name}のポートフォリオサイト。${statement
            .flat()
            .map((part) => part.text)
            .join('')}`,
        organizations: organizations.map((org, i) => ({
            ...org,
            // 活動のない所属は説明を開かず、公式サイトへのリンクにする
            dialogId: org.projects?.length ? `org-${i}` : undefined,
        })),
        // リンク先のない項目は載せない
        activities: activities.filter(({ url }) => url),
        facts,
        statement: statement.map((line) =>
            line.map((part) =>
                part.work ? { ...part, work: find(part.work) } : part
            )
        ),
        groups: groups.map((group) => ({
            ...group,
            works: group.works.map(find),
        })),
    };
}
