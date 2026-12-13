# Especificações Funcionais e Técnicas - Agiota

## 1. Telas e Fluxos

### 1.1 Home Screen (Tela Principal)
- **Layout:** 100% da altura da tela (`100dvh`), sem scroll global.
- **Header:**
  - Logo do **Agiota**.
  - Ícone de menu hambúrguer incluído apenas visualmente (desativado por enquanto, sem ação).
- **Seção Principal (Resumo do Saldo):**
  - **Ilustração dinâmica** que varia conforme o montante e a proporção do saldo:
    - Estado equilibrado ("meio a meio"): pose neutra/padrão.
    - Estado intermediário (acima de determinado limite/montante): **Ele rico** ou **Ela rica**.
    - Estado extremo (montante muito alto + diferença proporcional relevante): **Ele magnata** ou **Ela magnata**.
  - **Indicador numérico** do valor total do saldo devedor.
  - **Indicador visual de direção:** seta triangular apontando para o lado para o qual a conta está pendendo.
  - **Barra de proporção:** mostra visualmente a divisão de gastos entre Ele e Ela.
- **Conta Atual:**
  - Lista com **scroll interno** exibindo todas as transações feitas em nome dos dois desde o último acerto.
  - Ação **"Ver histórico"** que navega para a tela de Histórico.
- **Rodapé Fixo (Ações Principais):**
  - Botão **Pagar**.
  - Botão **Acertar**.

---

### 1.2 Histórico
- **Layout:** 100% da altura da tela (`100dvh`), com lista central em scroll interno e rodapé fixo.
- **Header:** fluxo de retorno para a Home.
- **Lista Completa:**
  - Exibe todas as transações já registradas no aplicativo, **incluindo os acertos**.
  - Cada item de transação possui um **botão de três pontinhos** à direita.
  - Ao clicar nos três pontinhos, abre um **popover** com as opções:
    - **Editar:** abre a tela de edição (mesma estrutura da tela de Pagar, com botão principal escrito "Editar").
    - **Excluir:** abre um **diálogo de dupla confirmação** para evitar exclusões acidentais antes de remover o registro.
  - Acesso à tela **Ver** para inspeção detalhada do registro (via clique no item ou opção no popover — confirmar interação exata).
- **Rodapé Fixo (Totalizador Geral):**
  - Soma total de transações feitas durante todo o uso do aplicativo, independentemente de estarem em contas abertas ou já acertadas.
  - Medidor de proporção geral entre os dois.
  - Avatares indicando quem é Ele e quem é Ela.

---

### 1.3 Acertar
- **Objetivo:** quitar o saldo devedor atual com o menor atrito possível.
- **Comportamento:**
  1. Calcula/lê o saldo devedor atual e identifica automaticamente quem deve receber o pagamento.
  2. Gera um **Pix Copia e Cola** correspondente ao valor e recebedor.
  3. Copia o código **automaticamente para a área de transferência** (clipboard), com feedback visual claro.
  4. Exibe um **QR Code redundante** na tela para caso a pessoa prefira escanear com a câmera do banco.
- **Conclusão Manual do Acerto:**
  - Como não há integração/webhook bancário, o pagamento é feito externamente no aplicativo do banco escolhido.
  - Para registrar o acerto no Agiota, o usuário clica manualmente na **ilustração do Agiota**, encerrando o ciclo atual e registrando o acerto no histórico.
- **Navegação:** possui fluxo de retorno para a Home.

---

### 1.4 Pagar
- **Layout:** fluxo normal (pode ter scroll vertical caso o conteúdo ultrapasse a altura da tela; rodapé não precisa ser fixo).
- **Etapa 1 — Seleção de Pagador:**
  - Interação simplificada para escolher quem está pagando selecionando o avatar (**Ele** ou **Ela**).
  - Ao selecionar, avança com transição fluida para os detalhes da transação.
