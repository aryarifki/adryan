// Static site build: renders views/*.dve with DVE into dist/ using data/site.json.
import DVE from '@neabyte/dve'
import { readFileSync, writeFileSync, mkdirSync, rmSync, cpSync, existsSync } from 'node:fs'
import { join, dirname } from 'node:path'
import { fileURLToPath } from 'node:url'

const root = join(dirname(fileURLToPath(import.meta.url)), '..')
const viewsDir = join(root, 'views')
const publicDir = join(root, 'public')
const distDir = join(root, 'dist')

const data = JSON.parse(readFileSync(join(root, 'data', 'site.json'), 'utf8'))
const portfolio = JSON.parse(readFileSync(join(root, 'data', 'portfolio.json'), 'utf8'))

const dve = new DVE({
  resolveInclude: (path) => readFileSync(join(viewsDir, path), 'utf8'),
  onEmit: (event) => {
    if (event.eventKind === 'view:error') {
      console.error(`[dve] ${event.eventName}:`, event.eventError)
    }
  }
})

// Compile + validasi template
function compilePage(name) {
  const source = readFileSync(join(viewsDir, 'pages', `${name}.dve`), 'utf8')
  const compiled = dve.compile(source, name)
  dve.validate(compiled, name)
  return compiled
}

const home = compilePage('home')
const privacy = compilePage('privacy')
const proyek = compilePage('proyek')
const proyekDetail = compilePage('proyek-detail')
const vexy = compilePage('vexy')
const vexyKanal = compilePage('vexy-kanal')
const jaritangan = compilePage('jaritangan-studio')
const skillsPage = compilePage('skills')
const toolsPage = compilePage('tools')
const tentang = compilePage('tentang')

