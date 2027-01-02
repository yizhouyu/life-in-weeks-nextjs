import React from 'react'
import { YzyMark } from './yzy-mark'
import { ThemeToggle } from './theme-toggle'

const SITE = 'https://yizhouyu.dev/'

const two = (en: string, zh: string) => (
  <><span lang="en">{en}</span><span lang="zh-Hans">{zh}</span></>
)

/**
 * The site nav of yizhouyu.dev: the same pill, size, place and order as on every page there, with Weeks marked.
 * A COPY of yizhouyu.github.io tools/site_nav.py (markup) and assets/nav.css (styles, here ../nav.css): this app is
 * another repository, so change it by hand to match them. This page is in English only: the EN / 中文 switch keeps its
 * place but is hidden and cannot be used (data-off), as on the site's pages in one language, so nothing beside it moves.
 */
export function SiteNav() {
  return (
    <div className="snav-wrap">
      <header className="snav">
        <div className="brand">
          <YzyMark />
          <span className="who">{two('Yizhou Yu', '俞奕舟')}</span>
        </div>
        <nav className="cells" aria-label="Site">
          <a href={`${SITE}blog/`}>{two('Writing', '文章')}</a>
          <a href={`${SITE}demo/`}>{two('Demos', '作品')}</a>
          <a href={`${SITE}vlogs/`}>{two('Vlogs', '视频')}</a>
          <a href={`${SITE}weeks/`} aria-current="page">{two('Weeks', '周历')}</a>
          <span className="nav-sep" aria-hidden="true" />
          <a href={`${SITE}#now`} data-sec="now">{two('Now', '近况')}</a>
          <a href={`${SITE}#contact-sec`} data-sec="contact-sec">{two('About', '关于')}</a>
          <a href={`${SITE}#work`} data-sec="work">{two('Work', '工作')}</a>
        </nav>
        <div className="lg" role="group" aria-label="Language / 语言" data-off="" aria-hidden="true">
          <button type="button" lang="en" disabled tabIndex={-1}>EN</button>
          <button type="button" lang="zh-Hans" disabled tabIndex={-1}>中文</button>
        </div>
        <ThemeToggle />
      </header>
    </div>
  )
}
