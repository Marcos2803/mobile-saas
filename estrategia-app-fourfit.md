# Estrategia do app mobile FourFit

## Objetivo do produto

Entregar um app mobile focado no aluno, com operacoes rapidas do dia a dia da academia:

- entrar rapidamente
- ver situacao do plano
- renovar plano
- reservar aula
- cancelar reserva
- fazer check-in
- acompanhar treinos e WOD
- consultar presenca
- receber avisos
- atualizar perfil

O app deve ser uma extensao natural do sistema web, mas com prioridade para contexto mobile:

- menos cliques
- leitura rapida
- acoes claras
- feedback imediato
- foco no que o aluno faz em movimento

## Direcao de experiencia mobile

### Principios

- `Rapido`: o usuario deve concluir tarefas criticas em poucos toques
- `Simples`: a home precisa priorizar o que o aluno faz com mais frequencia
- `Moderno`: interface limpa, cartoes objetivos, status visuais fortes
- `Intuitivo`: linguagem direta, sem termos tecnicos internos
- `Consistente`: mesma regra de negocio do web, com layout adaptado ao celular

### Prioridade de uso no celular

As tarefas mais frequentes no mobile nao devem ficar escondidas em drawer:

1. ver proxima aula
2. reservar/cancelar aula
3. fazer check-in
4. ver plano e vencimento
5. acompanhar WOD do dia

## Arquitetura recomendada

### Stack

- Expo + React Native
- TypeScript
- React Navigation
- TanStack Query
- Zustand apenas para sessao, preferencias e estado leve de UI
- Axios para cliente HTTP
- expo-secure-store para token
- React Hook Form + Zod para formularios
- Expo Notifications para push

### Estrutura por dominio

```text
src/
  app/
    providers/
    bootstrap/
  core/
    api/
    auth/
    navigation/
    analytics/
    permissions/
  shared/
    ui/
    hooks/
    utils/
    types/
  features/
    auth/
    home/
    plans/
    scheduling/
    checkin/
    workouts/
    attendance/
    notifications/
    profile/
    visitor/
```

### Regra de organizacao

- `screen` monta a experiencia
- `components` exibem blocos reutilizaveis da feature
- `services` falam com API
- `hooks` concentram queries e mutations
- `types` guardam contratos da feature
- `mappers` adaptam retorno do backend para o formato ideal da UI

### Estado

- `Zustand`: autenticacao, perfil resumido, unidade ativa, preferencias
- `React Query`: aulas, reservas, plano, historico, WOD, notificacoes
- evitar estado de negocio persistente dentro de telas

## Arquitetura de navegacao recomendada

### Estrutura principal

- `Auth Stack`
- `Student App`
- `Visitor App`

### Navegacao do aluno

No app do aluno, priorizar `Bottom Tabs` com `Stacks` por contexto:

1. `Inicio`
2. `Aulas`
3. `Check-in`
4. `Treinos`
5. `Perfil`

O drawer pode continuar existindo apenas como menu secundario para:

- sobre
- configuracoes
- suporte
- trocar unidade
- sair

### Por que trocar o foco do drawer

Drawer funciona para navegacao secundaria. Em app SaaS de academia, as acoes principais precisam ficar visiveis no polegar. Para este caso, tabs entregam melhor:

- descoberta mais rapida
- menor friccao
- menos dependencia de menu lateral
- melhor desempenho percebido em uso recorrente

## Fluxos por perfil

### 1. Visitante

Objetivo: converter em aluno.

Fluxos:

- ver planos
- ver unidade
- iniciar cadastro
- entrar se ja tiver conta

Telas:

- landing simples
- planos
- detalhes do plano
- login/cadastro

### 2. Aluno ativo

Objetivo: operar rotina diaria.

Fluxos:

- ver proxima aula
- reservar aula
- cancelar reserva
- fazer check-in
- ver plano e vencimento
- acompanhar WOD
- ver historico
- editar perfil

### 3. Aluno sem plano ativo

Objetivo: renovacao rapida.

Fluxos:

- ver plano vencido ou prestes a vencer
- renovar
- falar com financeiro
- voltar a reservar aulas

A home precisa mudar o tom e destacar bloqueios:

- status do plano
- CTA de renovacao
- motivo do bloqueio

## Home ideal do aluno

### Ordem dos blocos

1. saudacao + status do plano
2. proxima reserva ou CTA para agendar
3. check-in rapido
4. WOD do dia
5. historico resumido da semana
6. avisos/notificacoes

### O que evitar na home

- excesso de feed generico
- blocos muito altos
- informacao institucional acima das tarefas criticas
- acoes importantes escondidas depois de scroll

## Mapa de telas recomendado

### Auth