export function build({ quiet = false } = {}) {
  // Bersihkan dan inisialisasi ulang direktori dist/
  rmSync(distDir, { recursive: true, force: true })
  mkdirSync(distDir, { recursive: true })

  const t = data.i18n.en || data.i18n
  const sharedContext = {
    site: data.site,
    socials: data.socials,
    projects: data.projects,
    telemetry: data.telemetry,
    categories: data.categories,
    bento: data.bento,
    values: data.values,
    kseiMutations: data.kseiMutations,
    insights: data.insights,
    newsletter: data.newsletter,
    skills: data.skills,
    experience: data.experience,
    vexyChannels: portfolio.vexyChannels,
    skillsCollections: portfolio.skillsCollections,
    tools: portfolio.tools,
    capabilities: portfolio.capabilities,
    jaritanganLogo: portfolio.jaritanganLogo,
    jaritanganLockup: portfolio.jaritanganLockup,
    heroIllustration: portfolio.heroIllustration,
    radarIllustration: portfolio.radarIllustration,
    lang: 'id',
    base: '/'
  }

  // 1. Render Beranda (home) -> dist/index.html
  const homeHtml = dve.render(
    home,
    {
      ...sharedContext,
      t,
      canonical: `${data.site.url}/`
    },
    'home:id'
  )

  writeFileSync(join(distDir, 'index.html'), homeHtml)
  if (!quiet) console.log(`✓ index.html (${homeHtml.length.toLocaleString()} chars)`)

  // 2. Render Kebijakan Privasi -> dist/privacy/index.html & dist/privacy.html
  const privacyT = {
    ...t,
    title: `Privacy Policy | ${data.site.name}`,
    description: `The official Privacy Policy of avenia.id, the home of projects by Adryan: telemetry transparency, a commitment to user privacy, and compliance with the Indonesian Personal Data Protection Law (PDP Law).`
  }

  const privacyHtml = dve.render(
    privacy,
    {
      ...sharedContext,
      t: privacyT,
      canonical: `${data.site.url}/privacy/`
    },
    'privacy:id'
  )

  mkdirSync(join(distDir, 'privacy'), { recursive: true })
  writeFileSync(join(distDir, 'privacy', 'index.html'), privacyHtml)
  writeFileSync(join(distDir, 'privacy.html'), privacyHtml)

  // Alias bahasa Indonesia: dist/kebijakan-privasi/index.html & dist/kebijakan-privasi.html
  mkdirSync(join(distDir, 'kebijakan-privasi'), { recursive: true })
  writeFileSync(join(distDir, 'kebijakan-privasi', 'index.html'), privacyHtml)
  writeFileSync(join(distDir, 'kebijakan-privasi.html'), privacyHtml)

  if (!quiet) {
    console.log(`✓ privacy/index.html & privacy.html (${privacyHtml.length.toLocaleString()} chars)`)
    console.log(`✓ kebijakan-privasi/index.html & kebijakan-privasi.html`)
  }


  // 3. Halaman portofolio per project (pola studi kasus: indeks + detail per URL)
  const pageRoutes = [
    { route: 'proyek', template: proyek, title: `Proyek & Portofolio | ${data.site.name}`, description: 'Semua proyek Adryan dengan halaman detailnya masing-masing: studio video Vexy, jaritangan.studio, terminal data pasar, legal AI, newsroom, skills, dan tools terbuka.' },
    { route: 'vexy', template: vexy, title: `Vexy — Studio Animasi & 6 Kanal Niche | ${data.site.name}`, description: 'Vexy adalah studio animasi dan dokumenter 62 gaya visual yang menaungi enam kanal niche YouTube: Berkas Warga, Mesin Bantu, Meja Pikiran, Anatomi Pasar, Arsip Waktu, dan Pintu Sunyi.' },
    { route: 'jaritangan-studio', template: jaritangan, title: `jaritangan.studio — Psikologi Uang | ${data.site.name}`, description: 'jaritangan.studio adalah kanal edukasi psikologi uang format maskot dan tipografi kinetik, dengan sistem produksi terbuka berbasis Remotion.' },
    { route: 'skills', template: skillsPage, title: `Skills — Koleksi Skills Video & OpenCode | ${data.site.name}`, description: 'Koleksi skills video dan skills OpenCode/Antigravity yang bisa dipasang dan dipakai sendiri, lengkap dengan cara install dan atribusi sumbernya.' },
    { route: 'tools', template: toolsPage, title: `Tools — Tools Terbuka | ${data.site.name}`, description: 'Tools open source Adryan: studio video, newsroom otomatis, legal AI, crawler data hukum, referensi data pasar, dan modul kernel Android.' },
    { route: 'tentang', template: tentang, title: `Tentang Adryan | ${data.site.name}`, description: 'Tentang Adryan dan bidang kerjanya: studio video, data pasar modal, legal AI, newsroom, agent skills, dan infrastruktur Android.' }
  ]

  const sitemapUrls = [`${data.site.url}/`, `${data.site.url}/privacy/`]

  for (const page of pageRoutes) {
    const html = dve.render(
      page.template,
      { ...sharedContext, t: { ...t, title: page.title, description: page.description }, canonical: `${data.site.url}/${page.route}/` },
      `${page.route}:id`
    )
    mkdirSync(join(distDir, page.route), { recursive: true })
    writeFileSync(join(distDir, page.route, 'index.html'), html)
    writeFileSync(join(distDir, `${page.route}.html`), html)
    sitemapUrls.push(`${data.site.url}/${page.route}/`)
    if (!quiet) console.log(`✓ ${page.route}/index.html (${html.length.toLocaleString()} chars)`)
  }

  // 4. Detail tiap project platform: /proyek/<slug>/
  for (const project of data.projects) {
    const html = dve.render(
      proyekDetail,
      {
        ...sharedContext,
        project,
        t: { ...t, title: `${project.name} | ${data.site.name}`, description: project.summary },
        canonical: `${data.site.url}/proyek/${project.slug}/`
      },
      `proyek-${project.slug}:id`
    )
    mkdirSync(join(distDir, 'proyek', project.slug), { recursive: true })
    writeFileSync(join(distDir, 'proyek', project.slug, 'index.html'), html)
    sitemapUrls.push(`${data.site.url}/proyek/${project.slug}/`)
    if (!quiet) console.log(`✓ proyek/${project.slug}/index.html`)
  }

  // 5. Detail tiap kanal Vexy: /vexy/<kanal>/
  for (const channel of portfolio.vexyChannels) {
    const html = dve.render(
      vexyKanal,
      {
        ...sharedContext,
        channel,
        t: { ...t, title: `${channel.name} — Kanal Vexy | ${data.site.name}`, description: channel.desc },
        canonical: `${data.site.url}/vexy/${channel.slug}/`
      },
      `vexy-${channel.slug}:id`
    )
    mkdirSync(join(distDir, 'vexy', channel.slug), { recursive: true })
    writeFileSync(join(distDir, 'vexy', channel.slug, 'index.html'), html)
    sitemapUrls.push(`${data.site.url}/vexy/${channel.slug}/`)
    if (!quiet) console.log(`✓ vexy/${channel.slug}/index.html`)
  }

  // 6. llms.txt + sitemap.xml: indeks mesin atas seluruh halaman
  const llms = [
    '# avenia.id — Projects by Adryan',
    '',
    '## Projects',
    `- [Vexy](${data.site.url}/vexy/): Studio animasi dan dokumenter 62 gaya visual dengan enam kanal niche YouTube.`,
    ...portfolio.vexyChannels.map((c) => `- [${c.name}](${data.site.url}/vexy/${c.slug}/): ${c.desc}`),
    `- [jaritangan.studio](${data.site.url}/jaritangan-studio/): Kanal edukasi psikologi uang format maskot dan tipografi kinetik.`,
    ...data.projects.map((p) => `- [${p.name}](${data.site.url}/proyek/${p.slug}/): ${p.summary}`),
    '',
    '## Skills & Tools',
    `- [Skills](${data.site.url}/skills/): Koleksi skills video dan OpenCode/Antigravity siap pasang.`,
    `- [Tools](${data.site.url}/tools/): Tools open source Adryan di GitHub.`,
    '',
    '## Pages',
    `- [Tentang](${data.site.url}/tentang/): Tentang Adryan dan bidang kerjanya.`,
    `- [Privacy Policy](${data.site.url}/privacy/): Kebijakan privasi avenia.id.`,
    ''
  ].join('\n')
  writeFileSync(join(distDir, 'llms.txt'), llms)

  const sitemap = [
    '<?xml version="1.0" encoding="UTF-8"?>',
    '<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">',
    ...sitemapUrls.map((u) => `  <url><loc>${u}</loc></url>`),
    '</urlset>',
    ''
  ].join('\n')
  writeFileSync(join(distDir, 'sitemap.xml'), sitemap)
  if (!quiet) console.log('✓ llms.txt & sitemap.xml')

  // Salin file aset statis & berkas wajib GitHub Pages
  if (existsSync(publicDir)) {
    cpSync(publicDir, distDir, { recursive: true })
  }

  const cname = join(root, 'CNAME')
  if (existsSync(cname)) {
    cpSync(cname, join(distDir, 'CNAME'))
  }

  // Mencegah Jekyll menimpa atau mengabaikan folder aset
  writeFileSync(join(distDir, '.nojekyll'), '')

  if (!quiet) console.log('✓ assets copied → dist/')
}

if (process.argv[1] === fileURLToPath(import.meta.url)) {
  build()
}
