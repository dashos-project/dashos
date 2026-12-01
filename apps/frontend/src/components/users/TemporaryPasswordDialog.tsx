import { KeyRound } from "lucide-react"
import { CopyButton } from "../CopyButton"
import { Dialog, DialogContent, DialogTitle } from "../ui/dialog"
import { primaryActionClasses } from "../ui/form-actions"

interface TemporaryPasswordDialogProps {
  credentials: { name: string, email: string, password: string } | null
  onClose: () => void
}

export function TemporaryPasswordDialog({ credentials, onClose }: TemporaryPasswordDialogProps) {
  return (
    <Dialog onOpenChange={(open) => { if (!open) onClose() }} open={credentials !== null}>
      <DialogContent
        aria-describedby="temporary-password-description"
        className="max-w-[520px] gap-6 rounded-2xl bg-white p-5 shadow-[0_8px_24px_rgb(0_27_72_/_12%)] min-[768px]:rounded-[20px] min-[768px]:p-6"
        onInteractOutside={(event) => event.preventDefault()}
      >
        {credentials && (
          <>
            <div className="flex min-w-0 flex-col gap-3">
              <DialogTitle className="m-0 text-xl leading-[26px] font-semibold text-stratus-blue-primary">Usuário cadastrado!</DialogTitle>
              <p className="m-0 text-sm leading-5 text-soft-black [overflow-wrap:anywhere]" id="temporary-password-description">
                Repasse a senha temporária abaixo para <strong className="font-semibold">{credentials.name}</strong> ({credentials.email}).
                No primeiro acesso, será obrigatório definir uma nova senha.
              </p>
            </div>

            <div className="flex min-w-0 items-center gap-3 rounded-[8px] border-[0.8px] border-light-gray-badge bg-light-gray-primary px-4 py-3">
              <KeyRound aria-hidden="true" className="flex-none text-regal-blue-primary" size={20} strokeWidth={1.6} />
              <div className="flex min-w-0 flex-1 flex-col gap-0.5">
                <span className="text-xs font-medium text-stratus-blue-primary">Senha temporária</span>
                <code className="text-base font-semibold text-soft-black [overflow-wrap:anywhere]">{credentials.password}</code>
              </div>
              <CopyButton label="Copiar senha temporária" value={credentials.password} />
            </div>

            <p className="m-0 text-[13px] leading-[18px] text-dark-gray-badge">
              Por segurança, esta senha não será exibida novamente.
            </p>

            <div className="flex justify-end">
              <button className={primaryActionClasses} onClick={onClose} type="button">Concluir</button>
            </div>
          </>
        )}
      </DialogContent>
    </Dialog>
  )
}
