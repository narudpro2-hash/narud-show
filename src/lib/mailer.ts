// Envio de e-mail plugável. Sem provedor configurado, o link é registrado no
// log do servidor (útil em desenvolvimento).

export type MailDelivery = "sent" | "logged";

type PasswordResetEmail = {
  to: string;
  resetUrl: string;
};

function resetEmailHtml(resetUrl: string): string {
  return `<!doctype html>
<html lang="pt-BR">
  <body style="margin:0;background:#07070d;color:#e2e8f0;font-family:Arial,Helvetica,sans-serif;padding:32px 16px">
    <div style="max-width:480px;margin:0 auto;background:#13131f;border:1px solid rgba(255,255,255,0.1);border-radius:20px;padding:28px">
      <p style="margin:0;font-size:12px;letter-spacing:2px;text-transform:uppercase;color:#ffc857">NaruD Show</p>
      <h1 style="margin:12px 0 8px;font-size:22px;color:#ffffff">Redefinir sua senha</h1>
      <p style="margin:0 0 20px;font-size:14px;line-height:1.6;color:#94a3b8">
        Recebemos um pedido para redefinir a senha da sua conta. O link vale por 1 hora.
      </p>
      <a href="${resetUrl}" style="display:inline-block;background:#ffc857;color:#07070d;font-weight:bold;text-decoration:none;padding:12px 20px;border-radius:12px;font-size:14px">
        Redefinir senha
      </a>
      <p style="margin:20px 0 0;font-size:12px;line-height:1.6;color:#64748b">
        Se você não pediu isso, ignore este e-mail: sua senha continua a mesma.
      </p>
    </div>
  </body>
</html>`;
}

/**
 * Envia o e-mail de redefinição.
 * Com `RESEND_API_KEY` configurada usa a API do Resend; sem ela, registra o
 * link no log do servidor e retorna "logged".
 */
export async function sendPasswordResetEmail({
  to,
  resetUrl,
}: PasswordResetEmail): Promise<MailDelivery> {
  const apiKey = process.env.RESEND_API_KEY;
  const from = process.env.EMAIL_FROM ?? "NaruD Show <onboarding@resend.dev>";

  if (!apiKey) {
    console.info(
      `[NaruD Show] Redefinição de senha para ${to}: ${resetUrl}`,
    );
    return "logged";
  }

  try {
    const response = await fetch("https://api.resend.com/emails", {
      method: "POST",
      headers: {
        Authorization: `Bearer ${apiKey}`,
        "Content-Type": "application/json",
      },
      body: JSON.stringify({
        from,
        to: [to],
        subject: "Redefinição de senha · NaruD Show",
        html: resetEmailHtml(resetUrl),
      }),
    });

    if (!response.ok) {
      console.error(
        `[NaruD Show] Falha ao enviar e-mail (HTTP ${response.status}). Link: ${resetUrl}`,
      );
      return "logged";
    }
    return "sent";
  } catch (error) {
    console.error(
      "[NaruD Show] Falha ao enviar e-mail:",
      error,
      `Link: ${resetUrl}`,
    );
    return "logged";
  }
}
