import { useState } from "react"
import { Navigate } from "react-router"
import { AuthScreen } from "../components/auth/AuthScreen"
import { LoginForm } from "../components/auth/LoginForm"
import { getSession } from "../services/auth/session"

export function Login() {
  // lido só na montagem: o login inicia a sessão e cuida do próprio redirecionamento
  const [initialSession] = useState(getSession)

  if (initialSession?.scope === "full") return <Navigate replace to="/" />
  if (initialSession?.scope === "password-change") return <Navigate replace to="/trocar-senha" />

  return (
    <AuthScreen>
      <LoginForm />
    </AuthScreen>
  )
}
