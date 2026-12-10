import { useImperativeHandle, useRef } from 'react'

// Six single-digit boxes: auto-advance, backspace, arrow keys and paste all work.
// `code` is an array of 6 strings; `onChange` receives the new array.
// A parent can pass `ref` and call ref.current.focus() to focus the first box.
export default function CodeInput({ code, onChange, ref }) {
  const inputs = useRef([])
  useImperativeHandle(ref, () => ({ focus: () => inputs.current[0]?.focus() }))

  const setDigit = (i, value) => {
    const digit = value.replace(/\D/g, '').slice(-1)
    const next = [...code]
    next[i] = digit
    onChange(next)
    if (digit && i < 5) inputs.current[i + 1]?.focus()
  }

  const handleKeyDown = (i, e) => {
    if (e.key === 'Backspace' && !code[i] && i > 0) inputs.current[i - 1]?.focus()
    if (e.key === 'ArrowLeft' && i > 0) inputs.current[i - 1]?.focus()
    if (e.key === 'ArrowRight' && i < 5) inputs.current[i + 1]?.focus()
  }

  const handlePaste = (e) => {
    const pasted = e.clipboardData.getData('text').replace(/\D/g, '').slice(0, 6)
    if (!pasted) return
    e.preventDefault()
    const next = ['', '', '', '', '', '']
    pasted.split('').forEach((d, idx) => (next[idx] = d))
    onChange(next)
    inputs.current[Math.min(pasted.length, 5)]?.focus()
  }

  return (
    <div className="code-row" onPaste={handlePaste}>
      {code.map((digit, i) => (
        <span key={i} className="code-cell">
          {i === 3 && <span className="code-dash">–</span>}
          <input
            ref={(el) => (inputs.current[i] = el)}
            className="code-box"
            type="text"
            inputMode="numeric"
            maxLength={1}
            value={digit}
            onChange={(e) => setDigit(i, e.target.value)}
            onKeyDown={(e) => handleKeyDown(i, e)}
            aria-label={`Digit ${i + 1}`}
          />
        </span>
      ))}
    </div>
  )
}
