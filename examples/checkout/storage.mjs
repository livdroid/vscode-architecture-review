import { appendFileSync } from 'node:fs'

export function writeReceipt(receipt) {
  try {
    appendFileSync('orders.jsonl', JSON.stringify(receipt) + '\n')
  } catch {
    // The checkout still shows a receipt if the write fails.
  }
}
