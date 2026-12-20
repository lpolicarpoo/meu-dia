// Monta os e-mails do Meu Dia em supabase/templates/. Rode com: node scripts/email.mjs
// Depois, cole cada arquivo em Supabase → Authentication → Emails. A arte do topo fica em email/ e é servida pelo site.
// Não use o nome da pessoa aqui: ele é digitado por quem se cadastra e poderia levar texto estranho a outro e-mail.
import { writeFileSync, mkdirSync } from 'node:fs';
const SITE = 'https://lpolicarpoo.github.io/meu-dia/';
const URL_ = '{{ .ConfirmationURL }}';
const SANS = `'Nunito Sans',-apple-system,'Segoe UI',Roboto,Arial,sans-serif`, SERIF = `Fraunces,Georgia,'Times New Roman',serif`;
const p = (t) => `<p class="ink" style="margin:0 0 16px;font:17px/1.6 ${SANS};color:#1b1d33">${t}</p>`;
const btn = (t) => `<table role="presentation" cellpadding="0" cellspacing="0" style="margin:26px 0"><tr><td bgcolor="#3346a8" style="background:#3346a8;border-radius:14px"><a href="${URL_}" style="display:inline-block;padding:16px 30px;font:bold 18px/1.2 ${SANS};color:#ffffff;text-decoration:none;border-radius:14px">${t}</a></td></tr></table>`;
const link = `<p class="mut" style="margin:0;font:14px/1.5 ${SANS};color:#585c7c">O botão não abriu? <a class="lk" href="${URL_}" style="color:#3346a8">Use este link</a>.</p>`;
const code = `<table role="presentation" cellpadding="0" cellspacing="0" style="margin:24px 0"><tr><td class="soft" bgcolor="#e9ebf8" style="background:#e9ebf8;border-radius:14px;padding:18px 28px"><span class="lk" style="font:bold 30px/1.2 'Courier New',monospace;letter-spacing:6px;color:#2d3c9c">{{ .Token }}</span></td></tr></table>`;
const dot = (c, t, d) => `<tr><td width="34" valign="top" style="padding:8px 0"><div style="width:22px;height:16px;margin-top:5px;border-radius:50%;background:${c};font-size:0;line-height:0">&nbsp;</div></td><td class="ink" style="padding:8px 0;font:16px/1.5 ${SANS};color:#1b1d33"><b>${t}</b><br><span class="mut" style="color:#585c7c">${d}</span></td></tr>`;
const tour = `<table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="margin:28px 0 0"><tr><td class="soft" bgcolor="#f3f4fb" style="background:#f3f4fb;border-radius:18px;padding:22px 22px 14px"><h2 class="ink" style="margin:0 0 8px;font:600 21px/1.2 ${SERIF};color:#1b1d33">O que te espera</h2><table role="presentation" width="100%" cellpadding="0" cellspacing="0">${
  dot('#f6b89a', 'Uma âncora por dia', 'Uma coisa só, pequena, já faz o dia valer.')}${
  dot('#f2c14e', 'Foco em uma coisa de cada vez', 'Sem lista gigante e sem cobrança.')}${
  dot('#2f9aa8', 'Um botão para quando travar', 'Se a ansiedade bater, ele te ajuda a respirar.')}</table></td></tr></table>`;

