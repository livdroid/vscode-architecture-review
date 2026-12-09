import { checkout } from '../domain/checkout.mjs'

const money = cents => (cents / 100).toFixed(2)

export function previewTotal(cart, member) {
  const subtotal = cart.reduce(
    (sum, line) => sum + line.priceCents * line.quantity,
    0
  )
  const discount = member && subtotal > 5000
    ? Math.round(subtotal * 0.1)
    : 0
  return subtotal - discount
}

export function renderCart(cart, member) {
  console.log('Shopping cart')
  for (const line of cart) {
    console.log(line.name, line.quantity, money(line.priceCents))
  }
  console.log('Amount due:', money(previewTotal(cart, member)))
}

export function confirmOrder(cart, member) {
  return checkout(cart, member)
}

export function showWarning(message) {
  console.warn(message)
}

export function showReceipt(receipt) {
  console.log('Amount charged:', money(receipt.total))
}