- **Etapa 2 — Detalhes da Transação:**
  - **Valor total:** campo numérico de entrada do valor pago.
  - **Checkbox "Valor não está dividido":**
    - Vem **marcado por padrão**.
    - Quando marcado, o sistema divide o valor automaticamente por 2 (evitando que o usuário faça a conta de cabeça).
    - Quando desmarcado, considera o valor já dividido conforme inserido.
  - **Descrição:** campo de texto curto.
  - **Categoria:** seleção visual com ícones autoexplicativos.
  - **Data da transação:**
    - Registra **apenas a data** (horário não é necessário).
    - Vem preenchida por padrão com a data de hoje.
    - Editável por meio de um **input com máscara** (`DD/MM/AAAA`).
  - **Opções Avançadas (ocultas por padrão):**
    - Reveladas ou escondidas por um **toggle** animado.
    - **Desconto:** valor a ser abatido quando parte da compra é individual e não deve ser rachada (ex.: compra de mercado em que um item pessoal de R$ 30,00 não entra na divisão).
    - **Moeda (Currency):** dropdown para transações em viagens, contendo inicialmente **Dólar (USD)** e **Peso Argentino (ARS)** (além da moeda padrão).
  - **Botão de confirmação:** "Pagar".
- **Navegação:** fluxo de retorno em todas as etapas.

---

### 1.5 Editar (Derivada da tela de Pagar)
- Não existe no Figma; deve replicar o layout da tela de **Pagar**.
- Carrega todos os dados preenchidos da transação selecionada (pagador, valor, estado da divisão, descrição, categoria, data, desconto e moeda).
- O botão principal é exibido como **"Editar"** em vez de "Pagar".
- Ao salvar, atualiza o registro e recalcula os saldos afetados.

---

### 1.6 Ver (Derivada da tela de Pagar)
- Não existe no Figma; deve ser uma adaptação visualmente consistente da tela de **Pagar** em modo de visualização (somente leitura).
- Exibe todos os detalhes da transação, destacando claramente a **data** em que foi realizada.
- Possui fluxo de retorno (e opcionalmente atalho para Editar).

---

## 2. Especificação de Motion e Transições

### 2.1 Transições de Tela
- **Coreografia vertical guiada pelas elipses de fundo (sem swipe horizontal):**
  - A superfície cinza curvada (`#E6ECED`) é um elemento persistente que se desloca verticalmente entre as telas:
    - **Home -> Histórico:** a elipse branca do rodapé desce para fora da tela, a elipse cinza sobe até abaixo do header (que permanece fixo) e o conteúdo acompanha no sentido vertical.
    - **Home -> Pagar / Acertar:** a elipse branca desce e a elipse cinza sobe até o topo da tela, revelando o fundo branco abaixo e formando o arco superior com o gesto da mão.
    - **Retorno para Home:** movimento inverso, com a elipse cinza descendo de volta para a posição central e a elipse branca do rodapé subindo.
- **Elementos persistentes entre telas:**
  - **Header (Logo + menu):** permanece fixo entre Home e Histórico sem recarregar.
  - **Arco superior + Gesto da mão:** permanece ancorado entre Pagar 1, Pagar 2, Ver e Editar, alterando sutilmente apenas a cor da moeda conforme o pagador selecionado.
  - **Avatar do pagador (Pagar 1 -> Pagar 2):** transição fluida por elemento compartilhado (`layoutId`) acompanhada de entrada vertical dos campos.
- **Modais e Diálogos (Dupla confirmação de exclusão):** backdrop com fade rápido + card com scale/spring sutil.

### 2.2 Microinterações e Estados
- **Ilustração dinâmica:** crossfade + leve escala/spring ao trocar entre os níveis (neutro, rico/a, magnata).
- **Barra de proporção e seta triangular:** animação interpolada (spring suave) sempre que o saldo for atualizado.
- **Toggle de Opções Avançadas:** expansão/colapso suave de altura e opacidade sem saltos bruscos de layout.
- **Popover de três pontinhos:** surgimento ancorado ao botão (scale + opacity a partir do canto superior direito).
- **Pix Copia e Cola:** microfeedback imediato ("Copiado") no botão/toast ao entrar ou re-copiar.
- **Conclusão de Acerto na ilustração:** feedback tátil (press/scale) e animação de celebração/confirmação ao zerar o saldo.

### 2.3 Requisitos Técnicos de Motion
- Priorizar animações via `transform` e `opacity` para manter 60fps em dispositivos móveis.
- Durações curtas e responsivas (150ms–300ms para microinterações; 250ms–400ms para transições de tela) sem bloquear toques subsequentes.
- Respeitar a preferência do sistema `prefers-reduced-motion` (reduzindo deslocamentos para fades discretos).

---

## 3. Modelo de Dados Inicial (JSON Local)

