# Wonderland Creator

Editor de fotos e carrosséis da UPPTB, com a identidade visual da Alice. A página inicial oferece modelos editáveis, projetos recentes, importação de foto e quatro formatos em branco. O carrossel Além do Horizonte continua disponível na galeria.

## Rodar localmente

Requer Node.js 22.12+.

```sh
ONNXRUNTIME_NODE_INSTALL=skip npm ci
npm run dev
npm run build
npx playwright install chromium
npm test
```

Use PowerShell no Windows com `$env:ONNXRUNTIME_NODE_INSTALL = "skip"` antes de `npm ci`. Essa variável evita instalar binários de GPU do Node que o navegador não utiliza.

## Uso

- No celular, use a barra de ferramentas à esquerda. Camadas, Biblioteca e Ajustes abrem em um painel lateral. Arraste a barra acima das miniaturas para redimensionar a área de páginas. O ícone de início volta à galeria, e os projetos recentes ficam no mesmo navegador.

- Em **Projetos**, crie um arquivo em retrato, quadrado, story ou paisagem, ou reabra um projeto deste navegador.
- **Carrossel com fotos** importa várias imagens de uma vez, com uma página por foto, até 20 páginas. Reordene, duplique e exclua pela faixa de páginas.
- Toque na foto para trocar o arquivo ou escolher da biblioteca, alterar o fundo, inserir formas, ver efeitos e editar a imagem. A troca mantém posição, tamanho, rotação e moldura. A galeria oferece formas como quadrado, círculo, estrela e triângulo, oito efeitos de foto e quatro efeitos de fundo sobre cores, degradês ou fotos.
- Arraste os cantos da seleção para redimensionar e a alça circular para girar. Durante o movimento, as guias ajudam a alinhar camadas e a prancheta. Use as caixas em **Camadas** ou Shift+clique para selecionar várias camadas, agrupar, alinhar, mover ou duplicar.
- Em **Ajustes**, edite brilho, contraste, saturação, matiz, sépia, desfoque, opacidade e recorte central ou espelhe a imagem. **Tirar fundo** e **Borracha** usam máscaras. Alterne a borracha entre ocultar e restaurar. Em **Remover objeto**, selecione a amostra e pinte com o carimbo.
- **Conta-gotas** captura a cor da composição visível. **Favoritos do estúdio** guarda logos, imagens, cores, camadas e páginas completas para reaproveitar em qualquer projeto do mesmo navegador.
- **Exportar** permite escolher a página atual, todas ou uma seleção. PNG, JPG e WebP saem individualmente ou em ZIP numerado. PDF multipágina reúne as páginas em um arquivo, e PNG contínuo une as imagens na vertical ou na horizontal. Escolha 0,5×, 1× ou 2×. JPG e WebP têm controle de qualidade.

## Galeria de modelos

A galeria reúne 106 modelos editáveis. Busque por tema, uso ou formato e filtre por categoria. Carrosséis, portfólio e cartão de visita têm prévia das páginas antes de criar o projeto. A biblioteca do editor também insere um modelo completo no projeto atual, adaptado à prancheta.

**Personalizar modelo** abre as fotos substituíveis e as paletas. Troque fotos por arquivo ou arraste mídias sobre as molduras na prancheta. As paletas atualizam as cores do modelo e, opcionalmente, a combinação de fontes. Em um modelo de várias páginas, a paleta pode ser aplicada à coleção em uma edição que pode ser desfeita.

As categorias foram priorizadas pela seleção das galerias oficiais e pelos fluxos do Maker, da Casa Góes e do portfólio. Os modelos incluem feed, story, carrossel, thumbnail, banner, colagem, convite, flyer, catálogo, cartão de visita e apresentações. Pin 2:3, banner, A4 e cartão também podem ser abertos em branco. Os PDFs A4 e de cartão usam o tamanho físico do preset e saem em RGB.

