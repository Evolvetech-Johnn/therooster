const MESSAGES = {
  invalid_credentials: "E-mail ou senha incorretos.",
  email_not_confirmed: "Confirme seu e-mail pelo link que enviamos antes de entrar.",
  user_already_exists: "Já existe uma conta com este e-mail.",
  weak_password: "Senha fraca. Use uma senha mais longa.",
  same_password: "A nova senha precisa ser diferente da anterior.",
  over_email_send_rate_limit: "Muitas tentativas. Aguarde alguns minutos.",
  over_request_rate_limit: "Muitas tentativas. Aguarde alguns minutos.",
};

export const getAuthMessage = (error) =>
  MESSAGES[error?.code] || "Não foi possível concluir. Tente novamente.";
