// Turns article text into HTML. The app (src/articleText.js in gohayde/ScentBazaarManage) keeps an
// identical copy, so its preview matches the live page. Change both together.
const escapeHtml = text => text.replace(/[&<>"']/g, char => `&#${char.charCodeAt(0)};`)

function inline(text) {
  return escapeHtml(text)
    .replace(/\*\*(.+?)\*\*/g, '<strong>$1</strong>')
    // Only secure web addresses and pages of the site itself become links.
    .replace(/\[([^\]]+)\]\((https:\/\/[^\s)]+|\/(?!\/)[^\s)]*)\)/g, '<a href="$2">$1</a>')
}

const headingId = text => text.toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '')

export function articleHtml(text) {
  const headings = []
  const blocks = text.replace(/\r/g, '').split(/\n\s*\n|\n(?=#{2,3} )|(?<=^#{2,3} .*)\n/m).map(block => block.trim()).filter(Boolean)
  const html = blocks.map(block => {
    const heading = block.match(/^(#{2,3}) (.+)$/)
    if (heading) {
      const level = heading[1].length
      if (level === 3) return `<h3>${inline(heading[2])}</h3>`
      const id = `${headingId(heading[2]) || 'part'}-${headings.length + 1}`
      headings.push({ id, text: heading[2].replace(/\*\*/g, '') })
      return `<h2 id="${id}">${inline(heading[2])}</h2>`
    }
    const lines = block.split('\n')
    for (const [tag, marker] of [['ul', /^\s*[-*] /], ['ol', /^\s*\d+[.)] /]]) {
      const start = lines.findIndex(line => marker.test(line))
      if (start >= 0 && lines.slice(start).every(line => marker.test(line))) {
        const before = start ? `<p>${lines.slice(0, start).map(inline).join('<br>')}</p>` : ''
        return `${before}<${tag}>${lines.slice(start).map(line => `<li>${inline(line.replace(marker, ''))}</li>`).join('')}</${tag}>`
      }
    }
    return `<p>${lines.map(inline).join('<br>')}</p>`
  }).join('\n')
  return { html, headings }
}
