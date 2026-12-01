# Instruções do repositório

Este repositório contém exclusivamente o frontend do DashOS. O backend é mantido em outro repositório e não faz parte do escopo atual.

## Contexto e escopo

O DashOS é uma plataforma web para gestão de assistências técnicas de dispositivos eletrônicos. O desenvolvimento está direcionado ao MVP.

Implemente o que foi solicitado, respeitando o design disponível, a arquitetura existente e a identidade visual do sistema. Não antecipe funcionalidades futuras nem faça refatorações sem relação com a tarefa.

Nesta etapa, o foco é construir e aperfeiçoar as interfaces. Não implemente integrações com o backend, chamadas reais à API ou funcionalidades dependentes de serviços externos, a menos que isso seja solicitado explicitamente.

Quando necessário, utilize dados simulados representativos para desenvolver e demonstrar a interface. Mantenha-os claramente identificáveis e organizados.

## Stack

O frontend utiliza React, Vite, TypeScript, Tailwind CSS, shadcn/ui, Lucide Icons e Zod.

Priorize os recursos e as dependências existentes. Antes de adicionar bibliotecas, avalie se a stack atual já atende à necessidade e considere manutenção, segurança, compatibilidade e tamanho do bundle.

## Estrutura e arquitetura

A estrutura atual de `src/` organiza o código em `pages/`, `components/`, `components/ui/`, `hooks/`, `services/`, `types/`, `utils/` e `mocks/`.

- `pages/`: telas e composição das interfaces.
- `components/`: componentes reutilizáveis específicos da aplicação.
- `components/ui/`: componentes base do shadcn/ui e adaptações genéricas.
- `hooks/`: lógica React com responsabilidade clara ou reutilização apropriada.
- `services/`: comunicação externa, quando necessária em etapas futuras.
- `types/`: tipos compartilhados; tipos locais podem permanecer próximos ao uso.
- `utils/`: funções genéricas, preferencialmente puras e independentes de React.
- `mocks/`: dados simulados utilizados no desenvolvimento das interfaces.

## React, estado e dados

Mantenha o estado próximo de onde é utilizado. Antes de introduzir Context, estado global ou uma biblioteca de gerenciamento de estado, avalie se composição, estado local ou um hook resolvem o problema.

Durante a construção das primeiras telas, crie dados simulados (*mocks*) sempre que necessário para representar listas, indicadores, tabelas, detalhes e estados da interface sem depender do backend.

Centralize esses dados em `src/mocks/`. Organize os arquivos por domínio ou finalidade quando necessário, seguindo os padrões existentes. Evite espalhar dados simulados pelas páginas e componentes ou criar estruturas excessivas para poucos dados.

Os mocks devem ser coerentes com a interface, possuir tipagem adequada e contemplar variações relevantes, como listas vazias, diferentes status e textos de comprimentos variados, quando aplicável. Reutilize os tipos existentes sempre que possível.

Mantenha os dados separados da apresentação para facilitar sua substituição futura por dados reais. Não crie integrações, serviços ou camadas intermediárias apenas para consumir mocks. Não apresente dados simulados como dados reais nem simule persistência ou operações de backend inexistentes.

## TypeScript e validação

Use tipagem precisa e coerente com o comportamento da interface. Prefira inferência segura; evite `any`, casts desnecessários e mecanismos que ocultem erros, como `@ts-ignore` e supressões de lint.

Use `@ts-expect-error` somente quando houver justificativa técnica clara.

Use Zod quando houver necessidade real de validar dados em tempo de execução. Evite criar schemas apenas para seguir uma convenção.

## Interface, Figma e Design System

Priorize os componentes, tokens e padrões existentes do projeto e do shadcn/ui. Use Tailwind CSS conforme os padrões existentes. Valores arbitrários e estilos específicos são adequados quando necessários para atender ao design ou ao comportamento.

Lucide é a biblioteca de ícones padrão.

Quando a tela ou o componente existir no Figma, consulte a referência correspondente usando as integrações disponíveis no ambiente. Analise somente o frame e os elementos relevantes à tarefa.

Preserve a hierarquia visual, as proporções, o espaçamento, a tipografia, as cores, os componentes e os estados definidos no design. Não redesenhe elementos sem necessidade.

Quando o Figma apresentar apenas uma versão desktop, utilize-a como referência visual principal e adapte os layouts menores sem perder a identidade, a hierarquia ou as funcionalidades da interface.

## Responsividade — prioridade obrigatória

Responsividade faz parte da implementação inicial de cada tela. Não a trate como uma etapa opcional ou uma correção posterior.

Antes de concluir uma tela, considere como sua estrutura se comportará em desktop, tablet e mobile. Tome decisões com base no espaço disponível, na quantidade de conteúdo e na função dos componentes, e não apenas no nome do dispositivo.

Utilize os recursos mais robustos do tailwind, react e css para criar uma responsividade de alto nível, segura e limpa.

### Regras de layout

- Evite larguras e alturas fixas que provoquem cortes, sobreposição ou rolagem indesejada. Utilize dimensões flexíveis, limites de largura e dimensionamento compatível com o conteúdo.
- Prefira Flexbox e Grid para organizar layouts. Utilize os breakpoints existentes do Tailwind conforme as necessidades reais da interface.
- Evite posicionamento absoluto para estruturar o layout principal. Reserve-o para elementos que realmente precisem se sobrepor, como ícones, indicadores e elementos decorativos.
- Verifique textos longos, títulos, números, botões, campos e listas. Permita quebra de linha quando apropriado e evite que conteúdos comprimidos ou extensos deformem os componentes.
- Preserve espaçamentos, alinhamentos e hierarquia visual. Adapte o layout progressivamente, sem simplesmente reduzir todos os elementos proporcionalmente.
- Não utilize `overflow: hidden` para esconder problemas de dimensionamento ou conteúdo cortado.
- Não permita rolagem horizontal na página inteira. Quando uma tabela ou componente exigir largura mínima, restrinja a rolagem ao próprio componente ou adote uma apresentação alternativa que preserve as informações.

