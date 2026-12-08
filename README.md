# Meu Dia

Um organizador de tarefas gentil para quem tem TDAH e ansiedade: check-in de energia pela manhã, uma âncora por dia, foco em uma coisa de cada vez, botão de respiração e um diário do que foi feito — sem metas, sequências ou cobrança de desempenho.

Site estático (um único `index.html`) com login e dados no Supabase (e-mail/senha e Google). Cada pessoa só acessa os próprios dados (Row Level Security).

Meu Dia é um apoio de organização e não substitui acompanhamento profissional.

## App para Android e iPhone

O mesmo site vira app nativo com o [Capacitor](https://capacitorjs.com). No app:

- os lembretes (sono, âncora, hora da preocupação, luz da manhã) são agendados no próprio celular, para os próximos 7 dias, e funcionam sem internet;
- o ditado usa o reconhecimento de voz do celular;
- login com Google abre o navegador do sistema e volta por `io.github.lpolicarpoo.meudia://auth`; no iPhone há também "Continuar com Apple";
- o botão voltar do Android fecha janelas e volta para "Hoje".

```bash
npm install
npm run ios       # copia o site para www/, sincroniza e abre no Xcode
npm run android   # idem, abre no Android Studio
npm run assets    # regenera ícones e telas de abertura a partir de assets/
```

Os passos para publicar nas lojas estão em [LOJAS.md](LOJAS.md).
