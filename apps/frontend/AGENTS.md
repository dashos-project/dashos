# Instruções do repositório

Este repositório contém exclusivamente o frontend do DashOS. O backend é mantido em outro repositório; não presuma que seu código esteja disponível neste workspace.

## Contexto e escopo

O DashOS é uma plataforma web para gestão de assistências técnicas de dispositivos eletrônicos. O desenvolvimento está direcionado ao MVP. Implemente o que foi solicitado e não antecipe funcionalidades futuras ou faça refatorações sem relação com a tarefa.

## Stack

O frontend utiliza React, Vite, TypeScript, Tailwind CSS, shadcn/ui, Lucide Icons e Zod. Antes de adicionar dependências, verifique se a stack ou o código existente já atendem à necessidade. Considere o impacto em manutenção, segurança, compatibilidade e tamanho do bundle.

## Estrutura e arquitetura

A estrutura atual de `src/` organiza o código em `pages/`, `components/`, `components/ui/`, `hooks/`, `services/`, `types/` e `utils/`. Use essas áreas conforme suas responsabilidades:

- `pages/`: compõem telas e organizam os elementos e estados necessários.
- `components/`: componentes reutilizáveis específicos da aplicação.
- `components/ui/`: componentes base do shadcn/ui e adaptações genéricas.
- `hooks/`: lógica React com responsabilidade clara ou reutilização apropriada.
- `services/`: comunicação com APIs e serviços externos, sem elementos visuais.
- `types/`: tipos compartilhados; tipos locais podem ficar próximos ao uso.
- `utils/`: funções genéricas, preferencialmente puras e independentes de React.

Essa organização é uma referência, não uma exigência de criar camadas para cada funcionalidade. Crie arquivos, componentes ou pastas quando houver uma responsabilidade real que melhore a clareza ou a manutenção. Não introduza estruturas como `features/`, `stores/`, `repositories/`, `adapters/`, `providers/` ou `schemas/` apenas por convenção.

Prefira responsabilidades claras, composição e baixo acoplamento. Evite páginas ou componentes que acumulem apresentação, chamadas de API, transformações extensas e várias regras distintas. Reutilize código quando houver comportamento realmente compartilhado; não crie abstrações genéricas apenas para reduzir algumas linhas.

## React, estado e dados

Mantenha o estado próximo de onde é usado. Antes de introduzir Context, estado global ou uma biblioteca de gerenciamento de estado, avalie se composição, estado local ou um hook resolvem o problema.

Mantenha a comunicação externa separada da apresentação. Use um serviço para chamadas à API quando isso for coerente com a organização existente; um hook intermediário é opcional e deve atender a uma necessidade de estado, integração ou reutilização. Não adicione camadas apenas para seguir um diagrama.

O backend é a fonte dos contratos da API. Como seu código está em outro repositório, use apenas os contratos e a documentação disponíveis no frontend ou fornecidos pelo usuário. Não invente endpoints, campos, formatos de requisição ou resposta, regras de negócio, permissões ou comportamentos da API. Se faltar informação, investigue as fontes disponíveis; se a incerteza puder alterar significativamente a solução, peça esclarecimento antes de implementar a parte dependente dessa decisão. Não mascare divergências com tipos incorretos.

## TypeScript e validação

Use tipagem precisa e coerente com o comportamento da interface e os contratos disponíveis. Prefira inferência segura; evite `any`, casts sem necessidade e mecanismos que ocultem erros (`@ts-ignore` ou supressões de lint). Use `@ts-expect-error` somente com justificativa técnica.

Use Zod para validar estruturas de entrada ou dados externos quando a validação em runtime for necessária. Quando apropriado, derive os tipos dos schemas para evitar fontes de verdade duplicadas. A validação do frontend não substitui a validação do backend.

## Interface e Design System

Priorize os componentes, tokens e padrões existentes do Design System e do shadcn/ui. Use Tailwind CSS conforme os padrões do projeto; valores arbitrários e estilos específicos são adequados quando necessários para atender ao design ou comportamento.

Lucide é a biblioteca de ícones padrão. Preserve a consistência visual e use outra solução somente quando houver uma necessidade concreta, como um asset fornecido pelo projeto.

Quando houver design disponível no Figma, use-o como referência visual para hierarquia, espaçamento, tipografia, cores, componentes e estados. A arquitetura e o comportamento do código devem continuar adequados ao projeto. Use integrações com Figma se estiverem disponíveis no ambiente.

Considere responsividade e acessibilidade durante a implementação: semântica HTML, teclado, nomes acessíveis, labels, contraste e foco visível, conforme aplicável. Avalie desktop, tablet e mobile de acordo com a tela e o design disponível. Em casos do design não ser apropriado para mobile, adaptar considerando as boas práticas de design e recursos populares no mercado de design system. Se necessário consulte referências similares ou solicite indicações.

Implemente estados de carregamento, vazio, erro, sucesso ou desabilitado quando forem relevantes para o fluxo. Mensagens de erro devem ajudar o usuário sem expor informações técnicas sensíveis. Crie os elementos sem perder a identidade visual do sistema.

## Segurança e autenticação

Considere segurança desde o início da implementação de cada funcionalidade. Aplique controles adequados ao risco, incluindo validação de entradas, autenticação e autorização, proteção de dados e tratamento seguro de credenciais, conforme aplicável. Não exponha segredos nem dados sensíveis no frontend.

O frontend deve refletir o estado de autenticação e pode ocultar ou desabilitar ações conforme o perfil, quando apropriado. Isso não substitui autorização no backend. Não armazene credenciais ou dados sensíveis de forma inadequada.

## Alterações, decisões e validação

Antes de modificar uma funcionalidade, leia o código relevante, identifique padrões e dependências existentes e considere impactos em componentes compartilhados e telas relacionadas. Mantenha as alterações dentro do escopo solicitado. Sinalize problemas relevantes fora do escopo em vez de corrigi-los sem relação com a tarefa.

Investigue dúvidas usando o código, a documentação e os contratos disponíveis. Quando uma incerteza puder alterar significativamente a solução, o comportamento ou a arquitetura, solicite esclarecimento antes de implementar a parte afetada. Para decisões locais e reversíveis, use julgamento e avance sem interromper desnecessariamente.

Antes de implementar mudanças complexas ou de alto impacto — por exemplo, mudanças arquiteturais, alterações que afetem muitas áreas, contratos, segurança ou risco significativo de regressão — apresente o plano, impactos esperados, riscos e alternativas relevantes. Aguarde a aprovação do usuário antes de iniciar a implementação dessas mudanças. A investigação necessária para preparar essa proposta pode ser feita antes da aprovação.

Escolha a validação adequada à mudança e às instruções da tarefa, como conferir tipos, lint, build, integração ou comportamento visual quando pertinente e disponível. Não declare verificações que não foram realizadas; informe limitações relevantes.

O Git é responsabilidade do usuário. Não faça commits, pushes, alterações de histórico ou operações destrutivas sem autorização explícita.
