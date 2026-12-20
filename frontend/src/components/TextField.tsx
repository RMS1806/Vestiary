import type { InputHTMLAttributes } from 'react'
import { useId } from 'react'

type TextFieldProps = InputHTMLAttributes<HTMLInputElement> & {
  label: string
}

export function TextField({ label, id, className = '', ...props }: TextFieldProps) {
  const generatedId = useId()
  const inputId = id ?? generatedId

  return (
    <div className="flex flex-col gap-2">
      <label htmlFor={inputId} className="text-[12px] font-semibold uppercase tracking-[0.12em] text-ink-soft">
        {label}
      </label>
      <input
        id={inputId}
        className={`border-b-2 border-ink bg-transparent py-2 text-[17px] text-ink outline-none focus:border-oxblood ${className}`}
        {...props}
      />
    </div>
  )
}
