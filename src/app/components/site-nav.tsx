import React from 'react'
import { YzyMark } from './yzy-mark'
import { ThemeToggle } from './theme-toggle'

const SITE = 'https://yizhouyu.dev/'

/** Top bar in hairline cells, matching the yizhouyu.dev nav. */
export function SiteNav() {
  return (
    <header className="nav">
      <div className="brand">
        <YzyMark />
        <span className="who">Yizhou Yu · <span className="zh" lang="zh-Hans">俞奕舟</span></span>
      </div>
      {/* The same nav as every page of yizhouyu.dev: its pages, a divider, then the sections of its home page */}
      <nav className="cells" aria-label="Site">
        <a href={`${SITE}blog/`}>Writing</a>
        <a href={`${SITE}demo/`}>Demos</a>
        <a href={`${SITE}vlogs/`}>Vlogs</a>
        <a href={`${SITE}weeks/`} aria-current="page">Weeks</a>
        <span className="nav-sep" aria-hidden="true" />
        <a href={`${SITE}#now`}>Now</a>
        <a href={`${SITE}#contact-sec`}>About</a>
        <a href={`${SITE}#work`}>Work</a>
      </nav>
      <ThemeToggle />
    </header>
  )
}
