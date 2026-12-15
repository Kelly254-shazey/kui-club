import { useState } from 'react'
import { X } from 'lucide-react'

export function TagInput({
  value,
  onChange,
  placeholder = 'Type and press Enter…',
  id,
}: {
  value: string[]
  onChange: (next: string[]) => void
  placeholder?: string
  id?: string
}) {
  const [input, setInput] = useState('')

  const add = (raw: string) => {
    const tag = raw.trim().replace(/,$/, '')
    if (!tag) return
    if (value.some((v) => v.toLowerCase() === tag.toLowerCase())) {
      setInput('')
      return
    }
    onChange([...value, tag])
    setInput('')
  }

  const onKeyDown = (event: React.KeyboardEvent<HTMLInputElement>) => {
    if (event.key === 'Enter' || event.key === ',') {
      event.preventDefault()
      add(input)
    } else if (event.key === 'Backspace' && !input && value.length > 0) {
      onChange(value.slice(0, -1))
    }
  }

  return (
    <div className="tag-input">
      {value.map((tag) => (
        <span key={tag} className="tag tag-removable">
          {tag}
          <button
            type="button"
            onClick={() => onChange(value.filter((t) => t !== tag))}
            aria-label={`Remove ${tag}`}
          >
            <X size={11} />
          </button>
        </span>
      ))}
      <input
        id={id}
        className="tag-input-field"
        value={input}
        onChange={(e) => setInput(e.target.value)}
        onKeyDown={onKeyDown}
        onBlur={() => add(input)}
        placeholder={value.length === 0 ? placeholder : ''}
        aria-label={placeholder}
      />
    </div>
  )
}
