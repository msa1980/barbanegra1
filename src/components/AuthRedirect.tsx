interface AuthRedirectProps {
  children: React.ReactNode;
}

export default function AuthRedirect({ children }: AuthRedirectProps) {
  // Removido o redirecionamento automático para permitir que a LandingPage seja sempre carregada
  return <>{children}</>;
}