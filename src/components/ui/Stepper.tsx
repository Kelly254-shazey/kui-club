import { Check } from 'lucide-react'

export interface StepDef {
  id: string
  label: string
}

export function Stepper({ steps, current }: { steps: StepDef[]; current: number }) {
  return (
    <ol className="stepper" aria-label="Progress">
      {steps.map((step, index) => {
        const active = index === current
        const done = index < current
        return (
          <li key={step.id} className="step" data-active={active} data-done={done} aria-current={active ? 'step' : undefined}>
            <span className="step-dot">{done ? <Check size={15} /> : index + 1}</span>
            <span className="step-label">{step.label}</span>
            {index < steps.length - 1 && <span className="step-line" data-done={index < current} aria-hidden="true" />}
          </li>
        )
      })}
    </ol>
  )
}
