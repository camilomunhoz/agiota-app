# Plano Incremental e Seguro de Implementação - Agiota

Este plano organiza o desenvolvimento em fases pequenas, verificáveis e reversíveis. O objetivo é isolar riscos (principalmente regras financeiras e cálculos), validar o design do Figma antes de codificar e garantir fluidez de layout mobile e motion desde a fundação.

---

## Fase 0: Alinhamento de Negócio e Inspeção do Figma

**Objetivo:** eliminar ambiguidades antes de escrever código.

- Confirmar todas as regras de negócio listadas na seção 4 de `docs/specs.md` (fórmula do desconto, faixas das ilustrações, câmbio das moedas, dados do Pix, edição de itens já acertados e acesso à tela Ver).
- Utilizar o MCP do Figma para:
  - Capturar screenshots de todas as telas existentes.
  - Mapear paleta de cores, tipografia, espaçamentos, ícones de categorias e variações de ilustrações.
  - Documentar como cada bloco do Figma será traduzido para layout flexível (`100dvh`, containers com scroll interno, rodapés fixos).

**Critério de saída:** regras financeiras fechadas e inventário visual completo.

---

## Fase 1: Fundação Técnica, Layout Mobile-First e Infraestrutura de Motion

**Objetivo:** montar a base do aplicativo pronta para receber telas animadas e persistência desacoplada.

- Inicializar o projeto web mobile-first (com suporte a testes unitários desde o início).
- Configurar design tokens (cores, tipografia, raios, sombras) extraídos do Figma.
- Criar o shell de aplicativo mobile com suporte a `100dvh`, áreas seguras (safe-area insets) e containers com scroll interno controlado.
- Configurar a biblioteca/sistema de motion para:
  - Transições direcionais entre telas (avanço e retorno).
  - Suporte global a `prefers-reduced-motion`.
- Criar a camada de repositório (`StorageRepository`) com implementação inicial em **JSON local** (e arquivo de seed para testes), desacoplada da UI para futura migração de banco.

**Critério de saída:** navegação entre telas placeholder funcionando com transições fluidas, sem scroll global indevido, lendo e gravando no JSON local.

---

## Fase 2: Motor de Cálculos Financeiros (Núcleo Crítico)

**Objetivo:** garantir 100% de precisão matemática antes de ligar à interface.

- Implementar funções puras e isoladas (sem dependência de UI) para:
  - Cálculo de impacto de cada transação (valor bruto, divisão por 2, desconto, conversão de moeda).
  - Arredondamento seguro em centavos (evitando erros de ponto flutuante).
  - Cálculo do saldo devedor atual (somente desde o último acerto) e identificação de quem deve para quem.
  - Cálculo da proporção (conta atual e histórico total).
  - Determinação do estado da ilustração dinâmica (neutro, rico/a, magnata).
- Escrever bateria completa de **testes unitários** cobrindo:
  - Casos felizes, valores quebrados (ex.: R$ 33,33), saldo zero, inversão de credor/devedor, múltiplos acertos, descontos e moedas estrangeiras.

**Critério de saída:** todos os testes unitários passando e validados contra os exemplos das regras de negócio.

---

## Fase 3: Home Screen e Componentes Dinâmicos

**Objetivo:** entregar a tela principal fiel ao Figma e reativa aos dados.

- Implementar Header (logo Agiota + menu hambúrguer visual desativado).
- Implementar Seção Principal:
  - Ilustração dinâmica com transição animada entre estados.
  - Indicador numérico de saldo devedor.
  - Seta triangular direcional e barra de proporção com animação suave.
- Implementar lista da Conta Atual com scroll interno + botão "Ver histórico".
- Implementar rodapé fixo com ações **Pagar** e **Acertar**.

**Critério de saída:** Home renderiza em `100dvh` sem scroll externo, reage corretamente a diferentes cenários de dados de teste (seed) e apresenta animações fluidas.

---

## Fase 4: Fluxo de Pagar (Registro de Transações)

**Objetivo:** permitir registrar novos gastos de ponta a ponta.

