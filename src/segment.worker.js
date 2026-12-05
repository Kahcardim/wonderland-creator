import { env, pipeline } from '@huggingface/transformers'

env.allowLocalModels = false
env.backends.onnx.wasm.numThreads = 1

let segmenter
self.onmessage = async ({ data }) => {
  try {
    segmenter ??= pipeline('background-removal', 'onnx-community/ormbg-ONNX', { dtype: 'q8', device: 'wasm', revision: '034e2d884afbab897e10e78fc5bb566b29533fd6' })
    const run = await segmenter
    self.postMessage({ status: 'Recortando a foto…' })
    const image = await run(data.src)
    self.postMessage({ blob: await image.toBlob('image/png') })
  } catch (error) {
    segmenter = undefined
    self.postMessage({ error: error.message })
  }
}
