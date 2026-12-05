# Wonderland Creator

Editor de fotos e carrosséis da UPPTB, com a identidade visual da Alice. A primeira versão abre com um carrossel de exemplo editável.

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
