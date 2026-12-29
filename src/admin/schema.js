/* What the dashboard can edit. Each screen is either a `collection` (a list whose entries open
   on their own) or a page of `parts`. Field `key`s are the names used in siteData.json. */
const text = (key, label, help) => ({ type: 'text', key, label, help })
const long = (key, label, help) => ({ type: 'long', key, label, help })
const image = (key, label, help) => ({ type: 'image', key, label, help })
const media = (key, label, help) => ({ type: 'media', key, label, help })
const lines = (key, label, help = 'One per line') => ({ type: 'lines', key, label, help })
const list = (key, label, noun, title, fields, blank) => ({ type: 'list', key, label, noun, title, fields, blank })
const slug = (from, base) => ({ type: 'slug', key: 'slug', label: 'Page address', from, base })
const video = { type: 'video', key: 'video', label: 'Video', help: 'Paste a YouTube link, or upload a short MP4. While this is empty, project pages show “Coming soon”.' }

const MARKDOWN_HELP = 'Start a line with ## for a heading or - for a list. **bold**, *italic*, [link](https://…). A YouTube link on its own line becomes a player.'
const blankVideo = { title: '', url: '', poster: '' }
const part = { title: '', text: '', points: [], image: '' }

export const TODAY = () => new Date().toLocaleDateString('en-GB', { day: 'numeric', month: 'long', year: 'numeric' })

