import { CircleAlert } from "lucide-react"
import { cn } from "../../lib/utils"

export const INVALID_CREDENTIALS_MESSAGE = "E-mail ou senha incorretos. Tente novamente."

interface AuthErrorAlertProps {
  id?: string
  message?: string
  className?: string
}

export function AuthErrorAlert({ id, message = INVALID_CREDENTIALS_MESSAGE, className }: AuthErrorAlertProps) {
  return (
    <div
      className={cn("flex w-full min-w-0 items-start gap-2 rounded-[8px] bg-light-danger px-4 py-3 text-danger-primary", className)}
      id={id}
      role="alert"
    >
      <CircleAlert aria-hidden="true" className="mt-px flex-none" size={18} strokeWidth={1.5} />
      <p className="m-0 min-w-0 text-base leading-5 font-medium [overflow-wrap:anywhere]">{message}</p>
    </div>
  )
}