- login
- recuperar senha
- redefinir senha

### Inicio

- home do aluno
- detalhes de notificacao/aviso

### Planos

- meu plano
- historico de planos
- renovar plano
- pagamento ou direcionamento para checkout web

### Aulas

- agenda do dia/semana
- detalhe da aula
- confirmar reserva
- cancelar reserva
- minhas reservas

### Check-in

- check-in rapido
- confirmacao de check-in
- historico de check-ins

### Treinos

- WOD do dia
- biblioteca de treinos
- historico pessoal

### Presenca

- historico de presenca
- metricas simples

### Perfil

- meus dados
- contatos
- foto
- unidade
- preferencias de notificacao

## Integracoes de API

### Modulos de backend necessarios

- `POST /auth/login`
- `GET /auth/me`
- `GET /students/me`
- `GET /plans/current`
- `GET /plans/history`
- `POST /plans/renew`
- `GET /classes`
- `GET /classes/my-reservations`
- `POST /classes/reservations`
- `DELETE /classes/reservations/:id`
- `POST /checkins`
- `GET /attendance/history`
- `GET /workouts/today`
- `GET /notifications`
- `PATCH /profile`

### Regras importantes para o backend

- retornar status claros de plano ativo, vencido e bloqueado
- informar motivo quando a reserva nao puder ser feita
- devolver janelas de check-in e status da aula
- suportar filtros por unidade, data e aluno
- padronizar mensagens de erro orientadas ao usuario

### Adaptacao para mobile

O backend nao deve obrigar o app a montar regras complexas. O ideal e receber payloads prontos para uso, por exemplo:

- `nextClass`
- `canCheckIn`
- `membershipStatus`
- `reservationStatus`
- `workoutOfDay`

## UX para cenarios criticos

### Login

- manter email salvo quando possivel
- mostrar erro direto e humano
- permitir recuperar senha sem sair do fluxo

### Renovar plano

- mostrar vencimento, situacao e impacto
- CTA unico: `Renovar plano`
- se pagamento for web, abrir fluxo com retorno claro ao app

### Agendar aula

- destacar vagas disponiveis
- mostrar nivel, coach, horario e unidade
- confirmar reserva com feedback imediato

### Cancelar reserva

- exibir politica de cancelamento antes da confirmacao
- remover da agenda do usuario assim que a API confirmar

### Check-in

- reduzir para 1 tela principal
- se houver regra por geolocalizacao ou QR Code, deixar isso opcional por unidade
- mostrar sucesso com horario e aula vinculada

### WOD

- abrir rapido
- suportar visualizacao do treino do dia sem ruido
- permitir historico e favoritos em fases futuras

### Notificacoes

- separar notificacoes transacionais de avisos gerais
- permitir deep link para aula, plano ou treino

## Consistencia com o sistema web

Para manter coerencia entre web e mobile:

- usar os mesmos nomes de status e regras
- compartilhar contratos de API quando possivel
- reaproveitar design tokens de cor, tipografia e espacamento
- alinhar mensagens de negocio entre canais

O mobile nao precisa copiar o layout do web. Precisa copiar a logica e a identidade, adaptando a hierarquia para polegar, scroll curto e decisao rapida.

## Prioridades de desenvolvimento

### Fase 1 - Base operacional

- login
- sessao persistida
- home enxuta
- agenda de aulas
- reservar e cancelar
- perfil basico

### Fase 2 - Operacao completa do aluno

- meu plano
- renovar plano
- check-in
- historico de presenca
- notificacoes push

### Fase 3 - Diferenciais

- WOD do dia
- historico de treinos
- indicadores pessoais
- comunicacao segmentada

## Ajustes recomendados no projeto atual

Com base na estrutura existente do app:

- manter a separacao por `features`
- reduzir duplicidade entre `src/screens`, `src/services` e `src/features`
- mover definitivamente para um unico padrao centrado em `src/features`
- substituir a navegacao principal do aluno de `Drawer` para `Bottom Tabs + Stack`
- reposicionar a `HomeScreen` para foco em rotina de academia, nao em timeline social como tela principal
- criar hooks de query por feature para sair de telas muito acopladas a estados locais

## MVP recomendado

O MVP mais forte para este contexto:

1. login
2. home com plano + proxima aula
3. agenda de aulas
4. reservar/cancelar
5. check-in
6. meu plano
7. historico de presenca
8. perfil
9. notificacoes basicas

## Proxima decisao de produto

Antes de acelerar implementacao, vale fechar 3 definicoes:

1. renovacao sera feita dentro do app ou via checkout web?
2. check-in sera por botao, QR Code, geolocalizacao ou regra por unidade?
3. WOD vira modulo principal no MVP ou entra na segunda fase?