- Implementar Etapa 1: seleção simplificada de pagador (avatar Ele / Ela) com transição para a etapa de detalhes.
- Implementar Etapa 2:
  - Input de valor monetário.
  - Checkbox "valor não está dividido" marcado por padrão.
  - Descrição curta e seletor de categorias com ícones.
  - Input de data com máscara (`DD/MM/AAAA`), padrão dia atual (sem hora).
  - Toggle animado de **Opções Avançadas** contendo Desconto e dropdown de Moeda (USD, ARS e padrão).
- Integrar com o motor de cálculos (Fase 2) e salvar via `StorageRepository`.
- Garantir fluxo normal de scroll nesta tela e navegação de retorno em todas as etapas.

**Critério de saída:** criar uma transação persiste no JSON local, retorna à Home e atualiza saldo, barra de proporção, ilustração e lista imediatamente.

---

## Fase 5: Histórico, Ver, Editar e Excluir

**Objetivo:** completar o ciclo CRUD de transações com segurança contra erros acidentais.

- Implementar tela de **Histórico** em `100dvh`:
  - Lista com scroll interno contendo transações e acertos.
  - Rodapé fixo com totalizador geral de todo o uso, barra de proporção global e avatares.
- Implementar menu de **três pontinhos** à direita de cada transação abrindo **popover animado** com "Editar" e "Excluir".
- Implementar **diálogo de dupla confirmação** para exclusão.
- Implementar tela **Editar** adaptada da tela de Pagar (pré-preenchida, botão "Editar").
- Implementar tela **Ver** adaptada da tela de Pagar em modo leitura, exibindo a data da transação.

**Critério de saída:** usuário consegue visualizar, editar e excluir registros com atualização consistente tanto no histórico quanto na Home.

---

## Fase 6: Fluxo de Acertar (Pix Copia e Cola + QR Code + Conclusão Manual)

**Objetivo:** fechar o ciclo financeiro com acerto sem atrito.

- Implementar gerador de payload **Pix BR Code** válido (com CRC16) a partir dos dados de quem deve receber e do saldo devedor.
- Implementar tela **Acertar**:
  - Cópia automática do Pix Copia e Cola para a área de transferência ao abrir/acionar, com feedback visual animado.
  - Exibição do QR Code redundante correspondente ao mesmo payload.
  - Botão/fallback para copiar novamente caso o navegador bloqueie clipboard automático sem gesto prévio.
- Implementar conclusão manual clicando na **ilustração do Agiota**:
  - Registra o evento de acerto no JSON local.
  - Zera o saldo da conta atual e arquiva visualmente o ciclo para o histórico.
  - Executa animação de confirmação e retorna à Home.

**Critério de saída:** QR Code e Copia e Cola validados em leitor/app bancário, e conclusão manual registra corretamente o acerto no histórico.

---

## Fase 7: Polimento de Motion, Qualidade Mobile e Prontidão para Migração

**Objetivo:** refinar a experiência e garantir robustez para evolução futura.

- Revisar timings, curvas de easing/spring e continuidade de todas as transições de tela.
- Testar em diferentes proporções de tela mobile (incluindo comportamento com teclado virtual aberto na tela de Pagar e em `100dvh`).
- Verificar acessibilidade básica (foco em modais/popovers, contraste, `prefers-reduced-motion`).
- Revisar a interface `StorageRepository` para confirmar que a futura troca de JSON local para banco hospedado exigirá apenas uma nova implementação do adaptador.

**Critério de saída:** aplicativo estável, fluido, testado ponta a ponta e pronto para evoluir para ambiente hospedado.

---

## Boas Práticas de Segurança ao Longo das Fases

- **Incrementos pequenos:** cada fase (ou sub-entrega) deve deixar o aplicativo funcionando e testável antes de iniciar a próxima.
- **Proteção contra regressão nos cálculos:** manter testes unitários rodando a cada alteração no motor financeiro ou no CRUD.
- **Sem suposições silenciosas:** se surgir qualquer dúvida de regra de negócio durante a implementação, pausar a decisão e confirmar antes de seguir.