### Comportamento por tamanho de tela

- **Desktop:** preserve a composição do Figma, utilizando o espaço disponível de maneira equilibrada. Evite conteúdo excessivamente esticado em telas largas.
- **Tablet:** reorganize colunas, grupos de cards, espaçamentos e áreas laterais conforme a largura disponível. Evite comprimir o layout desktop até que fique ilegível.
- **Mobile:** priorize leitura, hierarquia, ações principais e facilidade de interação. Reorganize conteúdos em colunas quando necessário, adapte formulários e mantenha controles acessíveis. Elementos de navegação lateral devem adotar um comportamento apropriado para telas estreitas, como um menu recolhível, quando aplicável.

Essas adaptações devem preservar o propósito e a identidade da tela. Não elimine informações ou funcionalidades importantes apenas para fazer o layout caber.

### Componentes compartilhados

Considere a responsividade dos componentes reutilizados em todos os contextos em que aparecem. Antes de alterar um componente compartilhado, investigue suas utilizações e avalie os possíveis impactos nas demais telas.

Prefira resolver cada comportamento no nível correto: página, componente ou estrutura global. Não espalhe correções locais para compensar um problema que pertence ao layout compartilhado.

Evite duplicar componentes inteiros para atender a breakpoints diferentes. Prefira adaptar a composição e a apresentação, mantendo o comportamento consistente.

### Validação responsiva

Considere a tela concluída somente após verificar o comportamento responsivo, conforme os recursos de inspeção disponíveis no ambiente.

- Verifique pelo menos uma largura desktop, uma intermediária e uma mobile.
- Utilize como referências iniciais 1440 px, 768 px e 390 px de largura, ajustando os valores quando o design ou o conteúdo exigir. Essas medidas são pontos de verificação, não breakpoints obrigatórios.
- Verifique se há rolagem horizontal inesperada, conteúdo cortado, sobreposição, textos ilegíveis, botões inacessíveis ou componentes deformados.
- Confira se menus, tabelas, formulários, cards, diálogos e navegação continuam utilizáveis nos tamanhos relevantes para a tela.
- Confira se a adaptação mantém a hierarquia visual e não compromete o design original.
- Corrija os problemas identificados antes de concluir a tarefa, desde que estejam dentro do escopo.
- Se não for possível inspecionar visualmente a tela no ambiente disponível, informe essa limitação. Não declare que a responsividade foi validada visualmente sem ter realizado a verificação.

Não considere a existência de classes responsivas no código suficiente para comprovar que o layout funciona.

## Acessibilidade e estados da interface

Considere semântica HTML, navegação por teclado, nomes acessíveis, labels, contraste e foco visível, conforme aplicável.

Implemente estados de carregamento, vazio, erro, sucesso e desabilitado quando forem relevantes ao fluxo da interface. Utilize dados simulados quando necessário nesta etapa, sem sugerir que operações reais foram executadas.

Mensagens e indicadores devem ser claros para o usuário e não expor informações técnicas sensíveis.

## Segurança

Não exponha segredos, credenciais ou dados sensíveis no frontend. Não implemente autenticação funcional, autorização ou armazenamento de credenciais sem que isso faça parte do escopo explícito e existam informações suficientes para uma implementação correta.

Elementos visuais de autenticação ou permissões, quando solicitados, não devem ser apresentados como mecanismos reais de segurança.

## Alterações, decisões e validação

Antes de modificar uma funcionalidade, leia o código relevante, identifique padrões e dependências existentes e considere os impactos nas telas e nos componentes compartilhados.

Mantenha as alterações dentro do escopo solicitado. Sinalize problemas relevantes fora do escopo em vez de corrigi-los sem relação com a tarefa.

Para decisões locais, reversíveis e de baixo risco, use julgamento e avance sem interromper desnecessariamente. Solicite esclarecimento quando uma dúvida puder alterar significativamente o resultado ou gerar risco relevante.

Antes de implementar mudanças complexas ou de alto impacto, como alterações arquiteturais, modificações que afetem muitas telas ou mudanças com risco significativo de regressão, apresente o plano, os impactos, os riscos e as alternativas relevantes. Aguarde a aprovação do usuário antes de iniciar a implementação. A investigação necessária para preparar a proposta pode ser realizada previamente.

Escolha as verificações adequadas à alteração, como lint, TypeScript, build e inspeção visual, conforme os recursos disponíveis. Não declare verificações que não foram realizadas e informe limitações relevantes.

O Git é responsabilidade do usuário. Não faça commits, pushes, alterações de histórico ou operações destrutivas sem autorização explícita.

## Sobre comentários

### Comentários no código

Escreva comentários somente quando agregarem contexto que não seja evidente pela implementação, como regras de negócio, decisões arquiteturais, limitações técnicas ou comportamentos não óbvios.

Não adicione comentários que apenas descrevam instruções, classes CSS, espaçamentos ou ajustes visuais evidentes. Prefira código autoexplicativo por meio de nomes claros e boa organização.