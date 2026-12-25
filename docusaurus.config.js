// @ts-check
import {themes as prismThemes} from 'prism-react-renderer';

// 빌드 · 실행 중인 언어 (ko: 한국어, en: 영어)
const currentLocale = process.env.DOCUSAURUS_CURRENT_LOCALE ?? 'ko';
const isKorean = currentLocale === 'ko';

import fs from 'node:fs';
import path from 'node:path';
import {execFileSync} from 'node:child_process';

// 첫 화면 '최근 변경'용: 전체 문서의 최근 변경을 전역 데이터로 주입
function recentPostsPlugin(context) {
  // 소스 파일의 마지막 git 커밋 날짜(YYYY-MM-DD). 실패 시 파일 수정시각으로 대체.
  function lastChanged(absFile) {
    try {
      const out = execFileSync('git', ['log', '-1', '--format=%cI', '--', absFile],
        {cwd: context.siteDir, encoding: 'utf8', stdio: ['ignore', 'pipe', 'ignore']}).trim();
      if (out) return out.slice(0, 10);
    } catch (e) {}
    try { return new Date(fs.statSync(absFile).mtime).toISOString().slice(0, 10); } catch (e) {}
    return '';
  }

  // docs/ 전체를 걸어 각 문서의 permalink(= Docusaurus 라우팅 규칙)·제목·git 수정일을 구해 최신순 정렬
  function recentDocs(limit) {
    const root = path.join(context.siteDir, 'docs');
    const out = [];
    const strip = (seg) => seg.replace(/^\d+-/, '');           // 세그먼트별 NN- 프리픽스 제거
    function walk(dir) {
      let entries = [];
      try { entries = fs.readdirSync(dir, {withFileTypes: true}); } catch (e) { return; }
      for (const ent of entries) {
        const abs = path.join(dir, ent.name);
        if (ent.isDirectory()) { walk(abs); continue; }
        if (!/\.mdx?$/.test(ent.name)) continue;
        if (/^(index|readme)\.mdx?$/i.test(ent.name)) continue; // 카테고리 인덱스 제외
        const rel = path.relative(root, abs).replace(/\\/g, '/');
        const raw = fs.readFileSync(abs, 'utf8');
        const fm = raw.match(/^---\n([\s\S]*?)\n---/);
        const fmText = fm ? fm[1] : '';
        const slugM = fmText.match(/^slug:\s*(.+?)\s*$/m);
        const dirSegs = rel.split('/').slice(0, -1).map(strip);
        let route;
        if (slugM) {
          let slug = slugM[1].trim().replace(/^['"]|['"]$/g, '');
          route = slug.startsWith('/') ? slug : '/' + [...dirSegs, slug].join('/');
        } else {
          const segs = rel.replace(/\.mdx?$/, '').split('/').map(strip);
          route = '/' + segs.join('/');
        }
        if (route.length > 1) route = route.replace(/\/$/, '');
        if (route === '/') continue;                            // 홈(intro) 제외
        const tm = fmText.match(/^title:\s*(.+?)\s*$/m);
        const hm = raw.match(/^#\s+(.+?)\s*$/m);
        let title = (tm ? tm[1] : (hm ? hm[1] : strip(ent.name.replace(/\.mdx?$/, ''))))
          .trim().replace(/^['"]|['"]$/g, '');
        out.push({title, permalink: route, date: lastChanged(abs)});
      }
    }
    walk(root);
    return out
      .filter((d) => d.date)
      .sort((a, b) => (a.date < b.date ? 1 : -1))
      .slice(0, limit);
  }

  return {
    name: 'recent-posts',
    async contentLoaded({actions}) {
      actions.setGlobalData({changes: recentDocs(6)});
    },
  };
}

// News·Notes를 news.securenomad.kr로 옮긴 뒤(2026-12), 옛 주소로 들어온 사람을 새 주소로 넘긴다.
// 글마다 페이지를 만들고(src/moved-to-news.json), 목록에 없는 /news·/notes 주소는 404 화면이 넘긴다(src/theme/NotFound).
function movedToNewsPlugin(context) {
  const moved = JSON.parse(fs.readFileSync(path.join(context.siteDir, 'src/moved-to-news.json'), 'utf8'));
  const esc = (s) => s.replace(/&/g, '&amp;').replace(/"/g, '&quot;').replace(/</g, '&lt;');
  return {
    name: 'moved-to-news',
    async postBuild({outDir}) {
      if (!isKorean) return;
      for (const [from, to] of Object.entries(moved)) {
        const file = path.join(outDir, from + '.html');
        fs.mkdirSync(path.dirname(file), {recursive: true});
        fs.writeFileSync(file, `<!doctype html><html lang="ko"><head><meta charset="utf-8"><title>SecureNomad News로 옮겼습니다</title><link rel="canonical" href="${esc(to)}"><meta name="robots" content="noindex"><meta http-equiv="refresh" content="0; url=${esc(to)}"><script>location.replace(${JSON.stringify(to)}+location.hash)</script></head><body><p>이 글은 <a href="${esc(to)}">${esc(to)}</a>로 옮겼습니다.</p></body></html>`);
      }
    },
  };
}

/** @type {import('@docusaurus/types').Config} */
const SECTION = {default: 'Wiki'};

// 대문(securenomad.kr) 전체 찾기가 읽는 목록: /search.json. 글·문서의 제목, 주소, 한 줄 설명, 날짜만 담는다.
function searchListPlugin(context) {
  let list = [];
  return {
    name: 'search-list',
    async allContentLoaded({allContent}) {
      const site = context.siteConfig.url.replace(/\/$/, '');
      const out = [];
      for (const [id, c] of Object.entries(allContent['docusaurus-plugin-content-blog'] ?? {})) {
        for (const p of c.blogPosts ?? []) {
          const m = p.metadata;
          if (m.unlisted || m.frontMatter?.draft) continue;
          out.push({t: m.title, s: SECTION[id] ?? id, d: new Date(m.date).toISOString().slice(0, 10), u: site + m.permalink, x: (m.description || '').slice(0, 140)});
        }
      }
      for (const [id, c] of Object.entries(allContent['docusaurus-plugin-content-docs'] ?? {})) {
        for (const d of c.loadedVersions?.[0]?.docs ?? []) {
          if (d.unlisted || d.draft) continue;
          out.push({t: d.title, s: SECTION[id] ?? id, u: site + d.permalink, x: (d.description || '').slice(0, 140)});
        }
      }
      list = out;
    },
    async postBuild({outDir}) {
      fs.writeFileSync(path.join(outDir, 'search.json'), JSON.stringify(list));
    },
  };
}

const config = {
  title: 'SecureNomad',
  tagline: '보안과 IT 지식 정리',
  favicon: 'img/favicon.ico',

  future: {
    v4: true,
  },

  url: 'https://wiki.securenomad.kr',
  baseUrl: '/',
  trailingSlash: false,

  organizationName: 'InseokJeon-Sec',
  projectName: 'securenomad-wiki',

  onBrokenLinks: 'throw',

  // `:::info 제목`(공백형) 안내 상자 문법을 그대로 지원
  markdown: {
    mdx1Compat: {admonitions: true},
  },

  i18n: {
    defaultLocale: 'ko',
    locales: ['ko', 'en'],
    localeConfigs: {
      ko: {label: '한국어', htmlLang: 'ko-KR'},
      en: {label: 'English', htmlLang: 'en-US'},
    },
  },

  presets: [
    [
      'classic',
      /** @type {import('@docusaurus/preset-classic').Options} */
      ({
        docs: {
          routeBasePath: '/',          // 문서를 사이트 첫 화면으로
          sidebarPath: './sidebars.js',
          showLastUpdateTime: false,   // 문서 하단 '최종 수정' 표기 끔(홈의 '최근 변경' 칼럼으로 대체)
        },
        blog: false,                   // News·Notes는 2026-12 news.securenomad.kr로 옮김
        sitemap: {
          // 영어 사이트의 Notes는 한국어 글과 같은 내용이므로 영어 사이트맵에서 제외
          ignorePatterns: isKorean ? ['/about'] : ['/en/about'],
          lastmod: 'date',             // 검색엔진에 문서 수정일 전달
          changefreq: 'weekly',
          priority: 0.5,
          filename: 'sitemap.xml',
        },
        gtag: {                        // Google Analytics 4 방문 통계
          trackingID: 'G-JM4LD4WP7D',
          anonymizeIP: true,
        },
        theme: {
          customCss: './src/css/custom.css',
        },
      }),
    ],
  ],

  plugins: [
    recentPostsPlugin,
    movedToNewsPlugin,
    searchListPlugin,
  ],

  // 홈 화면에 추가할 때의 아이콘과 이름 (News·Patch First와 같은 방식).
  // 2026-12-19 오프라인 저장(PWA 플러그인)을 뺐다: 홈 화면 앱으로 열면 예전 화면이 남고 상단이 검게 보이던 문제.
  // 이미 설치된 기기의 옛 서비스 워커는 static/sw.js가 스스로 지우고 새로고침한다.
  headTags: [
    {tagName: 'link', attributes: {rel: 'icon', href: '/img/logo192.png'}},
    {tagName: 'link', attributes: {rel: 'manifest', href: '/manifest.json'}},
    {tagName: 'meta', attributes: {name: 'theme-color', content: '#ffffff'}},
    {tagName: 'meta', attributes: {name: 'apple-mobile-web-app-title', content: 'SN Wiki'}},
    {tagName: 'link', attributes: {rel: 'apple-touch-icon', href: '/img/app-180.png'}},
  ],

  themeConfig:
    /** @type {import('@docusaurus/preset-classic').ThemeConfig} */
    ({
      image: 'img/docusaurus-social-card.jpg',
      metadata: [
        {name: 'keywords', content: '정보보안, 보안, 침해사고 대응, 보안관제, SOC, OT 보안, 클라우드 보안, ISMS, ISO 27001, 네트워크 보안, IT'},
        {name: 'author', content: 'Inseok Jeon'},
        {name: 'naver-site-verification', content: '0d19a96a355dc5842307a811d9a57ccf53438376'},
      ],
      colorMode: {
        defaultMode: 'light',
        respectPrefersColorScheme: false,
      },
      navbar: {
        title: 'SecureNomad',
        logo: {
          alt: 'SecureNomad Logo',
          src: 'img/logo.svg',
        },
        items: [
          {type: 'docSidebar', sidebarId: 'itSidebar', position: 'left', label: 'IT'},
          {type: 'docSidebar', sidebarId: 'aiSidebar', position: 'left', label: 'AI'},
          {
            type: 'dropdown',
            label: 'Security',
            position: 'left',
            items: [
              {type: 'docSidebar', sidebarId: 'securitySidebar', label: 'Overview'},
              {type: 'doc', docId: 'security/soc/overview', label: 'SOC'},
              {type: 'doc', docId: 'security/ai-for-security/overview', label: 'AI for Security'},
              {type: 'doc', docId: 'security/ai-security-assessment/overview', label: 'Securing AI'},
              {type: 'doc', docId: 'security/pki-certificates/overview', label: 'PKI · Certificates'},
              {type: 'doc', docId: 'security/patch-first/overview', label: 'Patch First'},
            ],
          },
          {type: 'docSidebar', sidebarId: 'labSidebar', position: 'left', label: 'Lab'},
          {type: 'docSidebar', sidebarId: 'certsSidebar', position: 'left', label: 'Certs'},
          {type: 'docSidebar', sidebarId: 'topicsSidebar', position: 'left', label: 'Topics'},
          {type: 'localeDropdown', position: 'right'},
          {type: 'html', position: 'right', value: '<nav class="sn-sites" aria-label="SecureNomad 사이트"><a href="https://news.securenomad.kr/">News</a><a href="https://patch.securenomad.kr/">Patch First</a><a href="https://control.securenomad.kr/">Control</a><a href="https://wiki.securenomad.kr/" aria-current="page">Wiki</a></nav>'},
        ],
      },
      footer: {
        style: 'dark',
        copyright: `Copyright © ${new Date().getFullYear()} SecureNomad · Built with Docusaurus<br/>Contact: <a class="footer__link-item" href="mailto:securenomad@naver.com">securenomad@naver.com</a> · <a class="footer__link-item" href="/privacy">Analytics Notice</a>`,
      },
      prism: {
        theme: prismThemes.github,
        darkTheme: prismThemes.dracula,
        additionalLanguages: ['bash', 'powershell', 'sql', 'http'],
      },
    }),
};

export default config;