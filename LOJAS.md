# Publicar o Meu Dia nas lojas

O que já está pronto no código:

- [x] Projetos Android (`android/`) e iPhone (`ios/`), com o identificador `io.github.lpolicarpoo.meudia`
- [x] Ícones e telas de abertura (`assets/`, gerados por `scripts/make-icons.py`)
- [x] Lembretes agendados no próprio aparelho (não dependem do web push)
- [x] Ditado nativo, com os textos de permissão de microfone e de reconhecimento de voz
- [x] Login com Google pelo navegador do sistema e "Continuar com Apple" no iPhone
- [x] Excluir conta dentro do app, Política de Privacidade e Termos de Uso
- [x] Linguagem neutra (sem "ansiosa/travada") e categorias genéricas para contas novas
- [x] Dados de saúde fora do backup do Google (Android) e criptografia declarada como isenta (iPhone)
- [x] Batimentos do relógio, opcional: Apple Watch pelo app Saúde (`ios/App/App/HeartPlugin.swift`) e relógios Android pelo Health Connect (`HeartPlugin.kt`)
- [x] Segurança: só roda script do próprio app (CSP), dados importados são conferidos, dois aparelhos não apagam um ao outro, sair limpa o aparelho
- [x] Somente iPhone (sem iPad) e só na vertical: menos telas de captura para enviar

## 1. Ferramentas (uma vez)

1. Instale o **Xcode** pela App Store do Mac. Depois abra uma vez e aceite a licença.
2. Instale o **Android Studio** (developer.android.com/studio). Ele traz o Java e o SDK.
3. Nesta pasta: `npm install`.

### Testar no seu iPhone com conta Apple gratuita

O modo *Debug* (botão ▶ do Xcode) gera o **Meu Dia teste**, com identificador próprio e sem "Continuar com Apple", que a conta gratuita não permite. O modo *Release* (*Archive*) gera o app das lojas. Com conta gratuita, o app de teste para de abrir após 7 dias: é só instalar de novo.

## 2. Contas

| Loja | Custo | Onde |
|---|---|---|
| Apple Developer Program | US$ 99/ano | developer.apple.com/programs |
| Google Play Console | US$ 25, uma vez | play.google.com/console |

> **Google Play, conta pessoal:** antes da produção, é obrigatório um **teste fechado com 12 pessoas por 14 dias seguidos**.

## 3. Supabase (produção)

- [ ] Passar o projeto para o **plano Pro** (US$ 25/mês). No plano grátis, o projeto pausa após 7 dias sem uso.
- [ ] **E-mails de verdade** (recuperar senha): Authentication → Emails → SMTP Settings, com um serviço como o Resend. A revisão das lojas testa isso.
- [ ] **Confirmar e-mail no cadastro:** depois do SMTP, ligue Authentication → Sign In / Providers → Email → *Confirm email*. Hoje está desligado: alguém pode criar conta com o e-mail de outra pessoa.
- [ ] **Senhas:** no mesmo lugar, mínimo de **8** caracteres (o app já pede 8; o servidor ainda aceita 6) e, no plano Pro, ligue *Prevent use of leaked passwords*.
- [x] Endereço de volta do app (`io.github.lpolicarpoo.meudia://auth`) já está liberado em URL Configuration.

## 4. Login com Google

- [x] Ativo no site e no iPhone (testado em 12/12/2026). Projeto `meu-dia-517504` no Google Cloud, cliente "Meu Dia" do tipo Aplicativo da Web, publicado para qualquer conta Google.
- Se precisar refazer: origem `https://lpolicarpoo.github.io`, retorno `https://fkdlscqbkguiltywokew.supabase.co/auth/v1/callback`, e as chaves ficam em Supabase → Authentication → Sign In / Providers → Google.

## 5. Login com Apple (exigido pela Apple porque o app tem Google)

1. Em developer.apple.com → Identifiers, crie o App ID `io.github.lpolicarpoo.meudia` com **Sign in with Apple** e **HealthKit** (com *Background Delivery*) marcados.
2. No Supabase → Providers → Apple, ative e coloque `io.github.lpolicarpoo.meudia` em **Client IDs**. Para o login nativo no iPhone, não precisa de chave secreta.

## 6. Gerar e enviar

**iPhone**
1. `npm run ios`. No Xcode, em *Signing & Capabilities*, escolha o seu time e confira se "Sign in with Apple" aparece.
2. Rode num iPhone de verdade e teste: batimentos com o Apple Watch, lembretes, "Falar", login com Apple e Google.
3. *Product → Archive → Distribute App → App Store Connect*.

**Android**
1. `npm run android`. No Android Studio, use *Build → Generate Signed App Bundle* para gerar o `.aab`.
2. Guarde a chave de assinatura (keystore) num lugar seguro: sem ela, não dá para atualizar o app.
3. Envie o `.aab` para o teste fechado no Play Console.

## 7. Página na loja

- [ ] **Nome:** pesquise antes se "Meu Dia" já existe; um subtítulo ajuda (ex.: "Meu Dia: calma e foco").
- [ ] **E-mail de contato** em `privacidade.html` e `termos.html` (hoje aponta para a página do GitHub).
- [ ] **Capturas de tela:** iPhone 6,9" (1320×2868) e Android (pelo menos 2), mais a imagem de destaque do Google (1024×500).
- [ ] **Categoria:** Saúde e fitness, ou Produtividade. Evite prometer tratamento: descreva como organização e bem-estar.
- [ ] **Formulários de privacidade:**
  - Apple (App Privacy): e-mail, nome, dados de saúde (energia, ansiedade, sono), conteúdo do usuário (tarefas). Tudo ligado à conta, nada usado para rastreamento.
  - Google (Data safety): os mesmos dados, criptografados em trânsito; a pessoa pode pedir exclusão dentro do app.
  - Batimentos, passos e exercícios: são lidos e usados só no aparelho, nunca enviados. Na Apple, dado que não sai do aparelho não conta como coletado; nas notas para a revisão, explique onde ligar a função (O que eu fiz → Ajustes).
  - Google (Health apps declaration): app de bem-estar, não é dispositivo médico. Declare o uso do **Health Connect** (batimentos, repouso, passos, exercícios) e o motivo de cada um; a aprovação é obrigatória antes de publicar.
- [ ] **Classificação etária:** responda os questionários; o app cita ansiedade e o CVV, mas não tem conteúdo impróprio.
- [ ] **Conta de demonstração para a revisão da Apple:** crie uma conta de teste e informe e-mail e senha em *App Review Information*.

## Atualizar o app depois

Mudanças no `index.html` e no `app.js` vão para o site na hora (GitHub Pages). Para os apps: `npm run sync`, aumente a versão (Xcode: *Version/Build*; Android: `versionCode`/`versionName` em `android/app/build.gradle`) e envie de novo.
