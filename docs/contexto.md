# Contexto do Projeto - Agiota

## 1. Visão Geral

O **Agiota** é um aplicativo web projetado exclusivamente para **mobile** (sem versão desktop nesta etapa) cujo objetivo é equilibrar gastos compartilhados entre **duas pessoas**, representadas no sistema como **Ele** e **Ela**.

Diferente de aplicativos genéricos para dividir contas em grupo, o Agiota foca em simplicidade e baixo atrito para o uso recorrente de um casal ou dupla:
- Registrar rapidamente o quanto uma das pessoas pagou em nome dos dois.
- Acompanhar de forma visual e lúdica para qual lado a balança financeira está pendendo.
- Visualizar o saldo devedor atual e realizar o acerto com pagamento rápido via Pix.

## 2. Princípios de Interface, Layout e Motion

### Estrutura de Tela (Viewport)
- A maior parte do aplicativo deve ocupar **100% da altura da tela** (`100dvh`), evitando scroll global da página.
- Quando houver conteúdo extenso (como a lista de transações da conta atual ou o histórico completo), o scroll deve ficar **embutido no container interno**, sem expandir a tela indefinidamente.
- Elementos posicionados na parte inferior (como botões de ação principal ou totalizadores) permanecem **fixos** e se adaptam à altura disponível do dispositivo.
- **Exceção controlada:** a tela de **Pagar** (e suas derivações de **Editar** e **Ver**) contém mais campos e pode extrapolar a altura da viewport, utilizando fluxo de layout normal sem rodapé fixo.
- Todas as telas secundárias devem possuir um **fluxo de retorno** claro e consistente.

### Motion e Transições de Tela
- O aplicativo deve ter **motion bem cuidado e transições fluidas entre telas**, reforçando a sensação de aplicativo nativo no mobile.
- Transições direcionais coerentes com a navegação (avanço e retorno), além de microinterações expressivas em elementos-chave:
  - Mudança de estado das ilustrações dinâmicas do Agiota.
  - Movimento suave da barra de proporção e da seta triangular indicadora.
  - Abertura e fechamento das opções avançadas, popovers e diálogos de confirmação.
  - Feedback visual imediato ao copiar o código Pix e ao concluir um acerto.
- Todas as animações devem priorizar performance em dispositivos móveis (propriedades aceleradas por GPU como `transform` e `opacity`) e respeitar `prefers-reduced-motion`.

## 3. Processo de Design e Integração com Figma

- As referências visuais das telas serão fornecidas via **MCP do Figma**.
- Os arquivos no Figma podem estar parcialmente desorganizados ou sem auto-layout definitivo. Por isso, o fluxo obrigatório antes de codificar qualquer tela é:
  1. Capturar um print screen / screenshot da tela no Figma.
  2. Analisar os componentes, hierarquia visual e intenção de layout.
  3. Traduzir o design para um layout web flexível, responsivo e bem estruturado (em vez de copiar posições absolutas ou quebras do Figma).
- As telas de **Editar** e **Ver** ainda não existem no Figma e devem ser derivadas diretamente da tela de **Pagar**, mantendo a maior consistência visual possível.

## 4. Persistência e Evolução Técnica

- Para a **prova de conceito (PoC)**, os dados serão armazenados em um **JSON local**.
- A arquitetura de leitura e escrita deve ser isolada em uma camada de acesso a dados (repositório), permitindo migrar no futuro para um banco de dados mais robusto e hospedagem online sem reescrever as regras de negócio ou a interface.

## 5. Diretrizes de Colaboração e Autonomia

- **Regras de negócio e cálculos financeiros:** atenção máxima a valores, divisões, descontos, moedas e saldos. Nunca inferir regras arriscadas por conta própria — qualquer ambiguidade deve ser validada antes da implementação.
- **Soluções técnicas:** autonomia para escolher bibliotecas, estrutura de pastas, componentes e estratégias de animação, consultando apenas em decisões arquiteturais cruciais.
