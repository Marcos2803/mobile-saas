# FourFit Mobile

Base inicial do aplicativo mobile em React Native com Expo.

## Stack

- Expo
- React Native
- TypeScript
- React Navigation
- TanStack Query
- Axios
- Zustand
- Expo Secure Store

## Estrutura

```text
src/
  app/
  config/
  navigation/
  screens/
  services/
  store/
  theme/
```

## Como rodar

```bash
npm install
npm run start
```

## Build Android com EAS

Entre na pasta do projeto mobile:

```bash
cd D:\projetos\ApkFourFit\mobile
```

Instale e autentique o EAS CLI:

```bash
npm install -g eas-cli
eas login
```

Configure o projeto na sua conta Expo:

```bash
eas build:configure
```

Depois gere um APK interno para testes:

```bash
eas build -p android --profile preview
```

Ou gere uma development build:

```bash
eas build -p android --profile development
```

Importante:

- troque `expo.extra.eas.projectId` em `app.json` pelo `projectId` real criado pelo EAS
- o perfil `preview` gera APK para instalar direto no Android
- o perfil `development` gera app de desenvolvimento proprio do projeto

## Configuracao da API

Atualize `app.json` em `expo.extra.apiBaseUrl` para apontar para o backend correto.

## Compatibilidade legada

O build oficial da Sprint 8 usa:

`EXPO_PUBLIC_LEGACY_COMPATIBILITY_MOBILE_CURRENT_PLAN_HYDRATION_ENABLED=false`

Com isso, o app principal do aluno nao hidrata `currentPlan` como dependencia operacional. O residual legado fica restrito ao fluxo de visitante quando a compatibilidade estiver ligada explicitamente.