- [Galeria de modelos do Canva](https://www.canva.com/templates/)
- [Molduras do Canva](https://www.canva.com/help/using-frames/)
- [Combinações de cores e fontes do Canva](https://www.canva.com/pt_br/help/color-and-font-combinations/)
- [Modelos do Adobe Stock no Photoshop](https://helpx.adobe.com/photoshop/desktop/create-open-import-images/create-images/create-documents-from-adobe-stock-templates.html)
- [Pranchetas no Photoshop](https://helpx.adobe.com/photoshop/desktop/create-manage-layers/layout-design-tools/create-artboard-documents.html)

## Ferramentas, elementos e fotos

Na barra lateral, **Mais ferramentas** reúne desenho livre, linhas, setas, nota adesiva, conta-gotas, carimbo e pincéis de desfoque e pixelização. **Ações da camada** concentra seleção individual, bloqueio, posição na pilha, espelhamento e rotação. **Efeitos de texto** oferece glow, sombra, contorno, vazado, degradê, relevo e marcador, com cor, intensidade e espaçamento em camadas editáveis.

Em **Forma → Elementos**, use ícones de redes sociais, vetores, molduras, grades, mockups e gráficos com valores editáveis. O **Banco de fotos** reúne 209 arquivos marcados CC0 no Wikimedia Commons e nove fotos disponíveis localmente, com pesquisa por nome, categorias e links para as fontes. A edição importa uma cópia da foto pública para o projeto. Fotos remotas dependem da disponibilidade da fonte. **Wallpapers** gera seis opções no formato da prancheta. Créditos dos ícones em [Simple Icons](https://simpleicons.org/) e licença das fotos públicas em [Wikimedia Commons](https://commons.wikimedia.org/wiki/Category:CC-Zero).

## Minha marca

Abra **Minha marca** para usar a paleta da Casa Góes, dois logotipos, três artes digitais e quatro fotos do espaço. O kit também inclui diretrizes, combinações de fontes, chamadas editáveis, ícones e modelos com foto. Os materiais prontos da Casa Góes são de divulgação. Arquivos adicionados manualmente ao kit ficam neste navegador.

## Arquitetura

React e Vite organizam a interface. Canvas 2D usa a mesma composição para a edição, miniaturas e exportação. IndexedDB salva cada projeto no dispositivo e o histórico recente de edições fica em memória. Fotos importadas são limitadas a 30 MB e redimensionadas para até 4096 px no maior lado para reduzir a pressão de memória em celulares. Na primeira execução do recorte, o navegador carrega o runtime distribuído com o editor e baixa aproximadamente 44 MB de pesos do Hugging Face. As fotos são processadas no Web Worker do navegador.

**Backend em standby**. Vercel Functions em Node.js é a escolha inicial para API de sincronização, compartilhamento autenticado e encaminhamento de tarefas, com cobrança vinculada ao uso conforme o plano. A rota `GET /api/health` está pronta para um futuro deploy. Edição, salvamento local e exportação independem da API. Para inpainting pesado, a opção avaliada é um worker de GPU sob demanda, como Modal, com `min_containers=0`. O carimbo desta versão é retoque manual.

## Referências

- [Canva Photo Editor](https://www.canva.com/help/image-editor/)
- [Photoshop Layers and masks](https://helpx.adobe.com/photoshop/using/masking-layers.html)
- [Photoshop Remove Tool](https://helpx.adobe.com/uk/photoshop/using/tool-techniques/remove-tool.html)
- [Transformers.js](https://huggingface.co/docs/transformers.js/en/index)
- [ORMBG ONNX](https://huggingface.co/onnx-community/ormbg-ONNX)
- [Vercel Fluid compute](https://vercel.com/docs/functions/usage-and-pricing)
- [Modal cold starts](https://modal.com/docs/guide/cold-start)
- Foto do exemplo por [Fabrizio Lunardi / Unsplash](https://unsplash.com/photos/1HsON8ublZA)

## Competências, ferramentas e uso de IA

Revisão documental: **05/12/2026**. Base técnica inspecionada: `2b763d488511294128a368e7696c7828aa589fee`.

| Dimensão | Participação / evidência |
| --- | --- |
| Ferramentas e conhecimentos aplicados | React, Vite, Canvas 2D, IndexedDB, Web Workers, Transformers.js, ONNX Runtime, fflate e Playwright. |
| Kauan Cardim (Haze) | Concepção do editor de fotos/carrosséis, escolha da identidade Alice rosa/azul/branco/preto, requisitos de camadas, recorte e backend em standby, e referência de experiência desejada. |
| IA como assistente de desenvolvimento | Usada no desenvolvimento para pesquisa, implementação e testes. No produto, ORMBG executa remoção de fundo no navegador via Transformers.js/ONNX; remover objeto por carimbo é retoque manual, sem inpainting generativo. |

### Rastreabilidade técnica

- [`src/main.jsx`](src/main.jsx)
- [`src/project.js`](src/project.js)
- [`src/raster.js`](src/raster.js)
- [`src/segment.worker.js`](src/segment.worker.js)
- [`api/health.js`](api/health.js)
- [`tests/creator.spec.js`](tests/creator.spec.js)
- [`.github/workflows/quality.yml`](.github/workflows/quality.yml)

### Evidência e limites da avaliação

Execução consultada: [GitHub Actions](https://github.com/Kahcardim/wonderland-creator/actions/runs/47506619258), resultado `success` na revisão `2b763d488511`. Isso vale para os jobs dessa execução; não representa homologação humana ou todos os cenários possíveis.

Esta revisão conferiu documentação, estrutura e configurações; não reexecutou o produto nem atribui percentual humano/IA, horas de trabalho ou domínio autônomo de todas as bibliotecas. Autoria por arquivo, prompts, modelos e versões usados em cada sessão histórica não estão integralmente registrados. Uso de uma ferramenta com assistência não equivale a certificação nela.

**IMPLEMENTADO** requer código identificável; **TESTADO** requer execução identificada; **APROVADO** e **HOMOLOGADO** exigem aceite humano explícito para o escopo correspondente. CI verde não substitui esses aceites.
