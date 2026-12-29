import { siteContent } from '../data/siteContent'
import { SmartLink } from '../lib/ui'
import SectionHead from '../components/SectionHead'
import StoryGrid from '../components/StoryGrid'
import CardGrid from './CardGrid'

const { news, blog } = siteContent

const All = ({ link }) => (
  <div className="mt-12 text-center">
    <SmartLink href={link.href} className="inline-flex h-11 items-center rounded-full border border-line bg-stone px-6 text-[14px] font-semibold transition-colors hover:bg-mist">{link.label}</SmartLink>
  </div>
)

export function NewsTeaser() {
  if (!news.items.length) return null
  return (
    <div className="pb-28 md:pb-40">
      <CardGrid id="news" title={news.title} text={news.text} cards={news.items.slice(0, 3)} className="pb-12 md:pb-16" />
      <div className="shell"><StoryGrid items={news.items.slice(3, 7)} /><All link={news.all} /></div>
    </div>
  )
}

export function BlogTeaser() {
  if (!blog.items.length) return null
  return (
    <section id="blog" className="shell pb-28 md:pb-40">
      <SectionHead title={blog.title} text={blog.text} />
      <StoryGrid items={blog.items.slice(0, 4)} className="mt-10 md:mt-14" />
      <All link={blog.all} />
    </section>
  )
}
