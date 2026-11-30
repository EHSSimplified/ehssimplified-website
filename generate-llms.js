// Rebuilds the "Pages" and "Blog Posts" sections of llms.txt on every deploy,
// so new posts can never be left out. Everything else in llms.txt (summary,
// pricing, contact) is kept exactly as written — edit those parts by hand.
const fs = require('fs');
const path = require('path');

const BASE_URL = 'https://www.ehssimplified.com';
const POSTS_DIR = path.join(__dirname, '_posts');
const FILE = path.join(__dirname, 'llms.txt');

// Same clean URLs the sitemap uses
const pages = [
  ['Homepage', '/'],
  ['Free EHS Gap Assessment (6 minutes)', '/gap-assessment'],
  ['Plans & Pricing', '/plans'],
  ['FAQ', '/faq'],
  ['Who It\'s For', '/industries'],
  ['Client Testimonials', '/testimonials'],
  ['Safety Resources & Blog', '/blog'],
  ['About Aaron Leff, CSP', '/about'],
];

function titleOf(file) {
  const text = fs.readFileSync(path.join(POSTS_DIR, file), 'utf8');
  const fm = text.match(/^---\s*\n([\s\S]*?)\n---/);
  // Title may wrap onto indented continuation lines (YAML folded scalar)
  const line = fm && fm[1].match(/^title:[ \t]*(.*(?:\n[ \t]+.*)*)/m);
  if (!line) return file.replace(/\.md$/, '');
  return line[1].replace(/\s*\n\s*/g, ' ').trim()
    .replace(/^["']|["']$/g, '').replace(/\\"/g, '"');
}

const posts = fs.existsSync(POSTS_DIR)
  ? fs.readdirSync(POSTS_DIR).filter(f => f.endsWith('.md')).sort().reverse()
  : [];

const pagesBlock = '## Pages\n' +
  pages.map(([name, loc]) => `- ${name}: ${BASE_URL}${loc}`).join('\n') + '\n';
const postsBlock = '## Blog Posts\n' +
  posts.map(f => `- [${titleOf(f)}](${BASE_URL}/blog/${f.replace(/\.md$/, '')})`).join('\n') + '\n';

let text = fs.readFileSync(FILE, 'utf8');

// Replace a "## Heading" section up to the next "## " heading (or end of file)
function replaceSection(src, heading, block) {
  const re = new RegExp(`## ${heading}\\n[\\s\\S]*?(?=\\n## |$)`);
  if (!re.test(src)) throw new Error(`llms.txt is missing its "## ${heading}" section`);
  return src.replace(re, block.trimEnd() + '\n');
}
text = replaceSection(text, 'Pages', pagesBlock);
text = replaceSection(text, 'Blog Posts', postsBlock);

// One "Last updated" line right under the summary quote
const today = new Date().toISOString().split('T')[0];
text = text.replace(/^Last updated: .*\n\n?/m, '');
text = text.replace(/^(> .+\n)/m, `$1\nLast updated: ${today}\n`);

fs.writeFileSync(FILE, text);
console.log(`✅ llms.txt generated with ${pages.length} pages and ${posts.length} blog posts.`);
