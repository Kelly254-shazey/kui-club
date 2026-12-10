import type { ReactNode } from 'react'
import { cn } from './cn'

/**
 * Tiny, safe Markdown renderer.
 * No raw HTML is ever rendered — user content stays text.
 */
export function MarkdownView({ content, className }: { content: string; className?: string }) {
  const blocks = content.split(/\n{2,}/)
  return (
    <div className={cn('markdown', className)}>
      {blocks.map((block, index) => renderBlock(block, index))}
    </div>
  )
}

function renderBlock(block: string, key: number): ReactNode {
  const trimmed = block.trim()
  if (!trimmed) return null

  if (trimmed.startsWith('```')) {
    const lines = trimmed.replace(/^```/, '').replace(/```$/, '').split('\n')
    const maybeLang = lines[0]?.trim()
    const lang = maybeLang && !maybeLang.includes(' ') ? maybeLang : ''
    const code = (lang ? lines.slice(1) : lines).join('\n').trim()
    return (
      <pre key={key} data-lang={lang || undefined}>
        <code>{code}</code>
      </pre>
    )
  }

  if (trimmed.startsWith('### ')) {
    return <h3 key={key}>{renderInline(trimmed.slice(4), `${key}-h`)}</h3>
  }
  if (trimmed.startsWith('## ')) {
    return <h3 key={key}>{renderInline(trimmed.slice(3), `${key}-h`)}</h3>
  }

  const lines = trimmed.split('\n')
  if (lines.every((line) => line.trim().startsWith('- '))) {
    return (
      <ul key={key}>
        {lines.map((line, i) => (
          <li key={i}>{renderInline(line.replace(/^\s*-\s*/, ''), `${key}-li-${i}`)}</li>
        ))}
      </ul>
    )
  }

  return <p key={key}>{renderInline(trimmed, `${key}-p`)}</p>
}

function renderInline(text: string, keyPrefix: string): ReactNode[] {
  const regex = /(\*\*[^*]+\*\*|`[^`]+`|\[[^\]]+\]\([^)]+\))/g
  const out: ReactNode[] = []
  let lastIndex = 0
  let match: RegExpExecArray | null
  let i = 0
  while ((match = regex.exec(text)) !== null) {
    if (match.index > lastIndex) out.push(text.slice(lastIndex, match.index))
    const token = match[0]
    if (token.startsWith('**')) {
      out.push(<strong key={`${keyPrefix}-b-${i}`}>{token.slice(2, -2)}</strong>)
    } else if (token.startsWith('`')) {
      out.push(<code key={`${keyPrefix}-c-${i}`}>{token.slice(1, -1)}</code>)
    } else {
      const label = token.slice(1, token.indexOf(']'))
      const url = token.slice(token.indexOf('](') + 2, -1)
      const safe = /^(https?:\/\/|\/)/.test(url)
      out.push(
        <a
          key={`${keyPrefix}-a-${i}`}
          href={safe ? url : '#'}
          target={safe && url.startsWith('http') ? '_blank' : undefined}
          rel="noopener noreferrer"
        >
          {label}
        </a>,
      )
    }
    lastIndex = match.index + token.length
    i += 1
  }
  if (lastIndex < text.length) out.push(text.slice(lastIndex))
  return out
}