Estrutura conceitual sugerida para a prova de conceito (armazenada em JSON local via camada de repositório):

```json
{
  "participants": {
    "ele": { "id": "ele", "name": "Ele", "pixKey": "", "pixName": "", "pixCity": "" },
    "ela": { "id": "ela", "name": "Ela", "pixKey": "", "pixName": "", "pixCity": "" }
  },
  "transactions": [
    {
      "id": "uuid",
      "type": "expense",
      "payer": "ele",
      "rawAmount": 100.0,
      "isNotDivided": true,
      "discount": 0.0,
      "currency": "BRL",
      "exchangeRate": 1.0,
      "finalImpactBRL": 50.0,
      "description": "Mercado",
      "category": "mercado",
      "date": "2026-12-12",
      "settlementId": null
    }
  ],
  "settlements": [
    {
      "id": "uuid",
      "from": "ela",
      "to": "ele",
      "amountBRL": 50.0,
      "date": "2026-12-12"
    }
  ]
}
```

---

## 4. Regras de Negócio Confirmadas

1. **Fórmula do Desconto (Opção B):**
   - O desconto é sempre abatido integralmente do valor final devido (nunca dividido por 2).
   - Com checkbox *"Esse valor não está dividido"* **marcado**: `impacto = max(0, (rawAmount / 2) - discount)` (ex.: `(100 / 2) - 30 = R$ 20,00`).
   - Com checkbox **desmarcado**: `impacto = max(0, rawAmount - discount)`.
   - Quando a moeda for estrangeira (USD ou ARS), o cálculo é feito na moeda da transação e convertido para BRL pela cotação salva (`exchangeRate`), com arredondamento seguro em centavos.
2. **Faixas das Ilustrações Dinâmicas:**
   - Calculadas sobre a conta atual (desde o último acerto) usando o percentual de diferença de proporção (`|pctEle - pctEla|` ou desvio em relação a 50/50) e o valor absoluto do saldo devedor em BRL:
     - **Meio a meio (`Eles`):** saldo zerado OU diferença proporcional até `10%` (faixa de 10% +-).
     - **Ele rico / Ela rica (`EleRico` / `ElaRica`):** diferença `> 10%` e (saldo `< R$ 100,00` ou diferença `<= 30%`).
     - **Ele magnata / Ela magnata (`EleMagnata` / `ElaMagnata`):** diferença `> 30%` **e** saldo `>= R$ 100,00` (acima de R$ 100,00).
   - O lado vencedor (Ele ou Ela) é quem tem o saldo credor na conta atual (quem gastou mais e deve receber).
3. **Moeda (BRL, USD, ARS) e Câmbio:**
   - Moeda padrão: **BRL (R$)** (aplicativo para brasileiros).
   - Dropdown de opções avançadas: **R$ (BRL)**, **US$ (USD)** e **ARS$ (ARS)**.
   - Cotação buscada via API pública (AwesomeAPI, com fallback seguro caso offline).
   - A cotação utilizada no momento do registro fica salva como **snapshot** na transação (não muda retroativamente).
   - Tela **Ver**: exibe a cotação utilizada quando a moeda não for BRL.
   - Tela **Editar**: permite editar a cotação manualmente quando a moeda não for BRL.
4. **Configuração de Dados do Pix:**
   - Chaves Pix, nome e cidade de Ele e Ela configurados via variáveis de ambiente em `.env` (com `.env.example` documentado).
5. **Edição e Exclusão de Transações já Acertadas:**
   - Livres a qualquer momento.
   - Ao editar ou excluir qualquer transação (mesmo anterior a um acerto já pago), o saldo global/atual é recalculado refletindo a diferença real entre tudo que foi gasto e tudo que foi acertado.
6. **Acesso à tela "Ver":**
   - Ao tocar diretamente no card/linha da transação (tanto na Home quanto no Histórico).
7. **Lista de Categorias e Ícones (extraída do Figma):**
   - `food` — Comida (garfo e faca)
   - `market` — Mercado (carrinho)
   - `online` — Online (globo)
   - `uber` — Transporte / Uber (carro)
   - `parking` — Estacionamento (P)
   - `gas` — Combustível (gota)
   - `ticket` — Ingresso / Lazer (ingresso)
   - `others` — Outros (lista)
   - *(Acertos usam o ícone `agiota` — aperto de mão/moeda)*
