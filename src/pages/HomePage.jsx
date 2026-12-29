import { siteContent } from '../data/siteContent'
import { useMeta } from './Page'
import Hero from '../sections/Hero'
import Showcase from '../sections/Showcase'
import Engineering from '../sections/Engineering'
import Objective from '../sections/Objective'
import Vision from '../sections/Vision'
import Timeline from '../sections/Timeline'
import Projects from '../sections/Projects'
import Contact from '../sections/Contact'
import WhoWeAre from '../sections/WhoWeAre'
import Team from '../sections/Team'
import Advisors from '../sections/Advisors'
import { BlogTeaser, NewsTeaser } from '../sections/Stories'
import Join from '../sections/Join'
import Sponsors from '../sections/Sponsors'

export default function HomePage() {
  useMeta()
  return (
    <main id="main" className="overflow-x-clip">
      <Hero />
      <Showcase />
      <Engineering />
      <Objective />
      <Vision />
      <Projects className="pt-16 md:pt-28" />
      <Contact className="pb-28 md:pb-44" />
      <WhoWeAre />
      <Timeline {...siteContent.timeline} />
      <Team />
      <Advisors />
      <NewsTeaser />
      <BlogTeaser />
      <Join />
      <Sponsors />
    </main>
  )
}