const page = (pre, h, body, foot) => `<!DOCTYPE html>
<html lang="pt-BR"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><meta name="color-scheme" content="light dark"><meta name="supported-color-schemes" content="light dark">
<style>@media(prefers-color-scheme:dark){.bg{background:#11142a!important}.card{background:#1a1e3a!important}.soft{background:#232850!important}.ink{color:#eef0fb!important}.mut{color:#a9aecb!important}.lk{color:#9aa8ff!important}}@media(max-width:480px){.pad{padding:28px 22px 30px!important}}</style></head>
<body class="bg" style="margin:0;padding:0;background:#e9ebf8">
<div style="display:none;max-height:0;overflow:hidden;opacity:0">${pre}</div>
<table class="bg" role="presentation" width="100%" cellpadding="0" cellspacing="0" bgcolor="#e9ebf8" style="background:#e9ebf8"><tr><td align="center" style="padding:24px 12px">
<table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="max-width:560px;width:100%">
<tr><td bgcolor="#2d3c9c" style="background:#2d3c9c;border-radius:22px 22px 0 0;overflow:hidden"><a href="${SITE}" style="text-decoration:none"><img src="${SITE}email/topo-1.png" width="560" alt="Meu Dia" style="display:block;width:100%;height:auto;border:0;border-radius:22px 22px 0 0;font:600 34px/2.6 ${SERIF};color:#ffffff;text-align:center"></a></td></tr>
<tr><td class="card pad" bgcolor="#ffffff" style="background:#ffffff;border-radius:0 0 22px 22px;padding:36px 36px 38px">
<h1 class="ink" style="margin:0 0 14px;font:600 30px/1.15 ${SERIF};color:#1b1d33">${h}</h1>
${body}
</td></tr>
<tr><td class="mut" align="center" style="padding:22px 18px 8px;font:13px/1.6 ${SANS};color:#585c7c">${foot}<br><a class="lk" href="${SITE}" style="color:#3346a8">Abrir o Meu Dia</a> &nbsp;·&nbsp; <a class="lk" href="${SITE}privacidade.html" style="color:#3346a8">Privacidade</a></td></tr>
</table></td></tr></table></body></html>
`;

export const T = {
  'confirm-sign-up': ['Confirme seu e-mail no Meu Dia', page('Falta só um toque para começar.', 'Que bom ter você aqui!', p('Falta só um toque para o seu espaço ficar pronto: confirme que este e-mail é seu.') + btn('Confirmar meu e-mail') + link + tour, 'Não criou uma conta no Meu Dia? Pode ignorar esta mensagem com tranquilidade.')],
  'reset-password': ['Crie uma nova senha no Meu Dia', page('Escolha uma senha nova e volte para o seu dia.', 'Vamos criar uma senha nova', p('Esquecer senha acontece com todo mundo. Toque no botão, escolha uma nova e volte para o seu dia.') + btn('Criar nova senha') + link, 'Não foi você que pediu? É só ignorar: sua senha continua a mesma.')],
  'magic-link-or-otp': ['Seu acesso ao Meu Dia', page('Seu link para entrar está aqui.', 'Sua entrada está pronta', p('Toque no botão para entrar na sua conta:') + btn('Entrar no Meu Dia') + p('Se preferir, use este código:') + code + link, 'Não pediu este acesso? Pode ignorar esta mensagem.')],
  'change-email-address': ['Confirme seu novo e-mail no Meu Dia', page('Confirme a troca do seu e-mail.', 'Trocar seu e-mail', p('Você pediu para trocar o e-mail da sua conta de <b>{{ .Email }}</b> para <b>{{ .NewEmail }}</b>.') + p('Se está certo, é só confirmar:') + btn('Confirmar novo e-mail') + link, 'Não foi você que pediu? Ignore esta mensagem e nada muda.')],
  'invite-user': ['Convite para o Meu Dia', page('Um jeito gentil de organizar o dia.', 'Você recebeu um convite', p('Alguém quer dividir com você o Meu Dia, um jeito gentil de organizar o dia para quem tem TDAH ou ansiedade.') + btn('Aceitar convite') + link + tour, 'Não esperava este convite? Pode ignorar esta mensagem.')],
  'reauthentication': ['Seu código de confirmação do Meu Dia', page('Use este código para continuar.', 'Só para saber que é você', p('Digite este código no Meu Dia para continuar:') + code, 'Não foi você? Ignore esta mensagem e, por segurança, troque sua senha.')],
};
mkdirSync('supabase/templates', { recursive: true });
for (const [k, [s, h]] of Object.entries(T)) writeFileSync(`supabase/templates/${k}.html`, h);
writeFileSync('supabase/templates/assuntos.json', JSON.stringify(Object.fromEntries(Object.entries(T).map(([k, v]) => [k, v[0]])), null, 2) + '\n');