export const SCREENS = [
  {
    id: 'projects', label: 'Projects', noun: 'project', collection: 'projects_section.projects', title: 'name', note: (x) => [x.status, x.year].filter(Boolean).join(', '), view: '/projects',
    blank: () => ({ name: '', slug: '', year: String(new Date().getFullYear()), status: 'Active', badge: '', description: '', image: '', specs: {}, about: '', gallery: [], video: { ...blankVideo }, documents: [], systems: [], test_data: [] }),
    fields: [
      { ...text('name', 'Name'), half: true }, { ...slug('name', '/projects/'), half: true },
      { ...text('year', 'Year'), half: true }, { type: 'select', key: 'status', label: 'Status', options: ['Active', 'Completed', 'In testing', 'Planned'], half: true },
      { ...text('badge', 'Badge', 'Small label on the card, for example LATEST. Optional.'), half: true },
      long('description', 'Short description'), image('image', 'Main picture', 'Wide picture, at least 1800 pixels across'), long('about', 'Design philosophy'), video,
      { type: 'pairs', key: 'specs', label: 'Technical specs' },
      { type: 'images', key: 'gallery', label: 'Gallery' },
      list('systems', 'Inside the aircraft', 'part', 'title', [text('title', 'Title'), long('text', 'Text'), lines('points', 'Points'), image('image', 'Picture')], () => ({ ...part, points: [] })),
      list('test_data', 'Flight test data', 'graph', 'title', [text('title', 'Title'), long('text', 'Explanation'), image('image', 'Graph')], () => ({ title: '', text: '', image: '' })),
      list('documents', 'Documents', 'document', 'label', [{ ...text('label', 'Name'), half: true }, { type: 'file', key: 'url', label: 'Link or PDF', half: true }], () => ({ label: '', url: '' })),
    ],
    heading: { path: 'projects_section', fields: [text('title', 'Title'), text('label', 'Line above the title'), long('subtitle', 'Text below the title'), { type: 'group', key: 'summary_counters', label: 'Counters', fields: ['total_projects', 'active_projects', 'completed_projects', 'in_testing'].map((k) => ({ type: 'number', key: k, label: k.replaceAll('_', ' ').replace(/^./, (c) => c.toUpperCase()), half: true })) }] },
  },
  {
    id: 'blog', label: 'Blog', noun: 'article', collection: 'blog_section.posts', title: 'title', note: (x) => [x.category, x.date].filter(Boolean).join(', '), view: '/blog', newest: true,
    blank: () => ({ title: '', slug: '', date: TODAY(), read_time: '', category: '', image: '', excerpt: '', authors: [], body: '', video: { ...blankVideo } }),
    fields: [
      text('title', 'Title'), { ...slug('title', '/blog/'), half: true }, { type: 'date', key: 'date', label: 'Date', half: true },
      { type: 'suggest', key: 'category', label: 'Topic', from: 'blog_section.posts', half: true }, { type: 'readtime', key: 'read_time', label: 'Reading time', from: 'body', half: true },
      long('excerpt', 'Summary', 'Shown under the title, in search and when the link is shared'), image('image', 'Cover picture'),
      { type: 'people', key: 'authors', label: 'Authors' }, { type: 'markdown', key: 'body', label: 'Article', help: MARKDOWN_HELP }, { ...video, help: 'Optional. Shown at the end of the article.' },
    ],
    heading: { path: 'blog_section', fields: [text('title', 'Title'), long('subtitle', 'Text below the title')] },
  },
  {
    id: 'news', label: 'News', noun: 'news entry', collection: 'news_and_blog', title: 'title', note: (x) => [x.category, x.date].filter(Boolean).join(', '), view: '/news', newest: true,
    blank: () => ({ title: '', slug: '', date: TODAY(), author: 'UART', category: 'General', image: '', content: '', video: { ...blankVideo } }),
    fields: [
      text('title', 'Title'), { ...slug('title', '/news/'), half: true }, { type: 'date', key: 'date', label: 'Date', half: true },
      { type: 'suggest', key: 'category', label: 'Category', from: 'news_and_blog', half: true }, { ...text('author', 'Author'), half: true },
      image('image', 'Picture'), { type: 'markdown', key: 'content', label: 'Text', help: MARKDOWN_HELP }, { ...video, help: 'Optional. Shown at the end of the entry.' },
    ],
    heading: { path: 'news_section', fields: [text('title', 'Title'), long('subtitle', 'Text below the title')] },
  },
  {
    id: 'team', label: 'Team', noun: 'member', collection: 'team_section.members', title: 'name', note: (x) => [x.badge !== 'Member' && x.badge, x.team].filter(Boolean).join(', '), view: '/team', anchor: true,
    blank: () => ({ name: '', badge: 'Member', team: '', department: '', image: '', email: '', linkedin: '' }),
    fields: [
      { ...text('name', 'Name'), half: true }, { ...text('badge', 'Role', 'Anyone who is not “Member” also appears under Leadership'), half: true },
      { ...text('team', 'Sub-team', 'Use the sub-team names from the filter, for example Electrical Team'), half: true }, { ...text('department', 'Department'), half: true },
      image('image', 'Photo', 'Nearly square, on a white background'), { ...text('email', 'Email', 'Shown publicly. Leave empty to hide it.'), half: true }, { ...text('linkedin', 'LinkedIn address'), half: true },
    ],
    heading: { path: 'team_section', fields: [text('title', 'Title'), long('subtitle', 'Text below the title'), lines('filters', 'Filter buttons', 'One per line. The first one shows everyone.')] },
  },
  {
    id: 'advisors', label: 'Advisors', noun: 'advisor', collection: 'advisors_mentioned', title: 'name', note: (x) => [x.role, x.position].filter(Boolean).join(', '), view: '/advisors', anchor: true,
    blank: () => ({ name: '', role: 'Mentor', position: '', bio: '', image: '', email: '', linkedin: '' }),
    fields: [{ ...text('name', 'Name'), half: true }, { ...text('role', 'Role'), half: true }, text('position', 'Position'), long('bio', 'About'), image('image', 'Photo'), { ...text('email', 'Email'), half: true }, { ...text('linkedin', 'LinkedIn address'), half: true }],
    heading: { path: 'advisors_section', fields: [text('title', 'Title'), long('subtitle', 'Text below the title')] },
  },
  {
    id: 'gallery', label: 'Gallery', noun: 'photo', collection: 'gallery_section.items', title: 'caption', note: () => '', view: '/gallery', anchor: true,
    blank: () => ({ image: '', caption: '' }),
    fields: [image('image', 'Photo'), text('caption', 'Caption')],
    heading: { path: 'gallery_section', fields: [text('title', 'Title'), long('subtitle', 'Text below the title')] },
  },
  {
    id: 'home', label: 'Home page', view: '/',
    parts: [
      { title: 'Opening', path: 'hero_section', fields: [text('headline', 'Headline'), long('subheadline', 'Text'), media('hero_image', 'Background video or picture', 'One wide clip of 5 to 15 seconds without sound, up to 4 MB. It repeats.'), list('stats', 'Numbers', 'number', 'label', [{ ...text('value', 'Number'), half: true }, { ...text('label', 'Label'), half: true }], () => ({ label: '', value: '' }))] },
      { title: 'Floating specs', path: 'flagship_specs_section', fields: [text('badge', 'Headline'), long('description', 'Text'), image('image', 'Drone picture', 'A PNG with a transparent background looks best'), list('specs', 'Specs', 'spec', 'label', [{ ...text('label', 'Label'), half: true }, { ...text('value', 'Value'), half: true }], () => ({ label: '', value: '' }))] },
      { title: 'Engineering', path: 'engineering_section', fields: [text('title', 'Title'), long('description', 'Text'), media('image', 'Picture or silent video'), lines('points', 'Points')] },
      { title: 'Objective', path: 'objective_section', fields: [text('title', 'Title'), long('description', 'Text'), { ...text('link_label', 'Link text'), half: true }, { ...text('link_url', 'Link address'), half: true }, image('image', 'Small logo'), video] },
      { title: 'Vision', path: 'vision_section', fields: [text('title', 'Title'), list('items', 'Steps', 'step', 'title', [{ ...text('number', 'Number'), half: true }, { ...text('title', 'Title'), half: true }, long('description', 'Text'), media('image', 'Picture or silent video')], () => ({ number: '', title: '', description: '', image: '' }))] },
      { title: 'Who we are', path: 'who_we_are_section', fields: [text('title', 'Title'), long('description', 'Text', 'Leave an empty line between paragraphs'), image('image', 'Main picture', 'Fades into the first gallery photos'), list('stats', 'Numbers', 'number', 'label', [{ ...text('value', 'Number'), half: true }, { ...text('label', 'Label'), half: true }], () => ({ value: '', label: '' })), list('highlights', 'Facts', 'fact', 'title', [text('title', 'Title'), long('description', 'Text')], () => ({ title: '', description: '' }))] },
      { title: 'Timeline', path: 'timeline_section', fields: [text('title', 'Title'), list('items', 'Milestones', 'milestone', 'title', [{ ...text('date', 'When'), half: true }, { ...text('title', 'Title'), half: true }, long('description', 'Text')], () => ({ date: '', title: '', description: '' }))] },
    ],
  },
  {
    id: 'join', label: 'Join us', view: '/join',
    parts: [
      { title: 'Recruitment', path: 'join_section', fields: [{ type: 'toggle', key: 'accepting', label: 'Accept applications', help: 'When off, the form is replaced by a note that applications are closed' }, text('label', 'Line above the title'), text('title', 'Title'), long('description', 'Text'), { ...text('apply_label', 'Button text'), half: true }, { ...text('apply_url', 'Outside form address', 'For example a Google Form. Leave empty to use the form on this website.'), half: true }] },
      { title: 'Open positions', path: 'join_section', fields: [text('positions_title', 'Title'), text('positions_note', 'Note'), list('positions', 'Positions', 'position', 'name', [text('name', 'Sub-team'), { type: 'toggle', key: 'open', label: 'Open for applications' }, long('description', 'Text'), lines('requirements', 'What you look for'), lines('skills', 'Skills')], () => ({ name: '', description: '', skills: [], open: true, requirements: [] }))] },
      { title: 'How to apply', path: 'join_section', fields: [text('steps_title', 'Title'), list('steps', 'Steps', 'step', 'title', [text('title', 'Title'), long('description', 'Text')], () => ({ title: '', description: '' })), text('form_title', 'Form title'), long('form_text', 'Text beside the form')] },
      { title: 'Reasons to join', path: 'join_section', fields: [text('reasons_title', 'Title'), long('reasons_note', 'Text'), list('reasons', 'Reasons', 'reason', 'title', [text('title', 'Title'), long('description', 'Text')], () => ({ title: '', description: '' }))] },
    ],
  },
  {
    id: 'sponsors', label: 'Sponsors', view: '/sponsor',
    parts: [
      { title: 'Sponsor logos', path: 'sponsors_section', fields: [text('title', 'Title'), list('sponsors', 'Sponsors', 'sponsor', 'name', [text('name', 'Name'), image('logo', 'Logo', 'Light lettering on a transparent background: the panel behind it is dark'), text('url', 'Website', 'Optional')], () => ({ name: '', logo: '', url: '' }))] },
      { title: 'Partnership', path: 'sponsors_section', fields: [text('partner_title', 'Title'), long('partner_description', 'Text'), list('benefits', 'Benefits', 'benefit', 'title', [text('title', 'Title'), long('description', 'Text')], () => ({ title: '', description: '' })), list('tiers', 'Levels', 'level', 'name', [{ ...text('name', 'Name'), half: true }, { ...text('badge', 'Badge', 'Optional, for example Most popular'), half: true }, lines('perks', 'What sponsors get')], () => ({ name: '', badge: '', perks: [] })), long('contact_note', 'Text beside the form')] },
      { title: 'Sponsorship packages', path: 'sponsors_section.proposal', fields: [text('packages_title', 'Title'), list('packages', 'Packages', 'package', 'name', [{ ...text('name', 'Name'), half: true }, { ...text('price', 'Price'), half: true }, { ...text('price_usd', 'Price in dollars', 'Optional'), half: true }, lines('perks', 'What sponsors get')], () => ({ name: '', price: '', price_usd: '', perks: [] }))] },
      { title: 'Proposal', path: 'sponsors_section.proposal', fields: [text('title', 'Title'), long('description', 'Text', 'Leave an empty line between paragraphs'), text('partners_title', 'Partnerships title'), long('partners_text', 'Partnerships text'), list('partners', 'Kinds of partner', 'kind', 'title', [text('title', 'Title'), lines('points', 'Points')], () => ({ title: '', points: [] })), text('placements_title', 'Logo placement title'), long('placements_note', 'Logo placement note'), list('placements', 'Logo placements', 'placement', 'title', [text('title', 'Title'), image('image', 'Picture', 'A transparent background looks best')], () => ({ title: '', image: '' })), text('contacts_title', 'Contacts title'), lines('contacts', 'Contacts', 'One name per line, written as on the Team or Advisors page')] },
      { title: 'Budget', path: 'sponsors_section.proposal', fields: [{ type: 'toggle', key: 'show_budget', label: 'Show the budget', help: 'When off, the cost tables and funding plan are hidden' }, text('budget_title', 'Title'), long('budget_note', 'Note'), list('budgets', 'Cost tables', 'table', 'title', [text('title', 'Title'), list('rows', 'Rows', 'row', 'item', [{ ...text('item', 'Item'), half: true }, { ...text('bdt', 'BDT'), half: true }, { ...text('usd', 'USD'), half: true }, { ...text('share', 'Share'), half: true }], () => ({ item: '', bdt: '', usd: '', share: '' })), { ...text('total_bdt', 'Total BDT'), half: true }, { ...text('total_usd', 'Total USD'), half: true }], () => ({ title: '', rows: [], total_bdt: '', total_usd: '' })), text('funding_title', 'Funding title'), list('funding', 'Funding', 'part', 'label', [{ ...text('label', 'Label'), half: true }, { ...text('amount', 'Amount'), half: true }], () => ({ label: '', amount: '' }))] },
    ],
  },
  {
    id: 'site', label: 'Contact & site', view: '/contact',
    parts: [
      { title: 'Contact', path: 'contact_info', fields: [{ ...text('email', 'Email'), half: true }, { ...text('phone', 'Phone'), half: true }, long('address', 'Address'), text('maps_url', 'Google Maps link')] },
      { title: 'Social media', path: 'site_meta.social_links', fields: [text('facebook', 'Facebook'), text('instagram', 'Instagram'), text('youtube', 'YouTube')] },
      { title: 'Name and logo', path: 'site_meta', fields: [{ ...text('brand_name', 'Team name'), half: true }, { ...text('short_name', 'Short name'), half: true }, image('logo_url', 'Round logo'), image('favicon_url', 'Browser tab icon')] },
      { title: 'Footer', path: 'site_meta', fields: [text('tagline', 'Headline'), long('footer_tagline', 'Text'), image('footer_image', 'Picture', 'Wide, at least 1600 pixels across'), { ...text('copyright', 'Copyright line'), half: true }, { ...text('institution', 'University'), half: true }] },
      { title: 'Header', path: 'navigation', fields: [{ type: 'labels', key: 'primary_links', label: 'Menu names' }] },
      { title: 'Legal pages', path: '', fields: [list('legal_pages', 'Pages', 'page', 'title', [text('title', 'Title'), slug('title', '/'), { type: 'markdown', key: 'body', label: 'Text', help: MARKDOWN_HELP }], () => ({ title: '', slug: '', body: '' }))] },
    ],
  },
]
