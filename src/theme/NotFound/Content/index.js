import React, {useEffect} from 'react';
import clsx from 'clsx';
import Link from '@docusaurus/Link';
import useDocusaurusContext from '@docusaurus/useDocusaurusContext';

// 브랜드 404 (터미널 느낌)
export default function NotFoundContent({className}) {
  const {i18n} = useDocusaurusContext();
  const en = i18n.currentLocale !== 'ko';
  const home = en ? '/en/' : '/';

  // News·Notes는 2026-12 news.securenomad.kr로 옮겼다. 글마다 넘기는 페이지가 있지만,
  // 태그·페이지 번호처럼 목록에 없는 옛 주소도 새 사이트의 같은 자리로 보낸다.
  useEffect(() => {
    const m = window.location.pathname.match(/^(?:\/en)?\/(news|notes)(\/.*)?$/);
    if (!m) return;
    const rest = (m[2] || '').replace(/\/$/, '');
    const to = m[1] === 'news' ? rest || '/' : `/notes${rest}`;
    window.location.replace(`https://news.securenomad.kr${to}${window.location.hash}`);
  }, []);
  return (
    <main className={clsx('container margin-vert--xl', className)}>
      <div className="notfound">
        <div className="notfound__code">&gt;_ 404</div>
        <h1 className="notfound__title">
          {en ? 'Page not found' : '페이지를 찾을 수 없습니다'}
        </h1>
        <p className="notfound__desc">
          {en
            ? 'The page may have moved or never existed.'
            : '주소가 바뀌었거나 존재하지 않는 페이지입니다.'}
        </p>
        <Link className="button button--primary" to={home}>
          {en ? 'Back to home' : '홈으로'}
        </Link>
        <p className="notfound__more">
          <a href="https://securenomad.kr/#find">{en ? 'Search all of SecureNomad →' : 'SecureNomad 전체에서 찾기 →'}</a>
        </p>
        <nav className="notfound__sites" aria-label="SecureNomad">
          <a href="https://news.securenomad.kr/">News</a>
          <a href="https://patch.securenomad.kr/">Patch First</a>
          <a href="https://control.securenomad.kr/">Control</a>
          <a href="https://wiki.securenomad.kr/">Wiki</a>
        </nav>
      </div>
    </main>
  );
}
