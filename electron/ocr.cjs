const path = require('node:path')
const { amounts } = require('./amounts.cjs')

// Workers need real paths outside Electron's ASAR archive.
const unpacked = file => file.replace(/([/\\])app\.asar([/\\])/, '$1app.asar.unpacked$2')

async function scanAmounts(image) {
  const { createWorker, OEM, PSM } = require('tesseract.js')
  const model = require('@tesseract.js-data/eng')
  const worker = await createWorker('eng', OEM.LSTM_ONLY, {
    workerPath: unpacked(require.resolve('tesseract.js/src/worker-script/node/index.js')),
    langPath: unpacked(path.join(model.langPath, '..', '4.0.0_best_int')),
    cacheMethod: 'none',
    errorHandler: () => {}, // The rejected recognition promise is handled by the caller.
  })
  let timer
  try {
    const timeout = new Promise((_, reject) => {
      timer = setTimeout(() => reject(new Error('OCR timeout')), 30000)
    })
    for (const mode of [PSM.AUTO, PSM.SINGLE_BLOCK]) {
      await worker.setParameters({ tessedit_pageseg_mode: mode })
      const { data } = await Promise.race([worker.recognize(image), timeout])
      const values = amounts(data.text.split(/\r?\n/))
      if (values.length) return values
    }
    return []
  } finally {
    clearTimeout(timer)
    await worker.terminate()
  }
}

module.exports = { scanAmounts }
