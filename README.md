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
- Importe fotos por arquivo ou arraste para a prancheta. Arraste a camada para posicionar e abra **Ajustes** para cortes centrais, filtros, cor, tamanho, rotação e opacidade.
- Em **Camadas**, duplique, remova, oculte, bloqueie e altere a ordem. Use Ctrl/Cmd+Z para desfazer e Ctrl/Cmd+Shift+Z para refazer.
- Selecione uma foto visível e desbloqueada para usar **Tirar fundo**, **Borracha** ou **Remover objeto**. O botão Tirar fundo carrega o modelo ORMBG na primeira execução. A borracha remove pixels. Para remover objetos manualmente, toque primeiro em uma área que sirva de amostra e pinte sobre o objeto com o carimbo. Em Ajustes, **Restaurar pixels originais** recupera a foto importada.
- A faixa de páginas permite criar, duplicar, excluir e reordenar até 20 páginas. Exporte uma página em PNG, JPG ou WebP, ou todas em um ZIP numerado. Ative o fundo transparente e use PNG ou WebP para preservar o canal alfa.

## Arquitetura

React e Vite organizam a interface. Canvas 2D usa a mesma composição para a edição, miniaturas e exportação. IndexedDB salva cada projeto no dispositivo e o histórico recente de edições fica em memória. Fotos importadas são limitadas a 30 MB e redimensionadas para até 3072 px no maior lado para reduzir a pressão de memória em celulares. Na primeira execução do recorte, o navegador carrega o runtime distribuído com o editor e baixa aproximadamente 44 MB de pesos do Hugging Face. As fotos são processadas no Web Worker do navegador.

**Backend em standby**. Vercel Functions em Node.js é a escolha inicial para API de sincronização, compartilhamento autenticado e encaminhamento de tarefas, com cobrança vinculada ao uso conforme o plano. A rota `GET /api/health` está pronta para um futuro deploy. Edição, salvamento local e exportação independem da API. Para inpainting pesado, a opção avaliada é um worker de GPU sob demanda, como Modal, com `min_containers=0`. O carimbo desta versão é retoque manual.

## Referências

- [Canva Photo Editor](https://www.canva.com/help/image-editor/)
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
