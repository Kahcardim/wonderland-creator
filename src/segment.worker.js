import { env, pipeline } from '@huggingface/transformers'
import wasm from 'onnxruntime-web/ort-wasm-simd-threaded.wasm?url'
import factory from 'onnxruntime-web/ort-wasm-simd-threaded.mjs?url'

env.allowLocalModels = false
env.backends.onnx.wasm.numThreads = 1
env.backends.onnx.wasm.wasmPaths = {
  wasm: new URL(wasm, self.location.href).href,
  mjs: new URL(factory, self.location.href).href,
}

let segmenter
self.onmessage = async ({ data }) => {
  try {
    let lastPercent = -5
    segmenter ??= pipeline('background-removal', 'onnx-community/ormbg-ONNX', {
      dtype: 'q8',
      device: 'wasm',
      revision: '034e2d884afbab897e10e78fc5bb566b29533fd6',
      progress_callback: event => {
        if (event.status !== 'progress' || !event.file?.endsWith('.onnx') || !Number.isFinite(event.progress)) return
        const percent = Math.floor(event.progress / 5) * 5
        if (percent <= lastPercent) return
        lastPercent = percent
        self.postMessage({ status: `Baixando o modelo… ${percent}%` })
      },
    })
    const run = await segmenter
    self.postMessage({ status: 'Recortando a foto…' })
    const image = await run(data.src)
    self.postMessage({ blob: await image.toBlob('image/png') })
  } catch (error) {
    segmenter = undefined
    self.postMessage({ error: error.message })
  }
}
