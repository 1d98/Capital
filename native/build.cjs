const { execFileSync } = require('node:child_process')
const fs = require('node:fs')
if (process.platform === 'darwin') {
  fs.mkdirSync('.tmp', { recursive: true })
  const output = '.tmp/read-balances'
  const source = 'native/ReadBalances.swift'
  if (!fs.existsSync(output) || fs.statSync(output).mtimeMs < fs.statSync(source).mtimeMs) {
    execFileSync('xcrun', ['swiftc', '-module-cache-path', '.tmp/swift-cache', source, '-o', output], { stdio: 'inherit' })
  }
}
