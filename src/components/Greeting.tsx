import { greeting } from '../lib/time'
import { seasonGreeting } from '../winter/season'

export function Greeting({ now }: { now: Date }) {
  return (
    <h1 className="text-[35px] lg:text-[30px] leading-[1.15] tracking-[-.01em] font-normal">
      {seasonGreeting(now, greeting(now))}<br />make today<br /><span className="font-semibold text-success">Productive</span>
    </h1>
  )
}
