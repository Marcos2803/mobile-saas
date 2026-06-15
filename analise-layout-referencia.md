# Analise do layout de referencia e impacto na arquitetura do FourFit Mobile

## Leitura dos prints

Os layouts de referencia mostram um aplicativo de aluno com foco em operacao diaria da academia. Os modulos mais evidentes sao:

- feed e noticias da unidade
- menu lateral com modulos do aluno
- check-in e agenda por data
- historico de presenca no ano
- contratos e detalhe do contrato
- sobre, politicas e suporte

## O que esses layouts ensinam sobre o produto

O app nao e apenas uma tela de agendamento. Ele funciona como uma central do aluno, com:

- identidade da unidade ou box
- area de relacionamento
- vida contratual
- presenca e frequencia
- rotinas operacionais

Ou seja, o produto ideal precisa de uma arquitetura pensada por dominios, nao apenas por telas soltas.

## Comparacao com o que ja temos

### O que ja esta bom

- autenticacao centralizada
- cliente HTTP separado
- persistencia de sessao
- navegacao tipada
- telas iniciais para agendamento e gestao do aluno
- base visual mais moderna que a referencia

### O que ainda falta para ficar semelhante ao app de referencia

- menu global do aluno
- feed/inicio da unidade
- check-in com filtros e agenda
- historico de presenca com resumo anual
- contratos e detalhe de contrato
- tela institucional de sobre/politicas
- estrutura por feature em vez de uma pasta unica de screens

## Melhor arquitetura para evoluir

### Estrutura recomendada

```text
src/
  app/
  navigation/
    root/
    student/
  features/
    auth/
    student/
      home/
      checkin/
      attendance/
      contracts/
      profile/
      about/
      feed/
  components/
    cards/
    lists/
    layout/
    feedback/
  services/
    api/
    storage/
  store/
  theme/
  types/
```

## Navegacao recomendada

O ideal para esse tipo de app e:

- `Root Stack` para login e area autenticada
- `Drawer` para menu do aluno
- `Stack` interno para fluxos como contratos, check-in e perfil

Exemplo conceitual:

```text
AuthStack
  SignIn

AppDrawer
  Inicio
  CheckIn
  Historico
  Contratos
  Perfil
  Sobre

ContractsStack
  ContractsList
  ContractDetails
```

## Ajustes concretos na estrutura atual

### Hoje

Hoje estamos com:

- `HomeScreen`
- `ClassScheduleScreen`
- `StudentProfileScreen`

Isso funciona para MVP tecnico, mas ainda esta muito concentrado em poucas telas.

### Proximo passo recomendado

Transformar a area do aluno em um modulo completo com:

- `StudentHomeScreen`
- `CheckInScreen`
- `AttendanceHistoryScreen`
- `ContractsScreen`
- `ContractDetailsScreen`
- `AboutScreen`
- `FeedScreen`

## Componentes reutilizaveis que valem criar

- `AppHeader`
- `DrawerMenu`
- `StatusBadge`
- `MetricCard`
- `ActionListItem`
- `EmptyState`
- `ContractCard`
- `AttendanceMonthGrid`

Esses componentes vao reduzir retrabalho e manter consistencia visual.

## Melhorias visuais recomendadas

Os prints de referencia sao funcionais, mas visivelmente antigos. O FourFit pode manter a mesma logica de produto e melhorar a experiencia:

- manter menu claro e direto
- usar cards com hierarquia melhor
- destacar status com badges mais fortes
- simplificar filtros de check-in
- criar historico anual mais legivel
- dar mais destaque para a unidade e para o aluno logado

## Sugestao de priorizacao

### Fase 1

- menu principal do aluno
- inicio/feed
- contratos
- detalhe do contrato

### Fase 2

- check-in
- historico de presenca anual
- sobre e suporte

### Fase 3

- notificacoes
- cronometro
- produtos
- avaliacoes fisicas

## Minha avaliacao da base atual

A estrutura que ja fizemos e uma boa fundacao tecnica, mas ainda esta em modo "prototipo de fluxo".

Para virar um app semelhante aos prints, o maior ganho agora nao e trocar cor ou card, e sim:

- modularizar por feature
- organizar navegacao com menu global
- criar telas operacionais reais do aluno
- padronizar componentes reutilizaveis

## Direcao recomendada para o proximo ciclo

Se formos seguir por aderencia ao layout de referencia, eu recomendo implementar na sequencia:

1. menu principal do aluno
2. lista de contratos
3. detalhe do contrato
4. check-in
5. historico de presenca

Essa sequencia aproxima muito o app do produto real sem desmontar a base que ja foi criada.
